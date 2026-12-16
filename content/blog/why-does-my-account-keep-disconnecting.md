---
title: "Why Does My Account Keep Disconnecting? How to Reconnect"
slug: why-does-my-account-keep-disconnecting
description: "Why a connected social account sometimes needs reconnecting (LinkedIn's 60-day logins, access removed on the platform's side, a changed password) and how to fix it in two clicks without losing your scheduled posts."
date: 2026-12-16
author: nathan
tags: ["Guides", "Troubleshooting"]
---

When you connect a social account, the platform gives Postfalcon a login (an access token) to
post with. None of those logins last forever. How long they last, and whether they can be renewed
automatically, depends on the platform, not on Postfalcon. Here's what to expect for each, and
how to fix it when one runs out.

## How you'll know

When an account's login stops working, Postfalcon:

- marks it **Needs reconnecting** on the **Accounts** page,
- shows a banner on the calendar, and a dot next to Accounts in the sidebar,
- emails you once, so you hear about it even if you're not logged in.

For accounts whose login has a known end date, the Accounts page also warns you ahead of time
with **Expires in N days**, so you can reconnect before anything fails.

## Fix it: reconnect

Open **Accounts** and click **Reconnect** next to the account. Log in to the platform again and
approve. That's it:

- you don't need to delete the account first,
- your scheduled posts stay scheduled and go out as normal,
- posts that already failed can be retried with the **↻** button on the calendar.

## The platforms that renew themselves

**YouTube** and **TikTok** give Postfalcon a short login plus a way to renew it, and Postfalcon
renews it every time it posts. **Threads** works similarly, renewing its own login in the
background well before it runs out. **Bluesky** uses an app password and logs in fresh every
time. **Mastodon** and **Telegram** logins don't expire.

On these platforms you should only need to reconnect if access was removed from the platform's
side: you removed Postfalcon from the connected apps in your Google, TikTok or Threads settings,
changed your password, or the platform reset your sessions.

## The ones that just expire

**LinkedIn** doesn't give standard apps a way to renew a login. It lasts about 60 days, then you
reconnect. That's how LinkedIn works for every scheduler that isn't a LinkedIn partner, not a
sign that something's wrong with your account.

**Facebook** and **Instagram** logins last a long time, but Meta ends them when you change your
Facebook password, log out of all sessions, remove Postfalcon under **Settings → Business
integrations**, or lose admin access to the Page. Reconnecting through the Facebook button brings
both back.

## Still disconnecting?

If an account keeps needing reconnecting soon after you fix it, check the platform's own
settings for Postfalcon in the list of connected apps, and make sure you approved every
permission it asked for while connecting. Skipping one (for example, unticking a Page or an
Instagram account on Facebook's screen) can leave a connection that works for a while and then
fails on the next post. If that doesn't sort it out, email
[admin@postfalcon.co](mailto:admin@postfalcon.co) with the account name and we'll look at what the platform
is saying.
