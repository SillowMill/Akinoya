# Sillow Mill / Äkinoya — Employee Engine Workspace Rules

These rules are always active inside this workspace (`sillowmill.com` / Äkinoya).

## 1. Strict Vault & Scope Boundary
- **Allowed to manage & optimize:**
  1. **Folder 01 (`01_Production_Workflow`)** in `src/components/DriveFolderVault.tsx` and its single downloadable 2D Production Workflow dossier (`public/assets/workflows/Sillow_Mill_2D_Production_Workflow.pdf`) (generated via `scripts/generate-workflow-pdfs.mjs`).
  2. **Pioneer Lounge** (`/community/pioneer-lounge`: `src/components/PioneerLounge.tsx`, `src/data/pioneerVault.ts`, `src/server/pioneerLoungeService.ts`, and lounge routes in `src/server/apiRouter.ts`) — studio updates, drop-info, member uploads, personal feedback, and 2D visualizer / production Q&A.
  3. **Internal Knowledge & Quality Layer** (`knowledge/2d-workflow/`, `.agents/skills/`, `scripts/employee-engine-check.mjs`).
- **NEVER touch (100% protected unless Odi explicitly requests changes to them):**
  - **Folder 02 (`02_Logic_Template_Vocal_Chain`)** — Logic Pro template & vocal chains.
  - **Folder 03 (`03_A_Cappella_Stems`)** — Monthly A Cappella stems & unlock schedule.
  - **Folder 04 (`04_Unreleased_Music`)** — Unreleased Music library, blurred titles & play lock behavior.
  - **Folder 05 (`05_Digital_Comic_Book`)** — Bingäa comic PDF & cover assets.
  - All other Drive Asset Vault folders, audio files (`public/audio/`), and comic PDFs (`public/assets/Bingaa.pdf`).

## 2. Voice & Identity of Odi (Zero Bot / AI-Agent Language)
- Everything visible to visitors or Pioneer Members (UI copy, Pioneer Lounge studio updates, Q&A answers, feedback replies, Workflow PDFs, Membership Pass copy) MUST sound authentically written by **Odi Selis (Sillow Mill)**.
- **NEVER** use terms like `"AI-agent"`, `"AI agents"`, `"bot"`, `"chatbot"`, `"automated assistant"`, or `"LLM agent"` anywhere in user-facing copy, seed data, or downloadable PDFs.

## 3. Source & Timecode Receipts Discipline
- Never guess settings, UI button names, or video timestamps when updating the 2D Production Workflow or answering member production questions.
- Every scouted technique from **Higgsfield**, **YouTube tutorials**, or **2D-AI production workflows** must be logged in `knowledge/2d-workflow/lessons.json` and `knowledge/2d-workflow/PLAYBOOK.md` with:
  - Verified source title, creator, and canonical URL (`https://...`).
  - Exact timestamp (`mm:ss` / chapter) or official doc section — **never fabricate a timecode**; if a video has not yet had frame/transcript timecode inspection, mark it honestly as `concept / gecheckt`.
  - Concrete steps & settings translated into **Odi's 2D Sillow Mill style** (silhouette-first, crisp hand-inked contours, twilight color palette, zero 3D/photoreal drift, 4-bar BPM loopability).
  - Status: `concept / gecheckt` (scouted & reviewed, not yet promoted) or `actief in workflow` (verified receipt + live in Folder 01 PDFs / Lounge guidance).

## 3b. Own-Project Grounding (added 2026-12-09, by Odi)
- Everything in the playbook, the 2D workflow PDFs and the Pioneer Lounge must be 100% based on Odi's own Sillow Mill / Äkinoya projects, his 2D pillars (silhouette, 2D line, nocturnal palette, BPM loop) and his voice.
- Never publish generic templates or untested assumptions. External tutorial steps stay `concept / gecheckt` until Odi has tested them on his own visuals; anything untested must be labelled as such in PDFs and Lounge answers.
- Open item: the 12 fps option (L-005, Conor 06:03) is being tested by Odi himself; keep the label "not yet tested by Odi" until he reports back.

## 4. Mandatory Self-Check Loop Before Delivery
Before finalizing ANY workflow edit, Workflow PDF refresh, or Pioneer Lounge production/visualizer Q&A answer:
1. Activate and follow `.agents/skills/odi-self-check-loop/SKILL.md`.
2. Run `npm run verify:engine` (`node scripts/employee-engine-check.mjs`) and fix every flagged issue before delivery.
3. If code or assets changed, run `npx tsc --noEmit && npm run build`.
4. Never leave E2E test posts, test accounts, or test uploads in `data/pioneer_lounge_store.json`, `data/auth_users.json`, or live production.

## 5. Installed Workspace Skills
- **Higgsfield & 2D-AI Scout (`last30days` + YouTube Learning):** `.agents/skills/higgsfield-2d-scout/SKILL.md`
- **Odi Pre-Delivery Self-Check Loop:** `.agents/skills/odi-self-check-loop/SKILL.md`
- **2D Workflow Playbook & Receipts Ledger:** `knowledge/2d-workflow/PLAYBOOK.md`

## 6. Dossier PDF Rules (added 2026-12-09)
- Folder 01 holds exactly ONE PDF. No video timecodes, creator names, internal logs or bot wording inside it (the generator blocks these).
- Header lockup is always `Sillowmilllogo.png` + vertical divider + `SILLOW MILL` (Syne, tracking 0.2em), as in the website header.
