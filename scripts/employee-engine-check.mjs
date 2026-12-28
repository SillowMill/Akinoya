#!/usr/bin/env node
/**
 * Sillow Mill / Äkinoya — Employee Engine Self-Check Loop Validator
 * -----------------------------------------------------------------
 * Automated 5-Gate pre-delivery check:
 *   Gate 1: Strict Vault Boundary (Folders 02-05 intact & protected)
 *   Gate 2: Authentic Voice of Odi (zero "AI-agent" / bot wording in UI, store & PDFs)
 *   Gate 3: Folder 01 Workflow PDFs validity (%PDF-1.4, xref, %%EOF, > 4 KB)
 *   Gate 4: Playbook & Bron-/Tijdcode-Receipts integrity (no unverified promotions)
 *   Gate 5: Clean repo data hygiene (zero E2E test markers or leftover uploads)
 *
 * Optional: pass `--draft-file <path>` to also voice-check a drafted Lounge Q&A reply.
 */

import fs from 'fs';
import path from 'path';
import { execSync, spawnSync } from 'child_process';

const ROOT = process.cwd();
const errors = [];
const warnings = [];
const passed = [];

const ok = (gate, msg) => passed.push(`[PASS] (${gate}) ${msg}`);
const fail = (gate, msg) => errors.push(`[FAIL] (${gate}) ${msg}`);
const warn = (gate, msg) => warnings.push(`[WARN] (${gate}) ${msg}`);

const FORBIDDEN_PUBLIC_PATTERNS = [
  /\bai[- ]agents?\b/i,
  /\bchatbots?\b/i,
  /\bautomated\s+bots?\b/i,
  /\bautonomous\s+agents?\b/i,
  /\bllm\s+agents?\b/i,
  /\bprompted\s+by\s+an\s+ai\b/i,
];

function checkForbiddenText(label, content) {
  for (const rx of FORBIDDEN_PUBLIC_PATTERNS) {
    const match = content.match(rx);
    if (match) {
      fail('Gate 2 · Voice of Odi', `Forbidden bot/AI-agent wording "${match[0]}" found in ${label}`);
      return false;
    }
  }
  return true;
}

// ─── Optional Draft Voice Check (--draft-file <path>) ─────────────────────────
const draftFlagIdx = process.argv.indexOf('--draft-file');
if (draftFlagIdx >= 0 && process.argv[draftFlagIdx + 1]) {
  const draftPath = path.resolve(ROOT, process.argv[draftFlagIdx + 1]);
  if (!fs.existsSync(draftPath)) {
    fail('Gate 2 · Draft', `Draft file not found: ${draftPath}`);
  } else {
    const draftText = fs.readFileSync(draftPath, 'utf8');
    if (checkForbiddenText(draftPath, draftText)) {
      ok('Gate 2 · Draft', `Drafted reply passed Odi voice & zero-bot check (${path.basename(draftPath)})`);
    }
  }
}

// ─── GATE 1: Strict Vault Boundary (Folders 02-05 Protected) ──────────────────
const driveVaultPath = path.join(ROOT, 'src/components/DriveFolderVault.tsx');
if (!fs.existsSync(driveVaultPath)) {
  fail('Gate 1 · Vault Boundary', 'Missing src/components/DriveFolderVault.tsx');
} else {
  const vaultSrc = fs.readFileSync(driveVaultPath, 'utf8');
  const requiredProtectedFolders = [
    '02_Logic_Template_Vocal_Chain',
    '03_A_Cappella_Stems',
    '04_Unreleased_Music',
    '05_Digital_Comic_Book',
  ];
  const missingProtected = requiredProtectedFolders.filter((name) => !vaultSrc.includes(name));
  if (missingProtected.length > 0) {
    fail('Gate 1 · Vault Boundary', `Protected folders missing in DriveFolderVault.tsx: ${missingProtected.join(', ')}`);
  } else {
    ok('Gate 1 · Vault Boundary', 'All 4 protected Vault folders (02-05) are intact in DriveFolderVault.tsx');
  }

  // Check git working tree for accidental modifications to protected audio/comic assets
  try {
    const diffOut = execSync('git diff --name-only HEAD', { cwd: ROOT, encoding: 'utf8' }).trim();
    const changedFiles = diffOut ? diffOut.split('\n').filter(Boolean) : [];
    const protectedAssetChanges = changedFiles.filter(
      (f) => f.startsWith('public/audio/') || /public\/assets\/Bing/i.test(f)
    );
    if (protectedAssetChanges.length > 0) {
      fail('Gate 1 · Vault Boundary', `Protected vault media modified: ${protectedAssetChanges.join(', ')}`);
    } else {
      ok('Gate 1 · Vault Boundary', 'Zero protected audio/comic media assets modified in working tree');
    }
  } catch {
    warn('Gate 1 · Vault Boundary', 'Unable to inspect git diff (not a git worktree)');
  }
}

// ─── GATE 2: Voice of Odi & Zero Bot/AI-Agent Wording ─────────────────────────
const userFacingFiles = [
  'src/components/PioneerLounge.tsx',
  'src/components/TwoColumnPricingSection.tsx',
  'src/components/DriveFolderVault.tsx',
  'src/components/MembershipGateModal.tsx',
  'src/components/WelcomeVisionPortal.tsx',
  'src/data/pioneerVault.ts',
  'src/server/pioneerLoungeService.ts',
  'data/pioneer_lounge_store.json',
];

let voiceCleanCount = 0;
for (const rel of userFacingFiles) {
  const full = path.join(ROOT, rel);
  if (!fs.existsSync(full)) {
    fail('Gate 2 · Voice of Odi', `Missing expected file: ${rel}`);
    continue;
  }
  const content = fs.readFileSync(full, 'utf8');
  if (checkForbiddenText(rel, content)) {
    voiceCleanCount++;
  }
}
if (voiceCleanCount === userFacingFiles.length) {
  ok('Gate 2 · Voice of Odi', `All ${voiceCleanCount} user-facing UI/lounge files contain 0 bot/AI-agent mentions`);
}

// ─── GATE 3: Folder 01 Workflow PDFs Validity & Sync ──────────────────────────
const workflowsDir = path.join(ROOT, 'public/assets/workflows');
if (!fs.existsSync(workflowsDir)) {
  fail('Gate 3 · Workflow PDFs', 'Missing public/assets/workflows directory');
} else {
  const vaultSrc = fs.existsSync(driveVaultPath) ? fs.readFileSync(driveVaultPath, 'utf8') : '';
  const referencedPdfs = Array.from(
    new Set(Array.from(vaultSrc.matchAll(/\/assets\/workflows\/([A-Za-z0-9._-]+\.pdf)/g)).map((m) => m[1]))
  );

  if (referencedPdfs.length === 0) {
    fail('Gate 3 · Workflow PDFs', 'No /assets/workflows/*.pdf links found in DriveFolderVault.tsx Folder 01');
  }

  const pdfsOnDisk = fs.readdirSync(workflowsDir).filter((f) => f.toLowerCase().endsWith('.pdf'));
  if (pdfsOnDisk.length !== 1) fail('Gate 3 · Workflow PDFs', `Folder 01 must hold exactly one PDF, found ${pdfsOnDisk.length}: ${pdfsOnDisk.join(', ')}`);
  if (!fs.existsSync(path.join(ROOT, 'src/assets/images/workflow_dossier_cover.png'))) fail('Gate 3 · Workflow PDFs', 'Missing dossier cover preview image');
  let validPdfCount = 0;
  for (const filename of referencedPdfs) {
    const pdfPath = path.join(workflowsDir, filename);
    if (!fs.existsSync(pdfPath)) {
      fail('Gate 3 · Workflow PDFs', `Referenced PDF missing on disk: public/assets/workflows/${filename}`);
      continue;
    }
    const buf = fs.readFileSync(pdfPath);
    const header = buf.subarray(0, 8).toString('ascii');
    const tail = buf.subarray(Math.max(0, buf.length - 32)).toString('ascii');
    if (!header.startsWith('%PDF-1.')) {
      fail('Gate 3 · Workflow PDFs', `Invalid PDF header in ${filename}`);
      continue;
    }
    if (!tail.includes('%%EOF')) {
      fail('Gate 3 · Workflow PDFs', `Missing %%EOF trailer in ${filename}`);
      continue;
    }
    if (buf.length < 4000) {
      fail('Gate 3 · Workflow PDFs', `PDF too small (${buf.length} bytes): ${filename}`);
      continue;
    }
    const rawStr = buf.toString('latin1');
    const startxrefMatch = rawStr.match(/startxref\s+(\d+)/);
    if (!startxrefMatch) {
      fail('Gate 3 · Workflow PDFs', `Missing startxref offset in ${filename}`);
      continue;
    }
    const xrefOffset = Number(startxrefMatch[1]);
    if (buf.subarray(xrefOffset, xrefOffset + 4).toString('ascii') !== 'xref') {
      fail('Gate 3 · Workflow PDFs', `Corrupted xref offset (${xrefOffset}) in ${filename}`);
      continue;
    }
    if (!checkForbiddenText(`PDF:${filename}`, rawStr)) {
      continue;
    }
    validPdfCount++;
  }

  if (validPdfCount === referencedPdfs.length && validPdfCount > 0) {
    ok(
      'Gate 3 · Workflow PDFs',
      `All ${validPdfCount} Folder 01 PDFs valid (%PDF-1.4, xref OK, %%EOF OK, >4KB, 0 bot mentions)`
    );
  }
}

// ─── GATE 4: Playbook & Bron-/Tijdcode-Receipts Integrity ─────────────────────
const lessonsPath = path.join(ROOT, 'knowledge/2d-workflow/lessons.json');
const playbookPath = path.join(ROOT, 'knowledge/2d-workflow/PLAYBOOK.md');
const selfCheckLogPath = path.join(ROOT, 'knowledge/2d-workflow/SELF_CHECK_LOG.md');
const requiredFrameworkFiles = [
  'AGENTS.md',
  '.agents/skills/higgsfield-2d-scout/SKILL.md',
  '.agents/skills/odi-self-check-loop/SKILL.md',
  'knowledge/2d-workflow/PLAYBOOK.md',
  'knowledge/2d-workflow/lessons.json',
  'knowledge/2d-workflow/SELF_CHECK_LOG.md',
];

for (const rel of requiredFrameworkFiles) {
  if (!fs.existsSync(path.join(ROOT, rel))) {
    fail('Gate 4 · Receipts & Playbook', `Missing required Employee Engine file: ${rel}`);
  }
}

if (fs.existsSync(lessonsPath) && fs.existsSync(playbookPath)) {
  try {
    const ledger = JSON.parse(fs.readFileSync(lessonsPath, 'utf8'));
    const playbookMd = fs.readFileSync(playbookPath, 'utf8');
    const lessons = Array.isArray(ledger.lessons) ? ledger.lessons : [];

    if (lessons.length === 0) {
      fail('Gate 4 · Receipts & Playbook', 'knowledge/2d-workflow/lessons.json has 0 lessons');
    }

    const VALID_STATUSES = new Set(['concept / gecheckt', 'actief in workflow']);
    let activeCount = 0;
    let conceptCount = 0;

    for (const l of lessons) {
      const tag = l?.id || '(no-id)';
      if (!l.id || !l.sourceTitle || !l.creator || !l.sourceUrl) {
        fail('Gate 4 · Receipts & Playbook', `Lesson ${tag} missing core receipt metadata`);
        continue;
      }
      if (!/^https:\/\/[^\s]+$/i.test(l.sourceUrl)) {
        fail('Gate 4 · Receipts & Playbook', `Lesson ${tag} has invalid sourceUrl: ${l.sourceUrl}`);
      }
      if (l.sourceUrl.includes('vertexaisearch.cloud.google.com/grounding-api-redirect')) {
        fail('Gate 4 · Receipts & Playbook', `Lesson ${tag} uses temporary redirect URL instead of canonical source URL`);
      }
      if (!VALID_STATUSES.has(l.status)) {
        fail('Gate 4 · Receipts & Playbook', `Lesson ${tag} has invalid status "${l.status}"`);
      }
      if (!Array.isArray(l.concreteStepsAndSettings) || l.concreteStepsAndSettings.length === 0) {
        fail('Gate 4 · Receipts & Playbook', `Lesson ${tag} missing concreteStepsAndSettings`);
      }
      if (!l.relevanceForOdi2DStyle || String(l.relevanceForOdi2DStyle).trim().length < 15) {
        fail('Gate 4 · Receipts & Playbook', `Lesson ${tag} missing relevanceForOdi2DStyle`);
      }
      if (!l.timestampOrSection || String(l.timestampOrSection).trim().length < 4) {
        fail('Gate 4 · Receipts & Playbook', `Lesson ${tag} missing timestampOrSection`);
      }
      if (l.status === 'actief in workflow') {
        activeCount++;
        if (l.receiptVerified !== true) {
          fail('Gate 4 · Receipts & Playbook', `Active lesson ${tag} must have receiptVerified: true`);
        }
        if (/pending|nog te/i.test(String(l.timestampOrSection))) {
          fail('Gate 4 · Receipts & Playbook', `Active lesson ${tag} still has pending timestampOrSection`);
        }
        if (l.sourceType === 'youtube_tutorial' && !/\d{1,2}:\d{2}/.test(String(l.timestampOrSection))) {
          fail('Gate 4 · Receipts & Playbook', `Active YouTube lesson ${tag} needs an mm:ss timecode`);
        }
      } else if (l.status === 'concept / gecheckt') {
        conceptCount++;
      }
      if (!playbookMd.includes(l.id)) {
        fail('Gate 4 · Receipts & Playbook', `Lesson ${tag} is in lessons.json but missing from PLAYBOOK.md`);
      }
    }

    if (fs.existsSync(selfCheckLogPath)) {
      const logText = fs.readFileSync(selfCheckLogPath, 'utf8');
      if (logText.trim().length < 100) {
        fail('Gate 4 · Receipts & Playbook', 'SELF_CHECK_LOG.md appears empty');
      }
    }

    ok(
      'Gate 4 · Receipts & Playbook',
      `${lessons.length} lessons verified (${activeCount} actief in workflow, ${conceptCount} concept / gecheckt); canonical URLs & PLAYBOOK.md synced`
    );
  } catch (err) {
    fail('Gate 4 · Receipts & Playbook', `Failed parsing lessons.json: ${err?.message || err}`);
  }
}

// ─── GATE 5: Clean Live/Repo Data Hygiene ─────────────────────────────────────
const TEST_MARKER_RX = /e2eqa|e2ebrowser|lina\.e2e/i;
for (const dataRel of ['data/pioneer_lounge_store.json', 'data/auth_users.json']) {
  const full = path.join(ROOT, dataRel);
  if (!fs.existsSync(full)) continue;
  const raw = fs.readFileSync(full, 'utf8');
  if (TEST_MARKER_RX.test(raw)) {
    fail('Gate 5 · Data Hygiene', `Leftover E2E test marker detected in ${dataRel}`);
  }
}
const uploadsDir = path.join(ROOT, 'data/lounge_uploads');
if (fs.existsSync(uploadsDir)) {
  const leftover = fs.readdirSync(uploadsDir).filter((f) => !f.startsWith('.'));
  if (leftover.length > 0) {
    fail('Gate 5 · Data Hygiene', `Leftover test upload files in data/lounge_uploads: ${leftover.join(', ')}`);
  }
}
if (!errors.some((e) => e.includes('Gate 5'))) {
  ok('Gate 5 · Data Hygiene', 'Zero E2E test markers or leftover test uploads in data/');
}

// ─── GATE 6: Build Artifacts, Source Maps & Secret/Title Leak Guard ───────────
const distAssetsDir = path.join(ROOT, 'dist/assets');
if (!fs.existsSync(distAssetsDir)) {
  warn('Gate 6 · Build Security', 'dist/assets/ not found yet — run `npm run build` before final verification');
} else {
  const assetFiles = fs.readdirSync(distAssetsDir);
  const mapFiles = assetFiles.filter((f) => f.endsWith('.map'));
  if (mapFiles.length > 0) {
    fail('Gate 6 · Build Security', `Production source maps detected in dist/assets/: ${mapFiles.join(', ')}`);
  }

  const FORBIDDEN_CLIENT_SECRETS = [
    'SUPABASE_SERVICE_ROLE_KEY',
    'VAULT_HMAC_SECRET',
    'VAULT_STREAM_SECRET',
    'VAULT_DOWNLOAD_SECRET',
    'STRIPE_SECRET_KEY',
    'STRIPE_WEBHOOK_SECRET',
    'RESEND_API_KEY',
    'GOOGLE_SHEETS_CLIENT_SECRET',
    'GOOGLE_SHEETS_REFRESH_TOKEN',
    'GEMINI_API_KEY',
    'Thought That I',
    'One More Time',
    'Right Now',
  ];

  const jsFiles = assetFiles.filter((f) => f.endsWith('.js'));
  for (const jsFile of jsFiles) {
    const content = fs.readFileSync(path.join(distAssetsDir, jsFile), 'utf8');
    if (content.includes('sourceMappingURL=')) {
      fail('Gate 6 · Build Security', `Inline sourceMappingURL reference found in dist/assets/${jsFile}`);
    }
    for (const secret of FORBIDDEN_CLIENT_SECRETS) {
      if (content.includes(secret)) {
        fail('Gate 6 · Build Security', `Sensitive string "${secret}" leaked in client bundle dist/assets/${jsFile}`);
      }
    }
  }

  if (!errors.some((e) => e.includes('Gate 6'))) {
    ok(
      'Gate 6 · Build Security',
      `0 .map files, 0 server secret leaks, and 0 unreleased track title leaks across ${jsFiles.length} client bundle(s)`
    );
  }
}

// ─── GATE 7: Active MP4 Video Integrity (H.264 + yuv420p + faststart) ─────────
function parseMp4Boxes(buf, start, end) {
  const boxes = [];
  let pos = start;
  while (pos + 8 <= end) {
    let size = buf.readUInt32BE(pos);
    const type = buf.subarray(pos + 4, pos + 8).toString('ascii');
    let headerSize = 8;
    if (size === 1) {
      if (pos + 16 > end) break;
      size = Number(buf.readBigUInt64BE(pos + 8));
      headerSize = 16;
    } else if (size === 0) {
      size = end - pos;
    }
    if (size < headerSize || pos + size > end) break;
    boxes.push({ type, offset: pos, size, dataStart: pos + headerSize, dataEnd: pos + size });
    pos += size;
  }
  return boxes;
}

function findMp4Boxes(buf, start, end, targets, acc = []) {
  const containers = new Set(['moov', 'trak', 'mdia', 'minf', 'stbl', 'edts']);
  for (const b of parseMp4Boxes(buf, start, end)) {
    if (targets.has(b.type)) acc.push(b);
    if (containers.has(b.type)) findMp4Boxes(buf, b.dataStart, b.dataEnd, targets, acc);
  }
  return acc;
}

function inspectMp4Compliance(filePath) {
  const buf = fs.readFileSync(filePath);
  const top = parseMp4Boxes(buf, 0, buf.length);
  const moov = top.find((b) => b.type === 'moov');
  const mdat = top.find((b) => b.type === 'mdat');
  const issues = [];
  if (!moov || !mdat || moov.offset >= mdat.offset) {
    issues.push('not faststart (moov must precede mdat)');
  }
  let codec = null;
  let profileIdc = null;
  if (moov) {
    const traks = parseMp4Boxes(buf, moov.dataStart, moov.dataEnd).filter((b) => b.type === 'trak');
    for (const trak of traks) {
      const hdlrs = findMp4Boxes(buf, trak.dataStart, trak.dataEnd, new Set(['hdlr']));
      const isVideo = hdlrs.some((h) => buf.subarray(h.dataStart + 8, h.dataStart + 12).toString('ascii') === 'vide');
      if (!isVideo) continue;
      const stsd = findMp4Boxes(buf, trak.dataStart, trak.dataEnd, new Set(['stsd']))[0];
      if (stsd && stsd.dataStart + 16 <= stsd.dataEnd) {
        const entry = parseMp4Boxes(buf, stsd.dataStart + 8, stsd.dataEnd)[0];
        if (entry) {
          codec = entry.type;
          if (entry.dataStart + 78 < entry.dataEnd) {
            const avcC = parseMp4Boxes(buf, entry.dataStart + 78, entry.dataEnd).find((s) => s.type === 'avcC');
            if (avcC && avcC.dataStart + 4 <= avcC.dataEnd) {
              profileIdc = buf[avcC.dataStart + 1];
            }
          }
        }
      }
    }
  }
  if (codec !== 'avc1' && codec !== 'avc3') {
    issues.push(`codec=${codec || 'unknown'} (must be h264/avc1)`);
  }
  if (![66, 77, 88, 100].includes(profileIdc)) {
    issues.push(`profile_idc=${profileIdc ?? 'unknown'} (must be 8-bit yuv420p profile 66/77/88/100)`);
  }
  return issues;
}

let trackedMp4s = [];
try {
  const out = execSync("git ls-files '*.mp4'", { cwd: ROOT, encoding: 'utf8' }).trim();
  trackedMp4s = out ? out.split('\n').filter((p) => p && fs.existsSync(path.join(ROOT, p))) : [];
} catch {
  trackedMp4s = [];
}

if (trackedMp4s.length === 0) {
  warn('Gate 7 · Video Integrity', 'No tracked .mp4 files found to inspect');
} else {
  let compliantCount = 0;
  for (const rel of trackedMp4s) {
    const mp4Issues = inspectMp4Compliance(path.join(ROOT, rel));
    if (mp4Issues.length > 0) {
      fail('Gate 7 · Video Integrity', `${rel}: ${mp4Issues.join('; ')}`);
    } else {
      compliantCount++;
    }
  }
  if (compliantCount === trackedMp4s.length) {
    ok(
      'Gate 7 · Video Integrity',
      `All ${compliantCount} active .mp4 assets verified (H.264 avc1, 8-bit yuv420p, faststart moov-first)`
    );
  }
}

// ─── GATE 7b: Short-Loop Rapid-Cut Warning Guard ──────────────────────────────
// Warns if any short .mp4 (<= 6s) in public/assets/videos/ or public/videos/services/
// contains more than 2 hard cuts (ffmpeg scene>0.35 when installed, macOS AVFoundation fallback).
const SCENE_SCAN_DIRS = ['public/assets/videos', 'public/videos/services'];
const SHORT_LOOP_MAX_SECONDS = 6.0;
const SHORT_LOOP_MAX_CUTS = 2;

const sceneScanTargets = [];
for (const relDir of SCENE_SCAN_DIRS) {
  const absDir = path.join(ROOT, relDir);
  if (!fs.existsSync(absDir)) continue;
  for (const name of fs.readdirSync(absDir).sort()) {
    if (name.toLowerCase().endsWith('.mp4')) {
      sceneScanTargets.push(path.join(relDir, name));
    }
  }
}

function clusterCutTimestamps(timestamps, debounceSec = 0.30) {
  const sorted = [...timestamps].sort((a, b) => a - b);
  const clustered = [];
  for (const ts of sorted) {
    if (clustered.length === 0 || ts - clustered[clustered.length - 1] >= debounceSec) {
      clustered.push(ts);
    }
  }
  return clustered;
}

function detectSceneCutsWithFfmpeg(relPaths) {
  const probe = spawnSync('ffmpeg', ['-version'], { encoding: 'utf8' });
  if (probe.error || probe.status !== 0) return null;
  const results = new Map();
  for (const rel of relPaths) {
    const abs = path.join(ROOT, rel);
    const res = spawnSync(
      'ffmpeg',
      ['-i', abs, '-vf', "select='gt(scene,0.35)',showinfo", '-f', 'null', '-'],
      { encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 }
    );
    const stderr = res.stderr || '';
    const durMatch = stderr.match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/);
    const duration = durMatch
      ? Number(durMatch[1]) * 3600 + Number(durMatch[2]) * 60 + Number(durMatch[3])
      : 0;
    const cuts = [];
    for (const m of stderr.matchAll(/pts_time:\s*([0-9]+(?:\.[0-9]+)?)/g)) {
      cuts.push(Number(m[1]));
    }
    results.set(rel, { duration, cuts: clusterCutTimestamps(cuts) });
  }
  return results;
}

function detectSceneCutsWithMacOsAVFoundation(relPaths) {
  if (process.platform !== 'darwin' || relPaths.length === 0) return null;
  const swiftSrc = `
import AVFoundation
import Foundation

struct VideoReport: Encodable {
  let file: String
  let duration: Double
  let cuts: [Double]
}

var reports: [VideoReport] = []
for rel in Array(CommandLine.arguments.dropFirst()) {
  let asset = AVURLAsset(url: URL(fileURLWithPath: rel))
  let dur = CMTimeGetSeconds(asset.duration)
  guard let reader = try? AVAssetReader(asset: asset),
        let track = asset.tracks(withMediaType: .video).first else {
    reports.append(VideoReport(file: rel, duration: dur.isFinite ? dur : 0, cuts: []))
    continue
  }
  let out = AVAssetReaderTrackOutput(track: track, outputSettings: [
    kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA
  ])
  reader.add(out)
  reader.startReading()

  var prevPix: [UInt8]? = nil
  var prevHist: [Double]? = nil
  var prevMafd: Double = 0
  var lastSamplePts: Double = -1
  var rawCuts: [Double] = []

  while let sb = out.copyNextSampleBuffer() {
    let pts = CMTimeGetSeconds(CMSampleBufferGetPresentationTimeStamp(sb))
    if lastSamplePts >= 0 && (pts - lastSamplePts) < 0.035 { continue }
    lastSamplePts = pts
    guard let pb = CMSampleBufferGetImageBuffer(sb) else { continue }
    CVPixelBufferLockBaseAddress(pb, .readOnly)
    let w = CVPixelBufferGetWidth(pb), h = CVPixelBufferGetHeight(pb), bpr = CVPixelBufferGetBytesPerRow(pb)
    let ptr = CVPixelBufferGetBaseAddress(pb)!.assumingMemoryBound(to: UInt8.self)
    let G = 48
    var cur = [UInt8]()
    cur.reserveCapacity(G * G * 3)
    var hist = [Double](repeating: 0, count: 48)
    for gy in 0..<G {
      let y = gy * h / G
      for gx in 0..<G {
        let x = gx * w / G
        let o = y * bpr + x * 4
        let b = ptr[o], g = ptr[o+1], r = ptr[o+2]
        cur.append(b); cur.append(g); cur.append(r)
        hist[Int(r) >> 4] += 1; hist[16 + (Int(g) >> 4)] += 1; hist[32 + (Int(b) >> 4)] += 1
      }
    }
    CVPixelBufferUnlockBaseAddress(pb, .readOnly)
    let totalPix = Double(G * G)
    for i in 0..<48 { hist[i] /= totalPix }

    if let p = prevPix, let ph = prevHist {
      var sad = 0
      for i in 0..<cur.count { sad += abs(Int(cur[i]) - Int(p[i])) }
      let mafd = Double(sad) / Double(cur.count)
      let ffScore = min(1.0, max(0.0, min(mafd, abs(mafd - prevMafd)) / 100.0))
      var hdiff = 0.0
      for i in 0..<48 { hdiff += abs(hist[i] - ph[i]) }
      if ffScore > 0.35 || (hdiff / 6.0) > 0.18 { rawCuts.append(pts) }
      prevMafd = mafd
    }
    prevPix = cur
    prevHist = hist
  }

  var clustered: [Double] = []
  for ts in rawCuts.sorted() {
    if let last = clustered.last, (ts - last) < 0.30 { continue }
    clustered.append((ts * 100.0).rounded() / 100.0)
  }
  reports.append(VideoReport(file: rel, duration: dur.isFinite ? (dur * 100.0).rounded() / 100.0 : 0, cuts: clustered))
}

if let data = try? JSONEncoder().encode(reports), let s = String(data: data, encoding: .utf8) { print(s) }
`;
  const run = spawnSync('swift', ['-', ...relPaths], {
    cwd: ROOT,
    input: swiftSrc,
    encoding: 'utf8',
    maxBuffer: 20 * 1024 * 1024,
  });
  if (run.error || run.status !== 0) return null;
  const stdout = (run.stdout || '').trim();
  const jsonStart = stdout.indexOf('[');
  if (jsonStart === -1) return null;
  try {
    const map = new Map();
    for (const item of JSON.parse(stdout.slice(jsonStart))) {
      map.set(item.file, { duration: Number(item.duration) || 0, cuts: item.cuts || [] });
    }
    return map;
  } catch {
    return null;
  }
}

if (sceneScanTargets.length > 0) {
  const ffmpegResults = detectSceneCutsWithFfmpeg(sceneScanTargets);
  const avfResults = detectSceneCutsWithMacOsAVFoundation(sceneScanTargets);

  if (!ffmpegResults && !avfResults) {
    warn('Gate 7b · Short-Loop Cuts', `Skipped scene-cut scan for ${sceneScanTargets.length} video(s) (no ffmpeg/AVFoundation)`);
  } else {
    let warnedCount = 0;
    for (const rel of sceneScanTargets) {
      const f = ffmpegResults?.get(rel);
      const a = avfResults?.get(rel);
      const duration = f?.duration || a?.duration || 0;
      const mergedCuts = clusterCutTimestamps([...(f?.cuts || []), ...(a?.cuts || [])]);

      if (duration > 0 && duration <= SHORT_LOOP_MAX_SECONDS && mergedCuts.length > SHORT_LOOP_MAX_CUTS) {
        warnedCount++;
        const tsList = mergedCuts.map((t) => `${t.toFixed(2)}s`).join(', ');
        warn(
          'Gate 7b · Short-Loop Cuts',
          `${rel} (${duration.toFixed(2)}s) has ${mergedCuts.length} hard cuts (>${SHORT_LOOP_MAX_CUTS} max for <=${SHORT_LOOP_MAX_SECONDS}s) at [${tsList}]`
        );
      }
    }
    if (warnedCount === 0) {
      ok('Gate 7b · Short-Loop Cuts', `All ${sceneScanTargets.length} trailer/service .mp4 files have <=${SHORT_LOOP_MAX_CUTS} hard cuts in short loops`);
    } else {
      ok('Gate 7b · Short-Loop Cuts', `Scanned ${sceneScanTargets.length} trailer/service .mp4 files (${warnedCount} short-loop rapid-cut warning(s) reported above)`);
    }
  }
}

// ─── Report Summary ───────────────────────────────────────────────────────────
console.log('\n=== SILLOW MILL EMPLOYEE ENGINE — 7-GATE SELF-CHECK ===');
for (const line of passed) console.log(' ', line);
for (const line of warnings) console.warn(' ', line);
for (const line of errors) console.error(' ', line);

if (errors.length > 0) {
  console.error(`\nSELF-CHECK FAILED (${errors.length} issue(s)) — Repair all findings before delivery.\n`);
  process.exit(1);
}

console.log(`\nSELF-CHECK PASSED (${passed.length} checks, 0 failures, ${warnings.length} warnings).\n`);
