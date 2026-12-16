---
title: "How to Schedule Instagram Posts in Advance"
slug: how-to-schedule-instagram-posts-in-advance
description: "What Instagram needs before any app can post for you (a professional account linked to a Facebook Page), how to connect it, what you can schedule (photos, carousels, Reels) and what you can't."
date: 2026-12-16
author: nathan
tags: ["Guides", "Platforms"]
heroGradient: ["#833ab4", "#fcb045"]
---

Instagram doesn't let every account be posted to by apps. Before any scheduler can publish for
you, Postfalcon included, there's a setup step on Instagram's side. After that, scheduling works
like any other platform.

## What Instagram needs first

- **A professional account** (Business or Creator), not a personal one. Switching is free: in the
  Instagram app, go to **Settings → Account type and tools → Switch to professional account**.
- **A link to a Facebook Page** you manage. Instagram's publishing API goes through Meta, and
  Meta connects the two through the Page. You can link one under **Settings → Accounts Center**
  in Instagram, or from the Page's settings on Facebook.

Both are Instagram's rules for every app that posts, so you'd need them for any scheduler.

## Connect it in Postfalcon

Open **Accounts** and click **Connect** next to Facebook. When Facebook asks which Pages and
Instagram accounts to share, tick your Instagram account and the Page it's linked to. Instagram
then appears on your Accounts page on its own, next to the Page.

If Instagram doesn't appear, it's nearly always one of the two requirements above. Fix it in the
Instagram app and connect again.

## What you can schedule

- **Single photos.** Instagram only takes photos between 4:5 (portrait) and 1.91:1 (wide).
  Postfalcon fits anything outside that range for you, centring it on a blurred copy of itself,
  so you can upload a tall phone screenshot or a wide banner without cropping it first.
- **Carousels.** Attach up to 10 photos or videos to one post.
- **Videos,** which Instagram publishes as **Reels**. It stopped accepting plain feed videos in
  2023.

Every Instagram post needs at least one photo or video. A text-only post fails, because
Instagram has no text-only post type.

**Stories can't be scheduled.** Instagram's API doesn't let schedulers publish Stories to most
accounts, so Postfalcon doesn't offer them.

## Schedule a post

Open the composer from the calendar, pick your Instagram account, attach your photos or video,
write the caption, and choose a date and time. Postfalcon publishes it at that time, and you
don't need to be online. The full walkthrough is in
[how to schedule a post](/blog/how-to-schedule-a-post).

Pick other accounts as well, such as Facebook, Threads or Bluesky, and the same post goes to all
of them. That's [cross-posting](/blog/cross-posting-to-multiple-platforms), and it saves writing
the same caption four times.

## Posting from n8n or Claude

If you'd rather automate it, Postfalcon also posts to Instagram from
[an n8n workflow](/blog/post-to-instagram-from-n8n), with AI writing the caption. You can also
ask [Claude](/blog/post-to-social-media-from-claude) to write and schedule your captions as
drafts, then add the photos in Postfalcon.
