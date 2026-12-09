---
name: odi-self-check-loop
description: >-
  Mandatory pre-delivery self-check and critic-revision loop for Sillow Mill /
  Äkinoya. Use BEFORE finalizing any Folder 01 2D Production Workflow update,
  Workflow PDF refresh, or Pioneer Lounge production/visualizer Q&A answer or
  studio update to verify 2D workflow accuracy, source/timecode receipts,
  protected vault boundaries, and Odi's authentic voice.
---

# Odi Pre-Delivery Self-Check Loop (Critic -> Repair -> Verify)

Never deliver a Folder 01 workflow change, refreshed Workflow PDF, or Pioneer Lounge production/visualizer Q&A answer on the first draft. Always run this 5-Gate Self-Check Loop first, repair every weak spot found, and re-verify until every gate passes cleanly.

## When to Run This Loop
- Updating `knowledge/2d-workflow/PLAYBOOK.md` or `lessons.json`
- Regenerating or versioning any PDF in `public/assets/workflows/`
- Editing Folder 01 in `src/components/DriveFolderVault.tsx`
- Drafting or publishing a Pioneer Lounge studio update or 2D visualizer / production Q&A answer

## The 5 Mandatory Self-Check Gates

### Gate 1 — Scope & Protected Vault Boundary
- Confirm ONLY Folder 01 (`01_Production_Workflow`), `public/assets/workflows/*.pdf`, `knowledge/2d-workflow/`, `.agents/`, or Pioneer Lounge files are modified.
- Confirm **Folders 02–05** (Logic Pro Template, A Cappella Stems, Unreleased Music, Digital Comic Book) and unrelated assets are **100% untouched**.

### Gate 2 — Authentic Voice of Odi (Zero Bot / AI-Agent Wording)
- Read every user-facing sentence as if Odi Selis wrote it personally from his studio desk.
- Verify **0 occurrences** of `"AI-agent"`, `"AI agents"`, `"bot"`, `"chatbot"`, `"autonomous agent"`, `"prompted by an AI"`, or mechanical/corporate phrasing in UI components, seed JSON, Lounge answers, and PDF streams.

### Gate 3 — 2D Workflow Technical Consistency
- Cross-check all recommendations against Odi's active 2D pipeline in `knowledge/2d-workflow/PLAYBOOK.md` and the current the Folder 01 dossier PDF:
  - 2D silhouette & lineweight preservation (no glossy 3D/photoreal drift)
  - Consistent resolution/aspect ratio specs (`16:9` 4K `3840x2160` YouTube; `9:16` `1080x1920` Spotify Canvas & Reels; direct Lounge uploads `<= 4 MB`)
  - BPM-aligned seamless loop math & 2–3% anti-banding film grain on nocturnal gradients
- Flag and remove any contradiction between Lounge advice, Playbook lessons, and PDF text.

### Gate 4 — Source & Timecode Receipts Verification
- Check that no claim, tool toggle, or parameter setting is invented or unverified.
- Every lesson marked `"actief in workflow"` in `knowledge/2d-workflow/lessons.json` MUST have:
  - `"receiptVerified": true`
  - Valid canonical `"sourceUrl"` (`https://...`)
  - Concrete `"timestampOrSection"` (never empty, never `"pending"`)
- Any newly scouted tutorial without minute-level (`mm:ss`) verification MUST stay `"concept / gecheckt"` until checked.

### Gate 5 — Repair First, Then Automated Verification
1. Fix every weakness discovered in Gates 1–4 directly in the draft / files.
2. Run the automated workspace verifier:
   ```bash
   npm run verify:engine
   ```
3. If TypeScript, React, server, or PDF assets changed, run:
   ```bash
   npx tsc --noEmit && npm run build
   ```
4. Log a concise audit entry in [SELF_CHECK_LOG.md](../../../knowledge/2d-workflow/SELF_CHECK_LOG.md) summarizing what was checked, what weak spots were repaired (if any), and the verification result.
5. Verify zero test artifacts (`e2eqa`, `e2ebrowser`, temporary uploads) remain in `data/` or live production.
