#!/usr/bin/env node
/**
 * Structured link overview for the Pioneer Lounge (workspace-side scanning).
 * Usage:
 *   node scripts/lounge-links-report.mjs                 # JSON to stdout (local store)
 *   node scripts/lounge-links-report.mjs --md            # readable summary
 *   node scripts/lounge-links-report.mjs --url https://www.sillowmill.com/api/lounge/state
 *   node scripts/lounge-links-report.mjs --out knowledge/2d-workflow/inbox/links.json
 * Output contains member names: keep it in the git-ignored inbox/ folder, never commit it.
 */
import fs from 'fs';
import path from 'path';

const args = process.argv.slice(2);
const arg = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };
const ROOT = process.cwd();

async function loadPosts() {
  const url = arg('--url');
  if (url) {
    const r = await fetch(url);
    const j = await r.json();
    return j.showcase || [];
  }
  const file = path.resolve(ROOT, arg('--file') || 'data/pioneer_lounge_store.json');
  return JSON.parse(fs.readFileSync(file, 'utf8')).showcase || [];
}

const domainOf = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
const posts = await loadPosts();
const links = posts.filter((p) => p.mediaUrl).map((p) => ({
  postId: p.id,
  author: p.authorName,
  postType: p.postType || 'feedback',
  category: p.category,
  url: p.mediaUrl,
  domain: domainOf(p.mediaUrl),
  kind: p.linkPreview?.kind || 'other',
  previewStatus: p.linkPreview?.status || 'none',
  title: p.linkPreview?.title || null,
  description: p.linkPreview?.description || null,
  question: p.feedbackQuestion,
  odiReplied: Boolean(p.odiReplied || (p.replies || []).some((r) => r.isFounder)),
  createdAt: p.createdAt,
})).sort((a, b) => (a.odiReplied === b.odiReplied ? a.createdAt.localeCompare(b.createdAt) : a.odiReplied ? 1 : -1));

const count = (key) => links.reduce((m, l) => ((m[l[key]] = (m[l[key]] || 0) + 1), m), {});
const report = {
  generatedAt: new Date().toISOString(),
  totalPosts: posts.length,
  totalLinks: links.length,
  waitingForOdi: links.filter((l) => !l.odiReplied).length,
  byKind: count('kind'),
  byCategory: count('category'),
  links,
};

const out = arg('--out');
if (args.includes('--md')) {
  const lines = [`# Lounge links (${report.generatedAt.slice(0, 10)})`, `${report.totalLinks} links, ${report.waitingForOdi} waiting for Odi`, ''];
  for (const l of links) lines.push(`- [${l.odiReplied ? 'replied' : 'WAITING'}] ${l.author} · ${l.category} · ${l.kind} · ${l.title || l.domain} — ${l.url}\n  Question: ${l.question}`);
  const text = lines.join('\n');
  if (out) { fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, text + '\n'); } else console.log(text);
} else {
  const text = JSON.stringify(report, null, 2);
  if (out) { fs.mkdirSync(path.dirname(path.resolve(ROOT, out)), { recursive: true }); fs.writeFileSync(path.resolve(ROOT, out), text + '\n'); console.log(`Wrote ${out} (${links.length} links)`); }
  else console.log(text);
}
