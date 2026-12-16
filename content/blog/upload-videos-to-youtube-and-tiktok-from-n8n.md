---
title: "Upload Videos to YouTube and TikTok from n8n"
slug: upload-videos-to-youtube-and-tiktok-from-n8n
description: "Drop a video in a Google Drive folder and n8n uploads it to YouTube and TikTok, public, with your title and settings. No Google Cloud app, no TikTok developer audit. Three nodes, about ten minutes."
date: 2026-12-16
author: nathan
tags: ["Guides", "Automation"]
heroGradient: ["#ff0033", "#25f4ee"]
---

Uploading the same video to YouTube and TikTok by hand is tedious. Doing it from n8n should be
easy, and it's harder than it looks.

**YouTube:** n8n has a YouTube node that can upload, but it needs your own Google Cloud project
and OAuth app. Until Google audits that project, YouTube makes every video it uploads private,
whatever you ask for. The audit takes weeks and wants a privacy policy, a demo video and a
written explanation of your "app".

**TikTok:** n8n has no TikTok node at all. The TikTok Content Posting API needs a developer app,
and until TikTok audits it, everything you post is only visible to you.

This guide gets around both. Postfalcon is already approved by YouTube and TikTok, so you connect
YouTube and TikTok by logging in, and n8n hands the video to Postfalcon. The workflow below
watches a Google Drive folder: drop a video in, and a few minutes later it's on YouTube and
TikTok, public.

## What you need

- **n8n**, either n8n Cloud or self-hosted.
- **A Postfalcon account** with your YouTube channel and TikTok account connected (on the
  **Accounts** page, log in with Google and with TikTok). There's a 7-day free trial, no card.
- **A Google Drive folder** for the videos, connected to n8n with a Google Drive credential.
- **A public TikTok account**, if the videos should be public. TikTok never lets an app post
  publicly from a private account; the post would fail with a message saying so.

## Step 1: add the Postfalcon node and credential

On n8n Cloud, the Postfalcon node is verified: click **+** on the canvas and search for
**Postfalcon**. On self-hosted n8n, install it under **Settings → Community Nodes → Install**,
package name `n8n-nodes-postfalcon`.

For the credential, open **Settings → API access** in Postfalcon, click **Generate token**, and
paste it into a new Postfalcon credential in n8n. Leave **Base URL** as `https://postfalcon.co`.

## Step 2: watch the folder

Add a **Google Drive Trigger** node:

- **Trigger On:** Changes Involving a Specific Folder
- **Folder:** your videos folder
- **Watch For:** File Created

It checks the folder every minute and passes on each new file's details: its id, name and so on.
It doesn't download the file itself.

## Step 3: download the video

Add a **Google Drive** node, **File → Download**, with **File** set to **By ID** and the
expression `{{ $json.id }}`. The video comes out as a binary field called `data`.

## Step 4: upload it with Postfalcon

Add a **Postfalcon** node, **Post → Create**:

- **Account Names or IDs:** your YouTube channel and your TikTok account. The node creates one
  post per account, both with the same video.
- **Content:** the caption. On YouTube this becomes the description, on TikTok the caption. A
  simple start is the file name without its extension:
  `{{ $('Google Drive Trigger').item.json.name.replace(/\.[^.]+$/, '') }}`
- **When:** Publish Now, or Schedule with a date.
- **Additional Fields:**
  - **Media Binary Fields:** `data`
  - **YouTube: Title:** the same expression as Content, or anything else up to 100 characters
  - **YouTube: Visibility:** Public
  - **YouTube: Made for Kids:** off, unless the video really is for children
  - **TikTok: Privacy Level:** Public
  - **TikTok: Allow Comments / Duets / Stitches:** on, if you want them

YouTube and TikTok settings sit side by side in one node. Each platform only reads its own, so
one post per video covers both.

## Test it before you trust it

Set **YouTube: Visibility** to **Private** and **TikTok: Privacy Level** to **Only Me** first.
Drop a short test video in the folder and click **Execute workflow**. Both uploads happen, and
only you can see them. Check them on YouTube and TikTok, then switch both settings to Public and
activate the workflow.

## Why the defaults are private

If you leave the visibility settings out, Postfalcon uploads to YouTube as **private** and to
TikTok as **Only Me**, with comments, duets and stitches off. That's deliberate: TikTok's rules
say an app must never pick a public setting on someone's behalf, and an accidental public upload
is hard to take back. You have to choose Public yourself.

## Things to know about video uploads

- **Size:** Postfalcon takes videos up to 200 MB. For longer videos, export at a lower bitrate.
- **Self-hosted n8n and big files:** by default n8n keeps binary data in memory, which large
  videos can run out of. Set `N8N_DEFAULT_BINARY_DATA_MODE=filesystem` on your n8n server.
- **Shape:** TikTok wants vertical video (9:16). YouTube takes anything; a vertical video under
  three minutes becomes a Short.
- **It takes a minute.** Postfalcon uploads the video, then TikTok and YouTube process it. The
  post shows as published once the platform has accepted it.
- **Other platforms.** Add Instagram (posted as a Reel), Facebook or Threads to the same node and
  the video goes there too. Bluesky, Pinterest and LinkedIn don't take video through Postfalcon
  yet.

## Where to take it next

- **Write captions with AI.** Put an OpenAI node between the download and Postfalcon and ask for
  a title and caption from the file name, or from a description in a Google Sheet.
- **Spread them out.** Use **Schedule** with an expression like
  `{{ $now.plus({ days: 1 }).set({ hour: 18, minute: 0 }).toISO() }}` so each video goes out at
  6pm the next day instead of the moment you drop it in.
- **Hear about failures.** The **Postfalcon Trigger** node fires when a post fails (an expired
  login, a video TikTok refused). Send that to email or Slack. It uses webhooks, which are on the
  Team and Pro plans and on any self-hosted Postfalcon.

For photo posts, see [posting to Instagram from n8n](/blog/post-to-instagram-from-n8n). For text
posts from a blog or RSS feed, see
[automating social media posting with n8n](/blog/automate-social-media-posting-with-n8n).
