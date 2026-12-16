---
title: "How to Post to Instagram from n8n (No Meta Developer App)"
slug: post-to-instagram-from-n8n
description: "Post photos to Instagram from an n8n workflow without creating a Meta developer app: a form takes a photo and a few words, AI writes the caption, and Postfalcon publishes it. Free workflow to copy and paste."
date: 2026-12-16
author: nathan
tags: ["Guides", "Automation"]
heroGradient: ["#833ab4", "#fd1d1d"]
---

n8n has no Instagram node. If you search for "instagram" on the canvas you get nothing back.

The usual workaround is the Meta Graph API with an HTTP Request node. That means a Meta
developer app, a Facebook Page, the right permissions, App Review if anyone other than you will
use it, access tokens that expire, and two API calls for every photo (one to create the post,
one to publish it). It works, but it's an afternoon of setup before the first post goes out.

This guide skips all of that. Postfalcon already has Meta's approval, so you connect Instagram by
logging in with Facebook, and n8n only talks to Postfalcon. The workflow below takes a photo and
a few words from a form, has AI write the caption, and posts it to Instagram. Setup takes about
five minutes.

There's also a [two-minute video version of this guide](https://www.youtube.com/watch?v=SlJJUbxvEig)
if you'd rather watch it.

## What you need

- **An Instagram professional account** (Business or Creator) **linked to a Facebook Page.**
  This is Instagram's rule for every app that posts, not Postfalcon's: personal accounts can't be
  posted to through the API. Switching is free, under **Settings → Account type and tools** in
  the Instagram app.
- **n8n**, either n8n Cloud or self-hosted.
- **A Postfalcon account.** There's a 7-day free trial and you don't need a card to start.
- **An OpenAI API key**, or any other model n8n supports. A caption costs a fraction of a cent.

## Step 1: connect Instagram to Postfalcon

In Postfalcon, open **Accounts** and click **Connect** next to Facebook. Log in, and when Facebook
asks which Pages and Instagram accounts to share, tick your Instagram account and the Page it's
linked to. Your Instagram account then shows up on the Accounts page on its own.

If it doesn't appear, the Instagram account usually isn't a professional account yet, or isn't
linked to that Page. Fix that in the Instagram app and connect again.

## Step 2: get an API token

Still in Postfalcon, open **Settings → API access** and click **Generate token**. Copy it: it's
shown only once. This is what n8n uses to post on your behalf.

## Step 3: paste the workflow into n8n

The finished workflow is on GitHub:
[instagram-from-a-form.json](https://github.com/postfalcon/n8n-nodes-postfalcon/blob/main/templates/instagram-from-a-form.json).
Open it, copy everything, then open a new workflow in n8n and press **Ctrl+V** (Cmd+V on a Mac).
Four nodes appear on the canvas.

On self-hosted n8n, install the Postfalcon node first: **Settings → Community Nodes → Install**,
package name `n8n-nodes-postfalcon`. On n8n Cloud it's a verified node and already there.

## Step 4: connect your accounts

Two nodes need a credential:

1. **The OpenAI node.** Open it and pick your OpenAI credential.
2. **The Postfalcon node.** Open it, choose **Create new credential**, and paste the token from
   step 2. Leave **Base URL** as `https://postfalcon.co`, unless you
   [host Postfalcon yourself](/blog/self-host-a-social-media-scheduler-with-docker). Then under
   **Account Names or IDs**, pick your Instagram account.

That's all the setup.

## Step 5: run it

Click **Execute workflow**. A form opens with two fields: a photo and "What's it about". Choose
a photo, type a few words ("new holiday coffee, cinnamon and orange"), and submit. All four nodes
go green, and a minute later the post is on your Instagram.

Once you click **Publish** in n8n, the form has a permanent address you can bookmark on your
phone. From then on, posting to Instagram is: open the form, add a photo and a few words, submit.

## How the workflow works

It's worth knowing what each node does, so you can change it.

**1. The form** (n8n Form trigger) has two fields: **Photo**, a file upload, and **What's it
about**, a text box. The photo arrives in n8n as a binary file named `Photo`.

**2. The AI node** (OpenAI → Message a model) turns your few words into a caption. The prompt:

```
Write a friendly Instagram caption, under 300 characters, with 3 hashtags at the end.
Reply with the caption only. The post is about: {{ $json['What\'s it about'] }}
```

Change it to match how you write. "Reply with the caption only" matters: without it, models
like to add "Here's your caption:" at the start.

**3. The Merge node** puts the photo back. The AI node only passes on the caption, not the photo
it never saw, so without this step Postfalcon would get a caption and no picture. Merge is set to
**Combine → By Position**, with the form connected to its second input.

**4. The Postfalcon node** (Post → Create) posts it:

- **Content:** `{{ $json.output[0].content[0].text }}`, the caption from the AI node.
- **When:** **Publish Now**. You can also pick **Schedule** with a date, or **Save as Draft** to
  check each post in Postfalcon before it goes out.
- **Additional Fields → Media Binary Fields:** `Photo`, the file from the form.

## Things Instagram is fussy about

- **Every post needs a photo or video.** There's no text-only Instagram post. If the Photo field
  is empty the post fails, with the reason shown in Postfalcon.
- **Photo shapes.** Instagram only takes photos between 4:5 (portrait) and 1.91:1 (wide). A
  photo outside that range is refused by Instagram, so Postfalcon fits it for you: it centres the
  photo on a blurred copy of itself at the nearest allowed shape. Your original isn't changed.
- **Videos go out as Reels.** Instagram stopped accepting plain feed videos in 2023.
- **Several photos make a carousel.** Put more than one binary field name in Media Binary Fields,
  separated by commas, and they're posted as one carousel (up to 10).

## Post to other platforms at the same time

The Postfalcon node isn't Instagram-only. Pick more accounts under **Account Names or IDs**, say
Facebook, Threads and Bluesky, and the same photo and caption go to each of them, one post per
account. The platforms Postfalcon supports are listed on the [home page](/).

## Where to take it next

- **Schedule instead of posting now.** Add a date field to the form and use it in **Scheduled
  For**, to plan a week of posts in one sitting.
- **Swap the form for something else.** A new photo in a Google Drive folder, a new row in a
  Google Sheet, or a new product in your shop can all start the same workflow.
- **Turn a blog post into social posts.** The
  [RSS to social media workflow](/blog/automate-social-media-posting-with-n8n) does that, with AI
  writing a short and a long version.
