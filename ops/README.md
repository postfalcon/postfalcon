# ops/

Tools for running postfalcon.co itself (the hosted service's partner programme and similar), not
part of the app. Nothing in the app imports these, they aren't npm scripts, and they're left out
of the Docker image. Self-hosters can ignore this folder.

- `partner-codes.js`: `node ops/partner-codes.js CODE1 CODE2 ...` adds partner promo codes to the
  Stripe coupon "Partner 20% off 3 months" (skips ones already there); with no codes, lists the
  existing codes and how often each has been used.

Setup on any machine with the repo checked out and `npm install` done: copy `ops/.env.example` to
`ops/.env` (git-ignored) and put in a Stripe key. A restricted key limited to coupons and promotion
codes is best. Without `ops/.env` the script falls back to the app's own `.env`.
