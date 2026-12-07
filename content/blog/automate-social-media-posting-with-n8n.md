---
title: "How to Automate Social Media Posting with n8n"
slug: automate-social-media-posting-with-n8n
description: "Build an n8n workflow that turns every new blog post into social media posts: AI writes a short and a long version, and Postfalcon schedules them to Bluesky, Mastodon, LinkedIn and more. Free template included."
date: 2026-12-16
author: nathan
tags: ["Guides", "Automation"]
heroGradient: ["#ea4b71", "#ff6d5a"]
---

Publishing a blog post is half the job. Then you write a post for Bluesky, a longer one for
LinkedIn, find the image, and schedule each one. It's the same few steps every time, which makes
it a good job for [n8n](https://n8n.io).

This guide builds a workflow that does it for you. Whenever your blog (or any RSS feed) publishes
something new, AI writes two posts about it and Postfalcon schedules them for the next morning:

- a **short post** for Bluesky, Mastodon, Threads or Telegram, with the article's image;
- a **longer post** for LinkedIn or Facebook Pages.

You can build it in about 10 minutes, or import the finished template and fill in your details.

![The finished n8n workflow: RSS trigger, settings, image lookup, AI writer and two Postfalcon nodes](/images/blog/n8n-rss-to-social-workflow.png)

## What you need

- **n8n**, either [n8n Cloud](https://n8n.io) or self-hosted.
- **A Postfalcon account** with at least one connected social account. Bluesky, Mastodon and
  Telegram are free on [postfalcon.co](/signup). You can also
  [host Postfalcon yourself](/blog/self-host-a-social-media-scheduler-with-docker).
- **An OpenAI API key**, or any other chat model n8n supports. Each run costs a fraction of a cent.

## Step 1: add the Postfalcon node

The Postfalcon node is a verified n8n community node, so on n8n Cloud you add it like any
built-in node: click **+** on the canvas and search for **Postfalcon**.

On self-hosted n8n, verified community nodes may need to be switched on first. Alternatively,
install it under **Settings → Community Nodes → Install**, with the package name
`n8n-nodes-postfalcon`.

Then connect it:

1. In Postfalcon, open **Settings → API access** and click **Generate token**. Copy the token: it's
   shown only once.
2. In n8n, open the Postfalcon node, choose **Create new credential**, and paste the token. Set
   **Base URL** to `https://postfalcon.co`, or your own server's address.

## Step 2: watch your feed

Add an **RSS Feed Trigger** node and paste your blog's feed URL. Most blogs have one at `/feed`,
`/rss` or `/feed.xml`. It checks the feed every hour and passes on each new item, with its title,
summary, link and content.

## Step 3: keep the settings in one place

Add an **Edit Fields (Set)** node called *Settings*. Turn on **Include Other Fields**, and add:

| Field | Example | What it does |
|---|---|---|
| `postAtHour` | `9` | Hour of the next day to publish, in the workflow's timezone |
| `tone` | `plain and friendly` | How the posts should sound |
| `shortMaxCharacters` | `220` | Length of the short post, before the link |
| `longMaxWords` | `120` | Length of the LinkedIn / Facebook version |

Keeping these in one node means you can change the tone or time later without opening the
prompt. Keep the short post under 220 characters: the link is added after it, and Bluesky allows
300 in total.

## Step 4: find the article's image

Add a second **Edit Fields (Set)** node called *Find article image*, and give it one field,
`imageUrl`, with this expression:

```
{{ ($json.enclosure?.url || (($json.content || '').match(/<img[^>]+src="([^"]+)"/) || [])[1] || '').replace(/&amp;/g, '&').replace(/,/g, '%2C') }}
```

It uses the feed's image attachment if there is one, and otherwise the first image in the
article. The two `replace` calls clean up HTML-escaped ampersands, and the commas that some
image CDNs put in their URLs. If neither image exists, the field is empty and the post goes out
without one.

## Step 5: let AI write both posts

Add a **Basic LLM Chain** node, connect an **OpenAI Chat Model** to it, and switch on **Require
Specific Output Format**. Connect a **Structured Output Parser** with this example:

```json
{
  "short": "One or two sentences for Bluesky, Mastodon and Threads.",
  "long": "A longer post for LinkedIn and Facebook."
}
```

The parser makes the model return both versions as JSON in a single call, so each Postfalcon node
gets the text written for its platforms. For the prompt:

```
Write two social media posts announcing this new article.

Title: {{ $json.title }}
Summary: {{ $json.contentSnippet || $json.content || '' }}

short: for Bluesky, Mastodon and Threads. Under {{ $json.shortMaxCharacters }} characters.
long: for LinkedIn and Facebook. Up to {{ $json.longMaxWords }} words. Open with a hook,
give two or three takeaways, end with an invitation to read it.

Both: tone {{ $json.tone }}. No hashtags, no emojis, no link (the link is added separately).
```

Telling the model to leave out the link matters: models tend to invent or mangle URLs, so the
workflow adds the real one itself.

## Step 6: schedule the posts in Postfalcon

Add two **Postfalcon** nodes after the LLM chain, both set to **Post → Create**.

**Schedule short post:**

- **Accounts:** your Bluesky, Mastodon, Threads or Telegram accounts. Picking several posts to all
  of them, one post per account.
- **Content:** `{{ $json.output.short.trim() }}` followed by a blank line and
  `{{ $('Find article image').item.json.link }}`
- **When:** Schedule, with **Scheduled For** set to
  `{{ $now.plus({ days: 1 }).set({ hour: $('Settings').item.json.postAtHour, minute: 0 }).toISO() }}`
- **Additional Fields → Media URLs:** `{{ $('Find article image').item.json.imageUrl }}`

**Schedule long post:** the same, but with your LinkedIn or Facebook accounts, `output.long`
instead of `output.short`, and no Media URLs.

If you only use one kind of platform, delete the node you don't need.

## Test it safely

Before you switch the workflow on, set **When** to **Save as Draft** in both Postfalcon nodes and
click **Execute workflow**. n8n fetches the newest item in the feed and runs it through. The posts
appear as drafts in Postfalcon, where you can read them, and nothing is published.

Check the timezone under **Workflow settings → Timezone**, too. "9 o'clock tomorrow" is 9
o'clock in whatever timezone n8n is set to, which on a fresh install often isn't yours.

When the drafts look right, set **When** back to **Schedule** and activate the workflow. You can
also leave it on **Save as Draft** permanently: every new article then waits in Postfalcon for a
quick read and one click before it goes out.

## Skip the build: import the template

The finished workflow is on GitHub:
[rss-to-social-posts.json](https://github.com/postfalcon/n8n-nodes-postfalcon/blob/main/templates/rss-to-social-posts.json).
Download it, then in n8n create a workflow and choose **⋯ → Import from File**. The sticky notes
on the canvas walk you through the same setup as above.

## Where to take it next

- **Other sources.** Swap the RSS trigger for a Google Sheet, a Notion database, or a new YouTube
  upload. Anything n8n can read can become a post.
- **Recurring posts.** The Postfalcon node can repeat a post daily, weekly or monthly, which is
  handy for evergreen articles.
- **Know when something fails.** The **Postfalcon Trigger** node fires when a post is published
  or fails. Connect it to email or Slack and you'll hear about an expired login before your
  followers notice the silence. It uses webhooks, which are on the Team and Pro plans and on any
  self-hosted Postfalcon.
