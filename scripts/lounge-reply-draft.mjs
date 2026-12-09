#!/usr/bin/env node
/**
 * Reply drafts for the Pioneer Lounge. Odi decides the moment and the final text.
 * Nothing here posts anything: you copy the final text into the Lounge yourself.
 *
 *   node scripts/lounge-reply-draft.mjs new <postId> [--url <state-api-url>|--file <store.json>]
 *   node scripts/lounge-reply-draft.mjs check knowledge/2d-workflow/drafts/<postId>.md
 *
 * Checks: no bot/automation wording; every [L-00x] source exists; any mm:ss must come from a cited
 * lesson; untested things (concept lessons, 12 fps) must say "not yet tested"; settings without a
 * source must be marked [own].
 */
import fs from 'fs';
import path from 'path';

const ROOT = process.cwd();
const DRAFTS = path.join(ROOT, 'knowledge/2d-workflow/drafts');
const [cmd, target, ...rest] = process.argv.slice(2);
const flag = (n) => { const i = rest.indexOf(n); return i >= 0 ? rest[i + 1] : null; };
const lessons = JSON.parse(fs.readFileSync(path.join(ROOT, 'knowledge/2d-workflow/lessons.json'), 'utf8')).lessons;
const START = '<!-- DRAFT-START: write the final reply as Odi below -->';
const END = '<!-- DRAFT-END -->';

if (cmd === 'new') {
  if (!target) { console.error('Usage: new <postId>'); process.exit(2); }
  const url = flag('--url');
  const posts = url ? (await (await fetch(url)).json()).showcase : JSON.parse(fs.readFileSync(path.resolve(ROOT, flag('--file') || 'data/pioneer_lounge_store.json'), 'utf8')).showcase;
  const p = posts.find((x) => x.id === target);
  if (!p) { console.error(`Post ${target} not found`); process.exit(2); }
  const words = new Set(`${p.title} ${p.pitch} ${p.feedbackQuestion}`.toLowerCase().match(/[a-z0-9]{4,}/g) || []);
  const related = lessons.filter((l) => `${l.title} ${l.concreteStepsAndSettings.join(' ')}`.toLowerCase().match(/[a-z0-9]{4,}/g)?.some((w) => words.has(w)));
  const md = `# Draft reply to ${p.authorName} — ${p.title}
Post: ${p.id} · ${p.category} · ${p.postType} · ${p.odiReplied ? 'already replied once' : 'no reply yet'}
${p.mediaUrl ? `Link: ${p.mediaUrl}${p.linkPreview?.title ? ` (${p.linkPreview.title})` : ''}\n` : ''}${p.attachment ? `Upload: ${p.attachment.originalName}\n` : ''}Question: ${p.feedbackQuestion}
Context: ${p.pitch || '(none)'}

## Lessons that might help (cite as [L-00x]; only active ones have a verified receipt)
${(related.length ? related : lessons).map((l) => `- [${l.id}] ${l.title} — ${l.status}, ${l.timestampOrSection}`).join('\n')}

## Status: DRAFT — not published. Odi decides when and with which words.
${START}

${END}
`;
  fs.mkdirSync(DRAFTS, { recursive: true });
  const out = path.join(DRAFTS, `${p.id}.md`);
  fs.writeFileSync(out, md);
  console.log(`Created ${path.relative(ROOT, out)}`);
} else if (cmd === 'check') {
  const file = path.resolve(ROOT, target || '');
  if (!target || !fs.existsSync(file)) { console.error('Usage: check <draft.md>'); process.exit(2); }
  const raw = fs.readFileSync(file, 'utf8');
  const a = raw.indexOf(START), b = raw.indexOf(END);
  const text = (a >= 0 && b > a ? raw.slice(a + START.length, b) : raw).trim();
  const errors = [], warnings = [];
  if (text.length < 20) errors.push('Draft text is empty or too short (write the reply between the DRAFT markers).');
  for (const rx of [/\bai[- ]agents?\b/i, /\bchatbots?\b/i, /\bbots?\b/i, /\bautomated\b/i, /\bautonomous\b/i, /\bllm\b/i, /as an ai\b/i]) {
    const m = text.match(rx); if (m) errors.push(`Forbidden bot/automation wording: "${m[0]}"`);
  }
  const cited = [...new Set([...text.matchAll(/\[(L-\d{3})\]/g)].map((m) => m[1]))];
  const citedLessons = [];
  for (const id of cited) { const l = lessons.find((x) => x.id === id); if (!l) errors.push(`Unknown source ${id}`); else citedLessons.push(l); }
  const allowedTimes = new Set(citedLessons.flatMap((l) => (l.timestampOrSection.match(/\d{1,2}:\d{2}/g) || []).map((t) => t.replace(/^0/, ''))));
  for (const t of text.match(/\b\d{1,2}:\d{2}\b/g) || []) {
    if (!allowedTimes.has(t.replace(/^0/, ''))) errors.push(`Timecode ${t} is not in a cited lesson's receipt.`);
  }
  const untested = /\b12 ?fps\b/i.test(text) || citedLessons.some((l) => l.status !== 'actief in workflow');
  if (untested && !/not yet tested|nog niet (door mij )?getest/i.test(text)) errors.push('Mentions something untested (12 fps or a concept lesson): add "not yet tested by me".');
  if (/\b\d+ ?fps\b|\b\d{3,4}p\b|\b\d+ ?BPM\b/i.test(text) && cited.length === 0 && !/\[own\]/i.test(text)) warnings.push('Settings mentioned without a [L-00x] source — add the source or mark it [own] if it is from your own projects.');
  for (const w of warnings) console.warn('[WARN]', w);
  for (const e of errors) console.error('[FAIL]', e);
  if (errors.length) { console.error('\nDraft needs changes. Nothing was published.'); process.exit(1); }
  console.log('[PASS] Draft passes the checks. Copy the final text into the Lounge yourself when you are ready.');
} else {
  console.log('Usage: new <postId> | check <draft.md>');
  process.exit(2);
}
