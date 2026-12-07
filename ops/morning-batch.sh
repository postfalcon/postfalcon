#!/bin/sh
# sh ops/morning-batch.sh [YYYY-MM-DD]
# Today's lead batch (ops/batches/leads-<date>.json, Sydney date unless given) -> its partner
# promo codes added in Stripe, then every email put into Gmail Drafts. Sending stays a separate,
# deliberate step: edit or delete drafts in Gmail, then run the send command this prints.
set -e
cd "$(dirname "$0")/.."
DAY="${1:-$(TZ=Australia/Sydney date +%F)}"
B="ops/batches/leads-$DAY.json"
[ -f "$B" ] || { echo "No batch for $DAY yet ($B). Check notes/automation/logs/$DAY.log on Windows."; exit 1; }
CODES=$(node -e 'const b=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8")); console.log((b.codes||[]).join(" "))' "$B")
[ -n "$CODES" ] && node ops/partner-codes.js $CODES
node ops/gmail-batch.js draft "$B"
echo
echo "Drafts are in Gmail. Read them, edit or delete any, then send with:"
echo "  node ops/gmail-batch.js send $B"
