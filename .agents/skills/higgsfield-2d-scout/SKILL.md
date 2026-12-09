---
name: higgsfield-2d-scout
description: >-
  Structured YouTube-learning and last30days-inspired scout routine for Higgsfield,
  2D-AI production workflows, and 2D music visualizers. Use when researching new
  Higgsfield motion/camera updates, scanning recent creator tutorials, extracting
  source/timestamp receipts, or updating knowledge/2d-workflow/PLAYBOOK.md and
  Folder 01 workflow dossier PDF in Odi's 2D Sillow Mill style.
---

# Higgsfield & 2D-AI Production Scout (`last30days` + YouTube Learning)

This skill implements a repeatable, receipt-backed scouting and translation routine so Odi's **2D Production Workflow (Folder 01)** and **Pioneer Lounge Q&A** stay ahead of current **Higgsfield** and **2D-AI visualizer** techniques without ever introducing unverified guesses or 3D/photoreal style drift.

## Scope Guardrails
- Only feed verified insights into `knowledge/2d-workflow/`, **Folder 01 (`01_Production_Workflow`)**, `public/assets/workflows/*.pdf`, and **Pioneer Lounge** Q&A/updates.
- **Never touch** Folders 02–05 (Logic Pro, A Cappella Stems, Unreleased Music, Digital Comic Book).
- Translate every technique into **Odi's authentic voice** (zero "AI-agent" or "bot" language).

## Step 1: Run Targeted `last30days` Scout Queries
Use `search_web` (and YouTube oEmbed / official Higgsfield docs) across three focused lenses targeting the last 30 days / current creators:

1. **Higgsfield Official Features & Camera/Motion Controls:**
   - `"Higgsfield AI" ("camera controls" OR "Cinema Studio" OR "Elements" OR "First Last Frame") workflow tutorial`
   - `site:higgsfield.ai/blog 2D OR anime OR "image to video" OR "motion"`
2. **2D / Anime Style Locking & Consistent Characters:**
   - `YouTube "Higgsfield" ("2D" OR "anime") consistent characters workflow tutorial`
   - `("2D AI animation" OR "2D music visualizer") Higgsfield OR Seedance OR Kling cel-shaded workflow`
3. **Music Visualizer Looping & Post-Production Polish:**
   - `"2D music visualizer" seamless loop BPM ("After Effects" OR "DaVinci" OR "CapCut") AI video`

## Step 2: Verify Real Canonical Sources & Timecode Receipts
Never store temporary redirect URLs or invented timestamps.

1. Resolve any redirect URL to its canonical URL (`https://www.youtube.com/watch?v=...` or `https://higgsfield.ai/...`).
2. For YouTube videos, confirm exact `title` and `author_name` via the public YouTube oEmbed endpoint:
   ```bash
   curl -s "https://www.youtube.com/oembed?url=<CANONICAL_YOUTUBE_URL>&format=json"
   ```
3. **Timecode / Visual Receipt Rule:**
   - Record exact `mm:ss` ranges (e.g., `03:15–05:40`) **ONLY** when directly observed from video chapters, verified transcript timestamps, or inspected video frames.
   - If you have verified the source URL, creator, and workflow overview via search/oEmbed but have **not** yet inspected minute-level frames/chapters, record `"timestampOrSection": "Video overview verified (mm:ss frame/chapter check pending)"` and set `"status": "concept / gecheckt"` (NEVER `"actief in workflow"`).
   - For official documentation pages (`higgsfield.ai/blog/...`, `higgsfield.ai/camera-controls`), record the exact verified page section name as the receipt.

## Step 3: Translate Into Odi's Sillow Mill 2D Visual Style
Filter every raw technique through Odi's 4 non-negotiable 2D pillars before accepting it:
1. **Silhouette First:** Does the focal character/planet silhouette stay readable at small phone thumbnail sizes?
2. **Crisp 2D Line Economy (Zero 3D Drift):** Reject glossy 3D/photorealistic presets; convert camera verbs into restrained push-ins, locked-tripod living environments, or slow horizon drifts that preserve cel-shaded/hand-inked contours.
3. **Nocturnal Twilight Palette Lock:** Always specify re-grading motion clips back to the static cover palette (midnight navy/obsidian base + bioluminescent cyan or warm amber rim light) + 2–3% subtle film grain to stop dark-sky banding.
4. **Musical BPM Loopability:** Map clip lengths to 4-bar / 8-bar BPM phrasing with split-and-swap crossfades so artists can ship Spotify Canvas (9:16), Reels (9:16), and YouTube 4K (16:9) from one master project.

## Step 4: Record in the Structured Workspace Playbook
Update BOTH files in lockstep:
1. [lessons.json](../../../knowledge/2d-workflow/lessons.json) — machine-validated JSON ledger.
2. [PLAYBOOK.md](../../../knowledge/2d-workflow/PLAYBOOK.md) — human-readable Dutch/studio playbook table & lesson cards.

Every lesson entry MUST contain:
- `id`: unique slug (`L-001`, `L-002`, ...)
- `sourceTitle`, `creator`, `sourceType` (`official_doc` | `youtube_tutorial` | `studio_test`), `sourceUrl`
- `checkedDate` (`YYYY-MM-DD`)
- `timestampOrSection` (exact `mm:ss` range or verified doc section)
- `receiptVerified` (`true` only when source + timestamp/section was directly verified; `false` otherwise)
- `concreteStepsAndSettings` (array of actionable steps / parameter settings)
- `relevanceForOdi2DStyle` (explicit translation to Sillow Mill 2D visualizers)
- `targetPdf` (which Folder 01 PDF it informs, e.g. `Sillow_Mill_2D_Production_Workflow.pdf` (section))
- `status`: `"concept / gecheckt"` or `"actief in workflow"`

## Step 5: Promote to PDFs & Run Mandatory Self-Check Loop
- Only lessons with `"status": "actief in workflow"` and `"receiptVerified": true` may be promoted into `scripts/generate-workflow-pdfs.mjs` -> `public/assets/workflows/*.pdf`.
- Before finishing any scout or workflow refresh, execute `.agents/skills/odi-self-check-loop/SKILL.md` and run `npm run verify:engine`.
