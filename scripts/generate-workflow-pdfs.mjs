#!/usr/bin/env node
/**
 * Sillow Mill 2D Production Workflow — one studio dossier (PDF).
 *   npm run generate:workflow-pdfs
 * Builds a dark Sillow Mill / Äkinoya styled HTML document and prints it with headless Chrome.
 * Needs Google Chrome (set CHROME_PATH to override). Fonts (Syne, Plus Jakarta Sans, JetBrains Mono)
 * are bundled in scripts/workflow-pdf/fonts, the logo is src/assets/images/Sillowmilllogo.png.
 * Also writes the cover preview used by the Folder 01 widget.
 *
 * Content rules (see AGENTS.md): Odi's voice, own-project grounding, no video timecodes, no creator
 * names, no internal logs, nothing untested presented as tested.
 */
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';

const ROOT = process.cwd();
const DIR = path.join(ROOT, 'scripts/workflow-pdf');
const OUT_PDF = path.join(ROOT, 'public/assets/workflows/Sillow_Mill_2D_Production_Workflow.pdf');
const OUT_COVER = path.join(ROOT, 'src/assets/images/workflow_dossier_cover.png');
const BUILD_HTML = path.join(DIR, '.build.html');
const LOGO_REL = '../../src/assets/images/Sillowmilllogo.png';
const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const VERSION = 'v3.1';
const UPDATED = 'December 2026';
const TOTAL_PAGES = 6;

const lockup = (cls = '') => `
  <div class="lockup ${cls}">
    <img src="${LOGO_REL}" alt="Sillow Mill" />
    <span class="lockup-divider"></span>
    <span class="lockup-word">SILLOW MILL</span>
  </div>`;

const pageHead = (kicker) => `
  <header class="page-head">
    ${lockup()}
    <span class="kicker">${kicker}</span>
  </header>`;

const pageFoot = (n) => `
  <footer class="page-foot">
    <span>Sillow Mill · 2D Production Workflow ${VERSION}</span>
    <span>${n} / ${TOTAL_PAGES}</span>
  </footer>`;

const card = (num, title, body, tone = 'cyan') => `
  <div class="card ${tone}">
    <div class="card-num">${num}</div>
    <div class="card-title">${title}</div>
    <p>${body}</p>
  </div>`;

const li = (items) => `<ul class="bullets">${items.map((t) => `<li>${t}</li>`).join('')}</ul>`;

const css = `
@font-face { font-family: 'Syne'; src: url('fonts/Syne-var.woff2') format('woff2'); font-weight: 400 800; }
@font-face { font-family: 'Plus Jakarta Sans'; src: url('fonts/PlusJakartaSans-var.woff2') format('woff2'); font-weight: 200 800; }
@font-face { font-family: 'JetBrains Mono'; src: url('fonts/JetBrainsMono-var.woff2') format('woff2'); font-weight: 100 800; }
@page { size: 210mm 297mm; margin: 0; }
* { box-sizing: border-box; margin: 0; padding: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
html, body { background: #04060d; }
body { font-family: 'Plus Jakarta Sans', sans-serif; color: #e8edf7; }
.page {
  width: 210mm; height: 297mm; position: relative; overflow: hidden; page-break-after: always; break-after: page;
  padding: 16mm 16mm 18mm; display: flex; flex-direction: column;
  background:
    radial-gradient(900px 520px at 100% 0%, rgba(34,211,238,0.14), transparent 60%),
    radial-gradient(800px 520px at 0% 100%, rgba(245,158,11,0.10), transparent 60%),
    linear-gradient(180deg, #080d1c 0%, #05080f 55%, #04060d 100%);
}
.page:last-child { page-break-after: auto; break-after: auto; }
.page::before { content: ''; position: absolute; left: 16mm; right: 16mm; top: 0; height: 2px;
  background: linear-gradient(90deg, transparent, #22d3ee, #fbbf24, transparent); }
.lockup { display: flex; align-items: center; gap: 12px; }
.lockup img { height: 30px; width: auto; filter: drop-shadow(0 0 5px rgba(255,255,255,0.55)); }
.lockup-divider { width: 1px; height: 18px; background: linear-gradient(180deg, rgba(255,255,255,0.1), rgba(255,255,255,0.55), rgba(255,255,255,0.1)); box-shadow: 0 0 6px rgba(255,255,255,0.3); }
.lockup-word { font-family: 'Syne', sans-serif; font-weight: 700; font-size: 18px; letter-spacing: 0.2em; text-transform: uppercase; color: #fff; white-space: nowrap; }
.lockup.big img { height: 54px; } .lockup.big .lockup-divider { height: 30px; } .lockup.big .lockup-word { font-size: 30px; } .lockup.big { gap: 20px; }
.page-head { display: flex; justify-content: space-between; align-items: center; padding-bottom: 10mm; border-bottom: 1px solid rgba(255,255,255,0.09); margin-bottom: 9mm; }
.page-head .lockup img { height: 24px; } .page-head .lockup-word { font-size: 14px; }
.kicker { font-family: 'JetBrains Mono', monospace; font-size: 8.5px; letter-spacing: 0.16em; text-transform: uppercase; color: #67e8f9; }
.page-foot { margin-top: auto; padding-top: 6mm; border-top: 1px solid rgba(255,255,255,0.08); display: flex; justify-content: space-between;
  font-family: 'JetBrains Mono', monospace; font-size: 8px; letter-spacing: 0.08em; color: rgba(255,255,255,0.42); }
h1 { font-family: 'Syne', sans-serif; font-weight: 800; letter-spacing: -0.01em; }
h2 { font-family: 'Syne', sans-serif; font-weight: 700; font-size: 25px; line-height: 1.12; color: #fff; margin: 3mm 0 3mm; }
.eyebrow { font-family: 'JetBrains Mono', monospace; font-size: 9px; font-weight: 700; letter-spacing: 0.18em; text-transform: uppercase; color: #fbbf24; }
.lead { font-size: 13.4px; line-height: 1.65; color: rgba(232,237,247,0.82); max-width: 160mm; margin-bottom: 7mm; }
.grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 5mm; }
.card { border-radius: 14px; padding: 6.5mm 6mm 6mm; background: linear-gradient(180deg, rgba(15,23,42,0.78), rgba(8,12,24,0.88)); border: 1px solid rgba(103,232,249,0.28); box-shadow: 0 8px 26px rgba(0,0,0,0.5); }
.card.amber { border-color: rgba(251,191,36,0.38); }
.card-num { font-family: 'JetBrains Mono', monospace; font-weight: 700; font-size: 9px; letter-spacing: 0.16em; color: #22d3ee; margin-bottom: 2mm; }
.card.amber .card-num { color: #fbbf24; }
.card-title { font-family: 'Syne', sans-serif; font-weight: 700; font-size: 14.5px; color: #fff; margin-bottom: 2mm; }
.card p { font-size: 11.5px; line-height: 1.6; color: rgba(232,237,247,0.78); }
.stage { display: flex; gap: 5mm; padding: 5.4mm 5.5mm; margin-bottom: 4.4mm; border-radius: 14px; background: linear-gradient(90deg, rgba(15,23,42,0.8), rgba(8,12,24,0.85)); border: 1px solid rgba(103,232,249,0.24); }
.stage-num { flex: 0 0 11mm; height: 11mm; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-family: 'Syne', sans-serif; font-weight: 800; font-size: 15px; color: #04121a; background: linear-gradient(135deg, #67e8f9, #fbbf24); }
.stage h3 { font-family: 'Syne', sans-serif; font-size: 13.5px; font-weight: 700; color: #fff; margin-bottom: 1.2mm; }
.stage p { font-size: 11.3px; line-height: 1.58; color: rgba(232,237,247,0.78); }
.sub { font-family: 'Syne', sans-serif; font-weight: 700; font-size: 15px; color: #fff; margin: 7mm 0 3mm; display: flex; align-items: center; gap: 8px; }
.sub::before { content: ''; width: 18px; height: 3px; border-radius: 2px; background: linear-gradient(90deg, #22d3ee, #fbbf24); }
.bullets { list-style: none; display: grid; gap: 2.7mm; }
.bullets li { position: relative; padding-left: 5mm; font-size: 11.6px; line-height: 1.6; color: rgba(232,237,247,0.86); }
.bullets li::before { content: ''; position: absolute; left: 0; top: 5px; width: 6px; height: 6px; border-radius: 50%; background: #22d3ee; box-shadow: 0 0 8px rgba(34,211,238,0.8); }
.note { margin-top: 6mm; padding: 4.5mm 5.5mm; border-radius: 12px; background: rgba(251,191,36,0.08); border: 1px solid rgba(251,191,36,0.34); font-size: 11.2px; line-height: 1.6; color: #fde9b0; }
.note b { color: #fbbf24; font-family: 'JetBrains Mono', monospace; font-size: 8.5px; letter-spacing: 0.14em; display: block; margin-bottom: 1mm; }
.chip { display: inline-block; font-family: 'JetBrains Mono', monospace; font-size: 8px; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; padding: 1.4mm 2.6mm; border-radius: 99px; border: 1px solid rgba(103,232,249,0.4); color: #67e8f9; background: rgba(34,211,238,0.08); margin-right: 2mm; }
.chip.amber { border-color: rgba(251,191,36,0.5); color: #fbbf24; background: rgba(251,191,36,0.08); }
table.spec { width: 100%; border-collapse: separate; border-spacing: 0; border-radius: 12px; overflow: hidden; border: 1px solid rgba(103,232,249,0.26); font-size: 10.8px; }
table.spec th { text-align: left; font-family: 'JetBrains Mono', monospace; font-size: 8px; letter-spacing: 0.14em; text-transform: uppercase; color: #67e8f9; background: rgba(34,211,238,0.09); padding: 2.6mm 3.4mm; }
table.spec td { padding: 2.8mm 3.4mm; border-top: 1px solid rgba(255,255,255,0.07); color: rgba(232,237,247,0.86); line-height: 1.5; vertical-align: top; background: rgba(8,12,24,0.7); }
table.spec td:first-child { color: #fff; font-weight: 700; white-space: nowrap; }
.checks { display: grid; grid-template-columns: 1fr 1fr; gap: 3mm 5mm; }
.check { display: flex; gap: 3mm; font-size: 10.9px; line-height: 1.5; color: rgba(232,237,247,0.84); }
.check i { flex: 0 0 5mm; height: 5mm; border-radius: 6px; border: 1.5px solid #22d3ee; color: #22d3ee; font-style: normal; font-size: 9px; font-weight: 800; display: flex; align-items: center; justify-content: center; margin-top: 0.4mm; }
/* Cover */
.cover { padding: 18mm 18mm 16mm; }
.cover .hero { margin-top: 30mm; }
.cover h1 { font-size: 52px; line-height: 1.02; color: #fff; margin: 5mm 0 5mm; }
.cover h1 span { background: linear-gradient(90deg, #67e8f9, #fbbf24); -webkit-background-clip: text; background-clip: text; color: transparent; }
.cover .sub-title { font-size: 14px; line-height: 1.6; color: rgba(232,237,247,0.8); max-width: 140mm; }
.cover .meta { margin-top: 8mm; }
.cover .toc { margin-top: auto; display: grid; grid-template-columns: repeat(5, 1fr); gap: 3mm; }
.cover .toc div { padding: 3.6mm; border-radius: 12px; background: rgba(15,23,42,0.7); border: 1px solid rgba(255,255,255,0.1); }
.cover .toc b { display: block; font-family: 'JetBrains Mono', monospace; font-size: 8px; letter-spacing: 0.14em; color: #fbbf24; margin-bottom: 1.2mm; }
.cover .toc span { font-family: 'Syne', sans-serif; font-weight: 700; font-size: 11.5px; color: #fff; line-height: 1.25; display: block; }
.cover .signed { margin-top: 7mm; font-size: 10.5px; color: rgba(255,255,255,0.55); font-family: 'JetBrains Mono', monospace; letter-spacing: 0.06em; }
`;

const pages = [];

// 1. Cover
pages.push(`
<section class="page cover">
  ${lockup('big')}
  <div class="hero">
    <div class="eyebrow">Studio dossier · Folder 01</div>
    <h1><span>2D</span> Production<br/>Workflow</h1>
    <p class="sub-title">How I build my 2D music visualizers for Sillow Mill and Äkinoya: silhouette first, hand-inked 2D line, a nocturnal palette and loops that follow the BPM.</p>
    <div class="meta"><span class="chip">${VERSION}</span><span class="chip amber">Updated ${UPDATED}</span><span class="chip">Living document</span></div>
  </div>
  <div class="toc">
    <div><b>01</b><span>The four 2D pillars</span></div>
    <div><b>02</b><span>Five-stage pipeline</span></div>
    <div><b>03</b><span>Characters &amp; camera</span></div>
    <div><b>04</b><span>Higgsfield, my way</span></div>
    <div><b>05</b><span>Export &amp; loop checklist</span></div>
  </div>
  <div class="signed">Written and kept up to date by Odi Selis · Sillow Mill</div>
</section>`);

// 2. Pillars
pages.push(`
<section class="page">
  ${pageHead('01 · The four 2D pillars')}
  <div class="eyebrow">Section 01</div>
  <h2>Every Äkinoya visual starts in 2D</h2>
  <p class="lead">Before anything moves I lock these four things. They are why a release looks like Sillow Mill on a phone screen and on a 4K projection.</p>
  <div class="grid2">
    ${card('PILLAR 01', 'Silhouette first', 'Test every character and planet composition in high-contrast monochrome. If the focal shape reads at 120 px wide, it will hold up once it moves.')}
    ${card('PILLAR 02', 'Crisp 2D line', 'Outer contours slightly heavier than the interior lines. Flat, cel-shaded and hand-inked: no glossy 3D and no photoreal drift.', 'amber')}
    ${card('PILLAR 03', 'Nocturnal palette', 'One deep base (midnight navy or obsidian violet), one luminous highlight (bioluminescent cyan or warm amber) and one quiet accent. Every clip gets graded back to the cover.', 'amber')}
    ${card('PILLAR 04', 'BPM loop', 'Clip lengths follow 4-bar or 8-bar phrases, so one master project can ship to YouTube, Spotify Canvas and Reels.')}
  </div>
  <div class="sub">How to read this dossier</div>
  ${li([
    'Everything here is written from my own Sillow Mill and Äkinoya work and my own 2D pillars.',
    'Where something is still an experiment I say so on the page. An experiment is not a rule until I have tried it on my own visuals.',
    'This is a living document: I update it as my workflow changes and as I answer your questions in the Pioneer Lounge.',
  ])}
  ${pageFoot(2)}
</section>`);

// 3. Pipeline
const stage = (n, t, p) => `<div class="stage"><div class="stage-num">${n}</div><div><h3>${t}</h3><p>${p}</p></div></div>`;
pages.push(`
<section class="page">
  ${pageHead('02 · Five-stage pipeline')}
  <div class="eyebrow">Section 02</div>
  <h2>My five-stage visualizer pipeline</h2>
  <p class="lead">The order I follow for every Sillow Mill visualizer. Each stage has one job, and I do not skip ahead.</p>
  ${stage('1', 'Emotional and BPM brief', 'Mark the chorus drops and the quiet breath bars, and note the tempo. Every shot length should divide into 4-bar or 8-bar phrases.')}
  ${stage('2', 'Master 2D reference plate', 'One clean hero frame at 4K in 16:9, plus a vertical composition in 9:16 with safe margins for lyrics and interface.')}
  ${stage('3', 'Motion pass', 'Bring subtle movement out of the plate: calm camera, living atmosphere, locked painterly shading. Short test first, final render after.')}
  ${stage('4', '2D re-grounding and layer comp', 'In my editor I put the 2D back: line overlays, gentle parallax dust and a grade matched to the cover art.')}
  ${stage('5', 'Beat-synced loop and export', 'Align cuts and crossfades to the snare or the atmospheric swell, so the picture breathes with the track. Then export per platform.')}
  <div class="note"><b>ODI'S STUDIO NOTE</b>When a question in the Pioneer Lounge (#visualizers-2d) turns out to be useful for everyone, I try it in the studio and fold it into this dossier.</div>
  ${pageFoot(3)}
</section>`);

// 4. Characters & camera
pages.push(`
<section class="page">
  ${pageHead('03 · Characters &amp; camera')}
  <div class="eyebrow">Section 03</div>
  <h2>Keep characters and camera consistent</h2>
  <p class="lead">A character has to look like the same person in every shot. I settle that before any video exists.</p>
  <div class="sub">Character sheets first</div>
  ${li([
    'One character sheet per character before any video: outfit only on the left, the view from behind in the middle, a face close-up on the right.',
    'Keep the face deliberately simple, so it can be repeated exactly in every shot.',
    'Lock fixed marks in the prompt, for example a patch that stays centred on the chest in every panel.',
    'Tell the model which reference is which character, and always upload references in the same order: character sheets first, location after.',
    'Leave mood-board style images out of the video step, so stray characters from them cannot slip in.',
  ])}
  <div class="sub">Camera rules</div>
  ${li([
    'Keep the camera restrained: a slow push-in, a locked tripod with a living environment, or a slow horizon drift.',
    'Do not combine orbit, pan, zoom and push in one prompt. A prompt guides the shot, it does not guarantee an exact move.',
    'Separate camera movement from subject movement. Either the camera moves around a calm subject, or the subject moves while the camera stays quiet.',
    'In a multi-scene piece, start each scene from a different angle so the cuts feel smooth.',
  ])}
  <div class="note"><b>NOT YET TESTED BY ME</b>A 12 frames-per-second option for a hand-drawn feel is an experiment I am trying on my own images. Until I report back it is not part of my workflow.</div>
  ${pageFoot(4)}
</section>`);

// 5. Higgsfield translation
pages.push(`
<section class="page">
  ${pageHead('04 · Higgsfield, my way')}
  <div class="eyebrow">Section 04</div>
  <h2>Higgsfield, translated to Sillow Mill 2D</h2>
  <p class="lead">Higgsfield is a tool, not a style. These are the habits that keep its output inside my 2D look.</p>
  <div class="sub">Plates before prompts</div>
  ${li([
    'Start from a sharp, uncompressed 2D PNG plate: 2560x1440 for 16:9, 1440x2560 for 9:16. Compressed JPEGs show banding in dark skies.',
    'Keep the important faces and the horizon in the central part of the frame, so a slow push never clips them.',
    'Build clear depth: a dark foreground frame, a crisp mid-ground subject and a soft, lit horizon or planet.',
  ])}
  <div class="sub">Test small, change one thing, then render the final</div>
  ${li([
    'First test short and small: 10 seconds at 720p. Check the credit cost before every generate.',
    'If a move is wrong, change one thing only, for example a very slow push-in across the full length.',
    'Then render the final at 1080p if available and review it again: a final render can differ from the test.',
    'In the prompt describe what changes and how the camera moves, not what is already visible. Keep the light direction explicit.',
    'If outlines start to shimmer, lower the motion strength and cut to the cleanest few seconds. That is my own rule of thumb.',
  ])}
  <div class="sub">Reusable elements</div>
  ${li([
    'Save a character, a location and a prop as reusable elements, then pull them into a prompt so the model knows who is where.',
    'Grade every result back to the cover palette before it goes anywhere near a release.',
    'Only use images, faces and music you have the right to use.',
  ])}
  ${pageFoot(5)}
</section>`);

// 6. Export & loop checklist
pages.push(`
<section class="page">
  ${pageHead('05 · Export &amp; loop checklist')}
  <div class="eyebrow">Section 05</div>
  <h2>Export, loop and release checklist</h2>
  <table class="spec">
    <tr><th>Destination</th><th>Settings</th></tr>
    <tr><td>YouTube 4K</td><td>3840x2160 (16:9), 24 fps, H.264 MP4 or ProRes 422 master, 45-60 Mbps VBR, AAC 320 kbps 48 kHz</td></tr>
    <tr><td>Spotify Canvas</td><td>1080x1920 (9:16), 24 fps, MP4, 3 to 8 seconds as an exact loop, no audio, no text or logos</td></tr>
    <tr><td>Reels / TikTok</td><td>1080x1920 (9:16), 24 or 30 fps, 18-24 Mbps, focal art inside 1080x1320, faststart MP4</td></tr>
    <tr><td>Pioneer Lounge</td><td>Under 4 MB: a PNG frame, or a 720p MP4 of 4 to 8 seconds</td></tr>
  </table>
  <div class="sub">Seamless BPM loop &amp; frame math</div>
  ${li([
    'Convert bars to seconds with (beats x 60) / BPM, then multiply by fps. At 100 BPM one bar is 2.4 s (exact 72 frames at 30 fps); at 120 BPM four bars are 8.0 s (192 frames at 24 fps).',
    'Trim the final duplicate boundary frame so frame one never plays twice at wraparound, then split in half, swap the halves and add a 6-8 frame (short loop) or 12-18 frame (4-bar) crossfade across the middle seam.',
    'Lay a continuous layer of 2D dust or grain over the seam, so the eye never finds the dissolve.',
  ])}
  <div class="sub">Dark gradients without banding</div>
  ${li([
    'Composite in 16-bit and deliver in 8-bit at the very end.',
    'Add 2-3% monochrome film grain over the final grade. It dithers dark night skies, so platforms keep the gradient smooth.',
    'Do not crush to pure black: lifting the deepest shadows to #040812 keeps depth on OLED screens.',
  ])}
  <div class="sub">Five-minute sign-off</div>
  <div class="checks">
    <div class="check"><i>1</i><span>Watch the loop three times with sound: no stutter at the seam.</span></div>
    <div class="check"><i>2</i><span>Hold the cover next to frame one: same palette, same universe.</span></div>
    <div class="check"><i>3</i><span>Vocal and first transient line up at 00:00, loudness around -14 LUFS for teasers.</span></div>
    <div class="check"><i>4</i><span>Safe zones: handles and captions never cover the title or a face.</span></div>
    <div class="check"><i>5</i><span>Pick one clean thumbnail frame that reads at feed size.</span></div>
    <div class="check"><i>6</i><span>Play the file on your phone at half brightness before you publish.</span></div>
  </div>
  <div class="note"><b>QUESTIONS?</b>Ask me in the Pioneer Lounge (#visualizers-2d), or upload a frame or a short clip for personal feedback. I read and reply myself.</div>
  ${pageFoot(6)}
</section>`);

const guardScript = `<script>window.addEventListener('load',()=>{const bad=[...document.querySelectorAll('.page')].map((p,i)=>p.scrollHeight>p.clientHeight+1?i+1:0).filter(Boolean);document.body.setAttribute('data-overflow',bad.join(','));});</script>`;
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Sillow Mill 2D Production Workflow ${VERSION}</title><style>${css}</style></head><body>${pages.join('\n')}${guardScript}</body></html>`;

fs.writeFileSync(BUILD_HTML, html);
fs.mkdirSync(path.dirname(OUT_PDF), { recursive: true });
const common = ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', '--virtual-time-budget=8000'];
const url = 'file://' + BUILD_HTML;
execFileSync(CHROME, [...common, '--no-pdf-header-footer', `--print-to-pdf=${OUT_PDF}`, url], { stdio: 'ignore' });
execFileSync(CHROME, [...common, '--force-device-scale-factor=1', '--window-size=794,1123', `--screenshot=${OUT_COVER}`, url], { stdio: 'ignore' });

// Guards: no page may overflow, and the dossier must stay free of timecodes, creator names and bot wording.
const dom = execFileSync(CHROME, [...common, '--dump-dom', url], { encoding: 'utf8', maxBuffer: 50 * 1024 * 1024 });
const overflow = (dom.match(/data-overflow="([^"]*)"/) || [])[1];
if (overflow) { console.error('Page(s) overflow: ' + overflow); process.exit(1); }
const visibleText = pages.join(' ').replace(/<[^>]+>/g, ' ');
const allowedRatios = new Set(['16:9', '9:16', '00:00']);
const stray = [...visibleText.matchAll(/\b\d{1,2}:\d{2}\b/g)].map((m) => m[0]).filter((t) => !allowedRatios.has(t));
if (stray.length) { console.error('Possible video timecode in dossier: ' + stray.join(', ')); process.exit(1); }
for (const rx of [/anthony|mediaz|conor|thanh|metics|youtube\.com|youtu\.be/i, /\bai[- ]agents?\b|\bbots?\b|chatbot|automated/i]) {
  const m = visibleText.match(rx);
  if (m) { console.error('Banned content in dossier: ' + m[0]); process.exit(1); }
}

const size = fs.statSync(OUT_PDF).size;
const pageCount = (fs.readFileSync(OUT_PDF).toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
console.log(`Wrote ${path.relative(ROOT, OUT_PDF)} (${size} bytes, ${pageCount} pages) and ${path.relative(ROOT, OUT_COVER)}`);
if (pageCount !== TOTAL_PAGES) {
  console.error(`WARNING: expected ${TOTAL_PAGES} pages but found ${pageCount} (a page overflowed).`);
  process.exit(1);
}
