// node ops/gmail-batch.js <command> [batch file]
//
// Sends a batch of one-to-one emails from your own Gmail, with a stop in between for editing:
//
//   auth                    one-time: sign in to Gmail and save the refresh token in ops/.env
//   draft  <batch.json>     put every email in the batch into Gmail as a draft
//   status <batch.json>     list the batch's drafts: still waiting, deleted, or sent
//   send   <batch.json>     send the batch's drafts as they are now (edits included); a draft you
//                           deleted in Gmail is skipped. Asks first; --yes skips the question.
//                           Waits a random 2-5 minutes between emails (--gap=MIN,MAX in minutes
//                           to change it), so they read as sent by hand; leave the terminal open.
//
// A batch file (ops/batches/, git-ignored) is { "batch": "2026-12-03", "emails": [ { "name",
// "to", "subject", "body" } ] }. What has been drafted and sent is kept next to it in
// <batch>.state.json, so running draft twice doesn't duplicate and send never sends twice.
//
// Needs, in ops/.env: GMAIL_CLIENT_ID + GMAIL_CLIENT_SECRET (a "Desktop app" OAuth client in a
// Google Cloud project of its own, with the Gmail API on), and GMAIL_REFRESH_TOKEN, which `auth`
// writes. Scope gmail.compose: create, edit and send drafts; it can't read the rest of the
// mailbox. Raw fetch, no Google SDK, imports nothing from the app. A CLI script: logs with console.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const ENV_FILE = fileURLToPath(new URL('.env', import.meta.url));
dotenv.config({ path: ENV_FILE });

const SCOPE = 'https://www.googleapis.com/auth/gmail.compose';
const REDIRECT_URI = 'http://127.0.0.1:8765';
const GMAIL = 'https://gmail.googleapis.com/gmail/v1/users/me';
const DEFAULT_GAP_MINUTES = [2, 5]; // random wait between sends

function fail(message) {
  console.error(message);
  process.exit(1);
}

function env(name) {
  const value = (process.env[name] || '').trim();
  return value && !value.includes('change-me') ? value : '';
}

async function ask(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  try {
    return (await rl.question(question)).trim();
  } finally {
    rl.close();
  }
}

function saveEnvValue(name, value) {
  let text = fs.existsSync(ENV_FILE) ? fs.readFileSync(ENV_FILE, 'utf8') : '';
  const line = `${name}=${value}`;
  const pattern = new RegExp(`^${name}=.*$`, 'm');
  text = pattern.test(text) ? text.replace(pattern, line) : `${text.replace(/\n?$/, '\n')}${line}\n`;
  fs.writeFileSync(ENV_FILE, text, { mode: 0o600 });
}

// ---- OAuth ------------------------------------------------------------------------------

function clientCredentials() {
  const id = env('GMAIL_CLIENT_ID');
  const secret = env('GMAIL_CLIENT_SECRET');
  if (!id || !secret) fail('Set GMAIL_CLIENT_ID and GMAIL_CLIENT_SECRET in ops/.env first (see ops/README.md).');
  return { id, secret };
}

async function tokenRequest(params) {
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(params),
  });
  const data = await res.json();
  if (!res.ok) {
    const hint = data.error === 'invalid_grant' ? ' Run `node ops/gmail-batch.js auth` again.' : '';
    fail(`Google refused the token request: ${data.error} ${data.error_description || ''}.${hint}`);
  }
  return data;
}

async function auth() {
  const { id, secret } = clientCredentials();
  const verifier = crypto.randomBytes(32).toString('base64url');
  const challenge = crypto.createHash('sha256').update(verifier).digest('base64url');
  const state = crypto.randomBytes(16).toString('hex');
  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  url.search = new URLSearchParams({
    client_id: id,
    redirect_uri: REDIRECT_URI,
    response_type: 'code',
    scope: SCOPE,
    access_type: 'offline',
    prompt: 'consent',
    code_challenge: challenge,
    code_challenge_method: 'S256',
    state,
  });
  console.log('\n1. Open this link in your browser and sign in with the Gmail account you send from:\n');
  console.log(url.toString());
  console.log('\n2. Google will then show "This site can\'t be reached" on 127.0.0.1. That is expected.');
  console.log('   Copy the whole address from the address bar (it starts http://127.0.0.1:8765/?state=...).\n');
  const pasted = await ask('3. Paste it here: ');
  let back;
  try {
    back = new URL(pasted);
  } catch {
    fail('That isn\'t the address from the browser bar. Run auth again.');
  }
  if (back.searchParams.get('error')) fail(`Google says: ${back.searchParams.get('error')}`);
  if (back.searchParams.get('state') !== state) fail('That address is from a different sign-in attempt. Run auth again.');
  const code = back.searchParams.get('code');
  if (!code) fail('No code in that address. Run auth again.');

  const tokens = await tokenRequest({
    client_id: id,
    client_secret: secret,
    code,
    code_verifier: verifier,
    grant_type: 'authorization_code',
    redirect_uri: REDIRECT_URI,
  });
  if (!tokens.refresh_token) fail('Google sent no refresh token. Remove the app at myaccount.google.com/permissions and run auth again.');
  saveEnvValue('GMAIL_REFRESH_TOKEN', tokens.refresh_token);

  const profile = await gmail('GET', '/profile', null, tokens.access_token);
  console.log(`\nDone: signed in as ${profile.emailAddress}. Refresh token saved in ops/.env.`);
}

let accessToken;
async function getAccessToken() {
  if (accessToken) return accessToken;
  const { id, secret } = clientCredentials();
  const refresh = env('GMAIL_REFRESH_TOKEN');
  if (!refresh) fail('Not signed in to Gmail yet: run `node ops/gmail-batch.js auth`.');
  const tokens = await tokenRequest({ client_id: id, client_secret: secret, refresh_token: refresh, grant_type: 'refresh_token' });
  accessToken = tokens.access_token;
  return accessToken;
}

async function gmail(method, pathname, body, token) {
  const res = await fetch(`${GMAIL}${pathname}`, {
    method,
    headers: {
      authorization: `Bearer ${token || (await getAccessToken())}`,
      ...(body ? { 'content-type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 404) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Gmail ${method} ${pathname}: ${res.status} ${data.error?.message || ''}`);
  return data;
}

// ---- Batch files ----------------------------------------------------------------------

function loadBatch(file) {
  if (!file) fail('Give the batch file, e.g. ops/batches/2026-12-03.json');
  if (!fs.existsSync(file)) fail(`No such file: ${file}`);
  const batch = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!Array.isArray(batch.emails) || batch.emails.length === 0) fail('The batch file has no "emails".');
  for (const [i, e] of batch.emails.entries()) {
    if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(e.to || '')) fail(`Email ${i + 1}: "to" isn't one email address.`);
    if (!e.subject || !e.body) fail(`Email ${i + 1} (${e.to}): needs a subject and a body.`);
  }
  const stateFile = file.replace(/\.json$/, '') + '.state.json';
  const state = fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, 'utf8')) : { drafts: [] };
  const save = () => fs.writeFileSync(stateFile, JSON.stringify(state, null, 2) + '\n');
  return { batch, state, save, name: batch.batch || path.basename(file, '.json') };
}

function encodeHeader(text) {
  return /^[\x20-\x7e]*$/.test(text) ? text : `=?UTF-8?B?${Buffer.from(text, 'utf8').toString('base64')}?=`;
}

function rawMessage({ to, subject, body }) {
  const bodyB64 = Buffer.from(body.replace(/\r?\n/g, '\r\n'), 'utf8').toString('base64').replace(/.{76}/g, '$&\r\n');
  const mime = [
    `To: ${to}`,
    `Subject: ${encodeHeader(subject)}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    bodyB64,
  ].join('\r\n');
  return Buffer.from(mime, 'utf8').toString('base64url');
}

// The draft as it is in Gmail now (the user may have edited To/Subject), or null if deleted.
async function currentDraft(draftId) {
  const draft = await gmail('GET', `/drafts/${draftId}?format=metadata&metadataHeaders=To&metadataHeaders=Subject`);
  if (!draft) return null;
  const headers = Object.fromEntries((draft.message.payload?.headers || []).map((h) => [h.name.toLowerCase(), h.value]));
  return { to: headers.to || '(no recipient)', subject: headers.subject || '(no subject)' };
}

// ---- Commands -------------------------------------------------------------------------

async function draft(file) {
  const { batch, state, save, name } = loadBatch(file);
  let made = 0;
  for (const email of batch.emails) {
    const key = email.to.toLowerCase();
    if (state.drafts.some((d) => d.key === key)) {
      console.log(`  ${email.to}: already drafted, skipped`);
      continue;
    }
    const created = await gmail('POST', '/drafts', { message: { raw: rawMessage(email) } });
    state.drafts.push({ key, name: email.name, to: email.to, draftId: created.id, draftedAt: new Date().toISOString() });
    save();
    made += 1;
    console.log(`  ${email.to}: drafted`);
  }
  console.log(`\n${made} new draft(s) for batch ${name}. Edit or delete them in Gmail (Drafts), then:`);
  console.log(`  node ops/gmail-batch.js send ${file}`);
}

async function status(file) {
  const { state, name } = loadBatch(file);
  if (state.drafts.length === 0) return console.log(`Batch ${name}: nothing drafted yet.`);
  console.log(`Batch ${name}:`);
  for (const d of state.drafts) {
    if (d.sentAt) {
      console.log(`  SENT     ${d.sentTo || d.to}  (${d.sentAt})`);
      continue;
    }
    const now = await currentDraft(d.draftId);
    console.log(now ? `  DRAFT    ${now.to}  "${now.subject}"` : `  DELETED  ${d.to}  (removed in Gmail, won't be sent)`);
  }
}

function gapMs([min, max]) {
  return Math.round((min + Math.random() * (max - min)) * 60_000);
}

async function send(file, yes, gap) {
  const { state, save, name } = loadBatch(file);
  const queue = [];
  for (const d of state.drafts.filter((x) => !x.sentAt)) {
    const now = await currentDraft(d.draftId);
    if (!now) {
      console.log(`  skipping ${d.to}: draft deleted in Gmail`);
      continue;
    }
    if (now.to.includes(',')) fail(`The draft to ${d.to} now has several recipients (${now.to}). Fix it in Gmail first.`);
    queue.push({ d, now });
  }
  if (queue.length === 0) return console.log(`Batch ${name}: nothing left to send.`);

  console.log(`\nAbout to send ${queue.length} email(s) from batch ${name}, as they are in Gmail now:`);
  for (const { now } of queue) console.log(`  ${now.to}  "${now.subject}"`);
  if (!yes && (await ask('\nType "send" to send them: ')).toLowerCase() !== 'send') return console.log('Nothing sent.');

  let sent = 0;
  for (const [i, { d, now }] of queue.entries()) {
    try {
      const message = await gmail('POST', '/drafts/send', { id: d.draftId });
      if (!message) throw new Error('draft no longer exists');
      Object.assign(d, { sentAt: new Date().toISOString(), sentTo: now.to, messageId: message.id });
      save();
      sent += 1;
      console.log(`  sent: ${now.to}`);
    } catch (err) {
      console.error(`  FAILED: ${now.to}: ${err.message} (left as a draft; run send again to retry)`);
    }
    if (i < queue.length - 1) {
      const wait = gapMs(gap);
      console.log(`    next in ${Math.round(wait / 6000) / 10} min`);
      await new Promise((r) => setTimeout(r, wait));
    }
  }
  console.log(`\n${sent} of ${queue.length} sent. They're in Gmail's Sent folder.`);
}

const [command, file, ...flags] = process.argv.slice(2);
if (command === 'auth') await auth();
else if (command === 'draft') await draft(file);
else if (command === 'status') await status(file);
else if (command === 'send') {
  const gapFlag = flags.find((f) => f.startsWith('--gap='));
  const gap = gapFlag ? gapFlag.slice(6).split(',').map(Number) : DEFAULT_GAP_MINUTES;
  if (gap.length !== 2 || gap.some((n) => !(n >= 0)) || gap[0] > gap[1]) fail('--gap takes MIN,MAX in minutes, e.g. --gap=2,5');
  await send(file, flags.includes('--yes'), gap);
} else fail('Usage: node ops/gmail-batch.js auth | draft <batch.json> | status <batch.json> | send <batch.json> [--yes] [--gap=MIN,MAX]');
