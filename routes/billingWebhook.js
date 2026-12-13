import { Router } from 'express';
import { pool } from '../db/pool.js';
import { getStripe } from '../lib/billing.js';
import { applyCurrent } from '../lib/billingSync.js';
import { logger } from '../lib/logger.js';
import { sendMail } from '../lib/mailer.js';

// Mounted in app.js with express.raw() and BEFORE express.json()/csrfProtection: Stripe
// signs the raw request body, and it authenticates itself with that signature rather than
// a session or CSRF token.
const router = Router();

async function resolveUserId(subscription, session) {
  if (session?.client_reference_id) return Number(session.client_reference_id);
  const { rows } = await pool.query('SELECT id FROM users WHERE stripe_customer_id = $1', [subscription.customer]);
  return rows[0]?.id ?? null;
}

function trialEndingText(user) {
  const ends = user.plan_renews_at
    ? new Date(user.plan_renews_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' })
    : 'in a few days';
  return [
    'Hi,',
    '',
    `Your Postfalcon free trial ends on ${ends}. There's no card on your account yet, so when it ends, posts to Instagram, TikTok, YouTube and the other paid platforms will stop going out. Mastodon, Bluesky and Telegram keep working for free.`,
    '',
    `To keep everything posting, add a card in Settings, under Manage billing:`,
    `${process.env.BASE_URL}/settings`,
    '',
    "You won't be charged until the trial ends, and you can cancel anytime before then.",
    '',
    'Postfalcon',
  ].join('\n');
}

async function handleEvent(event) {
  switch (event.type) {
    case 'checkout.session.completed': {
      const session = event.data.object;
      if (!session.subscription) break;
      const stripe = await getStripe();
      const subscription = await stripe.subscriptions.retrieve(session.subscription);
      const userId = await resolveUserId(subscription, session);
      if (userId) await applyCurrent(userId, session.customer, subscription);
      break;
    }
    case 'customer.subscription.updated':
    case 'customer.subscription.deleted': {
      const subscription = event.data.object;
      const userId = await resolveUserId(subscription, null);
      if (userId) {
        await applyCurrent(userId, subscription.customer, subscription);
      } else {
        logger.warn({ customerId: subscription.customer }, 'subscription webhook for unknown customer');
      }
      break;
    }
    // A card added (or removed) in the billing portal changes the customer, not the subscription:
    // re-read so the "add a card" banner goes away.
    case 'customer.updated': {
      const customer = event.data.object;
      const { rows } = await pool.query('SELECT id FROM users WHERE stripe_customer_id = $1', [customer.id]);
      if (rows[0]) await applyCurrent(rows[0].id, customer.id);
      break;
    }
    // Sent by Stripe 3 days before a trial ends. Trials start without a card, and one that ends
    // without a card is cancelled, so that's the moment to remind them to add one.
    case 'customer.subscription.trial_will_end': {
      const subscription = event.data.object;
      const userId = await resolveUserId(subscription, null);
      if (!userId) break;
      await applyCurrent(userId, subscription.customer, subscription);
      const { rows } = await pool.query(
        'SELECT email, plan_card_on_file, plan_status, plan_renews_at FROM users WHERE id = $1',
        [userId]
      );
      const user = rows[0];
      if (user?.plan_status === 'trialing' && user.plan_card_on_file === false) {
        await sendMail({ to: user.email, subject: 'Your Postfalcon trial ends soon', text: trialEndingText(user) });
      }
      break;
    }
    default:
      break;
  }
}

router.post('/', async (req, res) => {
  let event;
  try {
    if (process.env.NODE_ENV === 'test') {
      // The test suite posts event JSON directly (no Stripe signature to verify).
      event = JSON.parse(Buffer.isBuffer(req.body) ? req.body.toString('utf8') : JSON.stringify(req.body));
    } else {
      const stripe = await getStripe();
      event = stripe.webhooks.constructEvent(
        req.body,
        req.headers['stripe-signature'],
        process.env.STRIPE_WEBHOOK_SECRET
      );
    }
  } catch (err) {
    logger.warn({ err }, 'stripe webhook could not be parsed/verified');
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  try {
    // Idempotency: Stripe redelivers events. Skip one already processed; otherwise handle it
    // and only then record the id — so a handler failure leaves no record and Stripe's retry
    // gets another go (every handler here is an idempotent UPDATE, so a re-run is harmless).
    const seen = await pool.query('SELECT 1 FROM billing_events WHERE stripe_event_id = $1', [event.id]);
    if (seen.rows.length > 0) {
      return res.json({ received: true, duplicate: true });
    }
    await handleEvent(event);
    await pool.query(
      'INSERT INTO billing_events (stripe_event_id, type) VALUES ($1, $2) ON CONFLICT DO NOTHING',
      [event.id, event.type]
    );
  } catch (err) {
    logger.error({ err, eventType: event.type }, 'stripe webhook handler failed');
    // 500 so Stripe retries the delivery.
    return res.status(500).json({ error: 'webhook_handler_failed' });
  }
  res.json({ received: true });
});

export default router;
