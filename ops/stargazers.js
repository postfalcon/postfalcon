#!/usr/bin/env node
// Lists who starred (and forked) the GitHub repo, with what each person shows publicly on their
// profile: name, company, website, X handle, location, bio, follower count. Writes a CSV, biggest
// following first, so people who run an audience (possible partners) are easy to spot.
//
// Deliberately leaves out email addresses: GitHub's Acceptable Use Policy forbids using data from
// GitHub to send unsolicited email. Reach people through what they list themselves (website, X),
// one personal note at a time.
//
//   node ops/stargazers.js [owner/repo] [--out=file.csv]
//
// Needs GITHUB_TOKEN in ops/.env: a fine-grained token with no permissions at all is enough
// (github.com -> Settings -> Developer settings -> Fine-grained tokens), since stargazer lists
// only need a logged-in request.

import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

dotenv.config({ path: fileURLToPath(new URL('.env', import.meta.url)) });

const args = process.argv.slice(2);
const repo = args.find((a) => !a.startsWith('--')) || 'postfalcon/postfalcon';
const out = (args.find((a) => a.startsWith('--out=')) || '').slice(6)
  || fileURLToPath(new URL(`stargazers-${new Date().toISOString().slice(0, 10)}.csv`, new URL('batches/', import.meta.url)));
const token = process.env.GITHUB_TOKEN;
if (!token || token === 'change-me') {
  console.error('Set GITHUB_TOKEN in ops/.env (see the comment at the top of this script).');
  process.exit(1);
}

async function gh(path, accept = 'application/vnd.github+json') {
  const res = await fetch(`https://api.github.com${path}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: accept, 'User-Agent': 'ops-stargazers' },
  });
  if (!res.ok) throw new Error(`GitHub ${res.status} on ${path}: ${await res.text()}`);
  return res.json();
}

async function all(path, accept) {
  const items = [];
  for (let page = 1; ; page++) {
    const batch = await gh(`${path}${path.includes('?') ? '&' : '?'}per_page=100&page=${page}`, accept);
    items.push(...batch);
    if (batch.length < 100) return items;
  }
}

const stars = await all(`/repos/${repo}/stargazers`, 'application/vnd.github.star+json');
const forks = await all(`/repos/${repo}/forks`);

const people = new Map();
for (const s of stars) people.set(s.user.login, { login: s.user.login, starred_at: s.starred_at.slice(0, 10), forked: '' });
for (const f of forks) {
  const p = people.get(f.owner.login) || { login: f.owner.login, starred_at: '' };
  p.forked = f.created_at.slice(0, 10);
  people.set(f.owner.login, p);
}

for (const p of people.values()) {
  const u = await gh(`/users/${p.login}`);
  Object.assign(p, {
    name: u.name || '', company: u.company || '', website: u.blog || '',
    x: u.twitter_username ? `https://x.com/${u.twitter_username}` : '',
    location: u.location || '', followers: u.followers, public_repos: u.public_repos,
    bio: (u.bio || '').replace(/\s+/g, ' '), github: u.html_url,
  });
}

const cols = ['login', 'name', 'followers', 'company', 'website', 'x', 'location', 'bio', 'starred_at', 'forked', 'public_repos', 'github'];
const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
const rows = [...people.values()].sort((a, b) => b.followers - a.followers);
writeFileSync(out, [cols.join(','), ...rows.map((r) => cols.map((c) => esc(r[c])).join(','))].join('\n') + '\n');

console.log(`${stars.length} stars, ${forks.length} forks, ${rows.length} people -> ${out}\n`);
for (const r of rows) {
  console.log(`${String(r.followers).padStart(6)}  ${r.login.padEnd(22)} ${[r.name, r.company, r.website, r.x].filter(Boolean).join(' | ')}`);
}
