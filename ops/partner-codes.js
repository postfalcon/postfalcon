// node ops/partner-codes.js CODE1 CODE2 ...  adds partner promo codes in Stripe.
// Each code is added to the coupon named "Partner 20% off 3 months" (PARTNER_COUPON_NAME, or
// PARTNER_COUPON_ID, overrides it). A code that already exists on that coupon is skipped, so the
// same command can be run again safely. With no codes it lists the codes the coupon already has.
// Reads its key from ops/.env (git-ignored; copy ops/.env.example), and only then from the app's
// .env, so it runs on any machine with the repo checked out, not just the server. Best with a
// restricted key that can only touch coupons and promotion codes. Standalone on purpose: it
// imports nothing from the app. A CLI script, so it logs with console.
import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';

// dotenv never overwrites a value already set, so ops/.env wins over the app's .env.
dotenv.config({ path: fileURLToPath(new URL('.env', import.meta.url)) });
dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)) });

const KEY = (process.env.STRIPE_SECRET_KEY || '').trim();
const COUPON_NAME = process.env.PARTNER_COUPON_NAME || 'Partner 20% off 3 months';
const CODE_PATTERN = /^[A-Za-z0-9]{3,30}$/;

async function findCoupon(stripe) {
  if (process.env.PARTNER_COUPON_ID) return stripe.coupons.retrieve(process.env.PARTNER_COUPON_ID);
  for await (const coupon of stripe.coupons.list({ limit: 100 })) {
    if (coupon.name === COUPON_NAME) return coupon;
  }
  return null;
}

async function existingCodes(stripe, couponId) {
  const codes = new Map();
  for await (const promo of stripe.promotionCodes.list({ coupon: couponId, limit: 100 })) {
    codes.set(promo.code.toUpperCase(), promo);
  }
  return codes;
}

async function main() {
  if (!KEY || KEY.includes('change-me')) {
    console.error('No STRIPE_SECRET_KEY: put one in ops/.env (see ops/.env.example).');
    process.exit(1);
  }
  const { default: Stripe } = await import('stripe');
  const stripe = new Stripe(KEY);
  const mode = /^(sk|rk)_live_/.test(KEY) ? 'LIVE' : 'TEST';

  const coupon = await findCoupon(stripe);
  if (!coupon) {
    console.error(`No coupon named "${COUPON_NAME}" in this Stripe account (${mode} mode).`);
    process.exit(1);
  }
  if (!coupon.valid) {
    console.error(`Coupon "${coupon.name}" (${coupon.id}) is no longer valid, so new codes can't be added to it.`);
    process.exit(1);
  }

  const existing = await existingCodes(stripe, coupon.id);
  const wanted = process.argv.slice(2).map((c) => c.trim().toUpperCase()).filter(Boolean);
  console.log(`Stripe ${mode} mode, coupon "${coupon.name}" (${coupon.id})`);

  if (wanted.length === 0) {
    console.log(`${existing.size} code(s):`);
    for (const [code, promo] of existing) {
      console.log(`  ${code}${promo.active ? '' : ' (inactive)'}  used ${promo.times_redeemed}x`);
    }
    return;
  }

  const bad = wanted.filter((c) => !CODE_PATTERN.test(c));
  if (bad.length) {
    console.error(`Not valid codes (letters and digits only, 3-30 long): ${bad.join(', ')}`);
    process.exit(1);
  }

  let failed = 0;
  for (const code of [...new Set(wanted)]) {
    const found = existing.get(code);
    if (found) {
      console.log(`  ${code}: already there${found.active ? '' : ' but INACTIVE - reactivate it in the dashboard'}`);
      continue;
    }
    try {
      await stripe.promotionCodes.create({ coupon: coupon.id, code });
      console.log(`  ${code}: added`);
    } catch (err) {
      failed += 1;
      // Most likely: the code is already active on a different coupon.
      console.error(`  ${code}: FAILED - ${err.message}`);
    }
  }
  if (failed) process.exit(1);
}

await main();
