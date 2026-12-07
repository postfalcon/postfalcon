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

- `gmail-batch.js`: sends a batch of one-to-one emails (partner outreach) from your own Gmail, with
  an editing stop: `draft <batch.json>` puts them in Gmail Drafts, you edit or delete them there,
  `send <batch.json>` sends what's left as it is now. `status` shows where each one is. Batch files
  live in `ops/batches/` (git-ignored; format in the script's header comment).

  One-time setup (about 15 minutes):
  1. console.cloud.google.com: create a NEW project (not the Postfalcon one: its Google
     verification covers YouTube and sign-in, and a Gmail scope would pull it into a much stricter
     review). APIs & Services -> Library -> Gmail API -> Enable.
  2. OAuth consent screen (Google Auth Platform): External, app name e.g. "Nate ops", your email as
     support + developer contact. Data access: add `.../auth/gmail.compose`. Audience: Publish app
     (In production). In "Testing" Google expires the sign-in every 7 days; in production you just
     click through a one-time "Google hasn't verified this app" warning.
  3. Clients -> Create client -> Desktop app. Put its client id and secret in `ops/.env`.
  4. `node ops/gmail-batch.js auth` and follow the prompts.

- `morning-batch.sh`: `sh ops/morning-batch.sh [YYYY-MM-DD]` takes the day's
  `ops/batches/leads-<date>.json` (Sydney date by default), adds its `codes` in Stripe with
  `partner-codes.js`, and puts its emails into Gmail Drafts with `gmail-batch.js draft`. Sending stays
  a separate step (`gmail-batch.js send`), after reading the drafts.

- `stargazers.js`: `node ops/stargazers.js` lists who starred or forked the repo with their public
  profile details (name, company, website, X, followers, bio), biggest following first, and writes a
  CSV to `ops/batches/`. No email addresses: GitHub's terms forbid using its data for unsolicited
  email. Needs `GITHUB_TOKEN` in `ops/.env` (a fine-grained token with no permissions is enough).
