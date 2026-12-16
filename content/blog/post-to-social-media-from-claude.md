---
title: "How to Post to Social Media from Claude"
slug: post-to-social-media-from-claude
description: "Connect Claude to your social accounts in two minutes with a custom connector, then ask it to write, schedule and check posts for Instagram, LinkedIn, Bluesky, Threads and more. Works in Claude.ai, Claude Desktop and Claude Code."
date: 2026-12-16
author: nathan
tags: ["Guides", "AI Agents"]
heroGradient: ["#d97757", "#6d4dff"]
---

Claude is good at writing social posts. The annoying part is what comes after: copying each one
into LinkedIn, then Bluesky, then Threads, and setting the time on each.

With a connector, Claude does that last step too. You ask "write three posts about our launch
and schedule them for next week", and they show up on your calendar, scheduled for each account.
This guide sets that up with Postfalcon. It takes about two minutes, with no code and no API
keys to copy around.

## What you need

- **Claude**, on the web (claude.ai), the desktop app, or Claude Code.
- **A Postfalcon account** with your social accounts connected. Postfalcon posts to Instagram,
  Facebook Pages, LinkedIn, Threads, Bluesky, Mastodon, Telegram, Pinterest, YouTube and TikTok.
  There's a 7-day free trial, no card needed, and Bluesky, Mastodon and Telegram are free to use
  on any account.

## Step 1: add Postfalcon as a connector in Claude

1. In Claude, open **Settings → Connectors**.
2. Click **Add custom connector**.
3. Name it `Postfalcon` and paste this URL: `https://postfalcon.co/mcp`
4. Click **Add**, then **Connect**.

A Postfalcon page opens. Log in if you aren't already, and click **Allow**. You're sent back to
Claude, connected. Claude never sees your Postfalcon password or your social media logins, and
you can disconnect it at any time under **Settings → API access** in Postfalcon.

On a Claude Team or Enterprise plan, an owner may need to add the connector for the organisation
first. If you [host Postfalcon yourself](/blog/self-host-a-social-media-scheduler-with-docker),
use your own server's address with `/mcp` on the end.

## Step 2: check it can see your accounts

Start a new chat and make sure Postfalcon is switched on in the chat's tools menu. Then ask:

> Which social accounts can you post to?

Claude lists your connected accounts. If it says it has no such tool, the connector is switched
off for this chat.

## Step 3: ask for posts

Some things that work well:

> Write a LinkedIn post and a shorter Bluesky post about [link]. Save both as drafts.

> Schedule a post to Threads and Mastodon for 9am tomorrow saying we're closed for the holidays
> from the 24th to the 2nd.

> Here are my notes from this week. Turn them into five posts for LinkedIn and spread them
> over next week, one each weekday at 8am.

> What's scheduled for next week? Move Wednesday's post to Thursday.

> How did my posts do this month? Which one got the most likes?

Creating, changing and deleting posts are marked as actions that need your approval, so by
default Claude asks first and you see the post before it goes anywhere. If you say a time
plainly ("9am tomorrow"), tell Claude your timezone once, or check the time it shows when it
asks.

## Use drafts until you trust it

The safest way to start is to ask for **drafts**. They appear in Postfalcon's calendar, where you
can read them, fix a word, and schedule them with one click. Nothing is published until you do.
Once the posts Claude writes sound like you, let it schedule them directly.

## What Claude can and can't do here

Claude can list your accounts and posts, write and schedule new posts (text), edit or reschedule
drafts and scheduled posts, delete posts, and read your post analytics: views, likes, comments
and shares, per platform.

It can't attach images or videos from the chat yet. For a photo post, ask Claude for a draft,
then add the photo to it in Postfalcon. Platforms that need media (Instagram, Pinterest, YouTube,
TikTok) need that step before they'll publish.

## In Claude Code or Claude Desktop

**Claude Code** takes the same URL. Run:

```
claude mcp add --transport http postfalcon https://postfalcon.co/mcp
```

then type `/mcp` inside Claude Code and choose Postfalcon to log in. This is handy for things
like "write a post about the release we just tagged and schedule it for tomorrow morning".

**Claude Desktop** picks up connectors added on claude.ai, so if you did step 1 there's nothing
more to do.

Other tools that can't log in this way, such as some editors and scripts, can connect with a
personal API token instead. [Connect any AI agent](/blog/connect-any-ai-agent) covers that, and
the [API docs](/api-docs) list everything the connector can do.

## Make it a routine

Once it's connected, the useful part is making it a habit. A few that people use:

- **A weekly batch.** Every Monday, paste in what happened last week and ask for the week's posts
  as drafts. Ten minutes of reading, instead of an hour of writing.
- **One post, every platform.** Write it once and ask Claude to adapt it: a longer version for
  LinkedIn, a short one for Bluesky and Threads.
- **A Friday check-in.** "How did this week's posts do, compared to last week?"
