---
title: "Why Did My Scheduled Post Fail?"
slug: why-did-my-scheduled-post-fail
description: "The real reasons a scheduled post ends up Failed instead of Posted: missing media, a platform that doesn't take that kind of post, an expired login, or the platform refusing it. How to see the reason and fix each one."
date: 2026-12-16
author: nathan
tags: ["Guides", "Troubleshooting"]
---

A post that ends up **Failed** instead of **Posted** almost always comes down to one of four
things: the post is missing something the platform requires, the platform doesn't take that kind
of post, the account's login has expired, or the platform itself said no. Postfalcon shows you
which one it was. Here's where to look and what to do about each.

## See why it failed

When a post fails, a red banner at the top of the calendar names the account and gives the
reason. Click the failed post on the calendar to see the full reason again. Most of the time it
tells you exactly what to fix: "Instagram requires an image or video attached to the post",
"Pinterest pins need an image attached", and so on.

If you use the [API](/api-docs), an MCP client like Claude, or n8n, the same reason is in the
post's `error_message` field.

## Missing media the platform requires

Some platforms won't take a post without the right attachment:

- **Instagram** needs a photo or video on every post. There's no text-only Instagram post.
- **Pinterest** needs an image. Video Pins aren't supported yet.
- **YouTube** and **TikTok** need a video.

When one post goes to several channels and only one of them fails, this is the first thing to
check. A text post that's fine for Bluesky and LinkedIn will still fail on Instagram.

## A kind of post the platform doesn't take (yet)

- **Bluesky** takes images but not video.
- **LinkedIn** is text-only in Postfalcon for now: a post with an image or video attached fails.
- **TikTok** won't post publicly from a private TikTok account. Make the account public in the
  TikTok app, or choose a different privacy level for the post.
- **Instagram** only accepts photos between 4:5 (portrait) and 1.91:1 (wide). Postfalcon fits
  photos outside that range for you, so you shouldn't see this one, but a file it can't read
  goes to Instagram as it is and may be refused.

## The account's login expired

Every connected account works through a login the platform gave Postfalcon, and those don't last
forever. Postfalcon renews them in the background where the platform allows it, but some expire
anyway (LinkedIn after about 60 days), and any of them stops working if you remove Postfalcon's
access in the platform's own settings or change your password there.

When that happens, Postfalcon marks the account **Needs reconnecting** on the Accounts page,
shows a banner on the calendar, and emails you once. The fix is to reconnect: open **Accounts**
and click **Reconnect** on that account. You don't need to delete anything first, and your
scheduled posts stay as they are. More on this in
[why accounts need reconnecting](/blog/why-does-my-account-keep-disconnecting).

## The platform said no

The rest is the platform itself refusing: a rate limit, a duplicate post, a content rule, a
temporary outage, or a restriction on your account that only the platform knows about. The
reason Postfalcon shows is the platform's own message, so it's usually the best clue. If it was
an outage, retrying later normally works.

## Retry a failed post

Once you've fixed the cause (added the photo, reconnected the account, or waited out an outage),
click the **↻** button on the failed post in the calendar. It goes back in the queue and is sent
on the next run, usually within a minute. There's no need to write the post again.

## Get told about failures automatically

If you post from n8n or another automation, the **Postfalcon Trigger** node in n8n, or an
outbound webhook, fires whenever a post fails. Send it to email or Slack and you'll know about an
expired login before your followers notice the silence. Webhooks are on the Team and Pro plans
and on any self-hosted Postfalcon.
