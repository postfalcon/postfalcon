-- Sign-up funnel for postfalcon.co, by sign-up week (last 8 weeks). Read-only.
-- Run on the VPS:  su - postfalcon, cd into the app folder, then
--   psql "$(grep ^DATABASE_URL .env | cut -d= -f2-)" -f ops/funnel.sql
-- (or paste the query into psql). Admins are left out.
--
-- signed_up   new accounts that week
-- connected   of those, connected at least one social account
-- scheduled   of those, ever scheduled or published a post (drafts don't count)
-- published   of those, had at least one post actually go out
-- trial       of those, went through Stripe Checkout (trialing now, or got past it)
-- paying      of those, paying now (Stripe subscription active / past_due)
-- free_access of those, given free access by hand (active, no Stripe subscription)
WITH u AS (
  SELECT u.*,
         (u.stripe_customer_id IS NOT NULL AND u.plan_renews_at IS NOT NULL) AS billed
  FROM users u
  WHERE NOT u.is_admin AND u.created_at > now() - interval '8 weeks'
)
SELECT to_char(date_trunc('week', u.created_at), 'YYYY-MM-DD') AS week_of,
       COUNT(*) AS signed_up,
       COUNT(*) FILTER (WHERE EXISTS (SELECT 1 FROM social_accounts s WHERE s.user_id = u.id)) AS connected,
       COUNT(*) FILTER (WHERE EXISTS (SELECT 1 FROM posts p WHERE p.user_id = u.id
                                       AND p.status IN ('scheduled', 'posting', 'posted', 'failed'))) AS scheduled,
       COUNT(*) FILTER (WHERE EXISTS (SELECT 1 FROM posts p WHERE p.user_id = u.id AND p.status = 'posted')) AS published,
       COUNT(*) FILTER (WHERE u.billed) AS trial,
       COUNT(*) FILTER (WHERE u.billed AND u.plan_status IN ('active', 'past_due')) AS paying,
       COUNT(*) FILTER (WHERE NOT u.billed AND u.plan_status = 'active') AS free_access
FROM u
GROUP BY 1
ORDER BY 1;
