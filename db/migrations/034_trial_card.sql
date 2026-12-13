-- Trials start without a card (from 14 Dec 2026): Checkout only asks for one when it's needed,
-- and Stripe cancels the subscription at the trial's end if none was added. This is the app's
-- read-fast copy of "is there a card to charge", written by lib/billingSync.js from Stripe
-- (webhook + nightly reconcile) and read by the in-app trial banner. NULL = not known / no
-- subscription, so only an explicit false shows the "add a card" banner.
ALTER TABLE users ADD COLUMN plan_card_on_file BOOLEAN;
