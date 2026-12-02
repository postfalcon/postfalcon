# ops/

Tools for running postfalcon.co itself (the hosted service's partner programme and similar), not
part of the app. Nothing in the app imports these, they aren't npm scripts, and they're left out
of the Docker image. Self-hosters can ignore this folder.

- `partner-codes.js`: `node ops/partner-codes.js CODE1 CODE2 ...` adds partner promo codes to the
  Stripe coupon "Partner 20% off 3 months" (skips ones already there); with no codes, lists the
  existing codes and how often each has been used. Uses STRIPE_SECRET_KEY from .env.
