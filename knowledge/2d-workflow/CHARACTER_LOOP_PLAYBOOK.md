# Sillow Mill / Äkinoya — 2D Character Locking & Loop Timing Playbook

> **Owner:** Odi Selis (Sillow Mill) · **Updated:** 2026-12-22  
> **Scope:** Deep technical reference for **Folder 01 (`Sillow_Mill_2D_Production_Workflow.pdf`)** and **Pioneer Lounge (`#visualizers-2d`)** Q&A.  
> **Grounding Rule:** Every external tutorial technique is tagged with its receipt ID (`[L-001]`–`[L-014]`). Anything marked `concept / gecheckt` (and the `12 fps` option in `[L-005]`) stays clearly labelled **"not yet tested by Odi"** until validated on a live Sillow Mill / Äkinoya release.

---

## 1. Seamless Loop & 2.4s / BPM Frame Math

Every Äkinoya loop must lock cleanly to musical phrasing **and** land on integer frames without a duplicate-frame hitch on wraparound.

### Core Formulas
- **Loop Duration (seconds):** `Duration = (Total Beats × 60) / BPM` (4 beats = 1 bar in 4/4 time)
- **Exact Frame Count:** `Total Frames = Duration × FPS`
- **Zero-Stutter Rule (No Duplicate Boundary Frame):** If `Frame 0` and `Frame N` are visually identical, the loop holds that pose for **2 frames** at the wraparound point and visibly stutters. Always trim the export out-point by **1 frame** (`Out = Total Frames - 1`, zero-indexed) so `Frame (N-1)` flows straight into `Frame 0`.

### The 2.4-Second Seamless Loop Breakdown
Why **2.4s** shows up so often in short-form 2D loops & micro-beats:
- At **100 BPM**, 1 bar (4 beats) = `4 × 60 / 100` = **exact `2.400 s`**.
- **Frame-Rate Trap to Watch:**
  - At **`30 fps`:** `2.400 × 30` = **`72.00` exact integer frames** (zero timing drift!).
  - At **`25 fps`:** `2.400 × 25` = **`60.00` exact integer frames** (zero timing drift!).
  - At **`24 fps`:** `2.400 × 24` = **`57.60` frames** (non-integer!). Rounding to `58 frames` gives `2.4167 s` (`+16.7 ms` drift per loop → noticeable after ~8–10 bars).
  - **Clean 24 fps Fix:** Either export short `2.4s` modular loops at **`30 fps` (`72 frames`)**, use **2 bars at 100 BPM (`4.80 s` = `144f @ 30 fps`)**, or anchor 24 fps masters on 24 fps-divisible tempos/bar multiples (e.g., `120 BPM` = `48f/bar`, `96 BPM` = `60f/bar`, `80 BPM` = `72f/bar`) or lock the edit to a **Spotify Canvas-safe 2-bar window** (`3–8 s`).

### Sillow Mill / Äkinoya BPM-to-Frame Reference Table

| Track / Tempo | 1 Bar (4 Beats) | 2 Bars (Spotify Canvas `3–8 s`) | 4 Bars (YouTube / Master) | 24 fps Frames (2-Bar / 4-Bar) | 30 fps Frames (2-Bar / 4-Bar) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **87 BPM** *(One More Time)* | `2.759 s` | **`5.517 s`** (Canvas OK) | `11.034 s` | `132 f` / `265 f` | `166 f` / `331 f` |
| **88 BPM** *(Thought That I)* | `2.727 s` | **`5.455 s`** (Canvas OK) | `10.909 s` | `131 f` / `262 f` | `164 f` / `327 f` |
| **92 BPM** *(Mila K. Lounge Q&A)* | `2.609 s` | **`5.217 s`** (Canvas OK) | `10.435 s` | `125 f` / `250 f` | `157 f` / `313 f` |
| **94 BPM** *(Nora D. Bounce)* | `2.553 s` | **`5.106 s`** (Canvas OK) | `10.213 s` | `123 f` / `245 f` | `153 f` / `306 f` |
| **100 BPM** *(2.4s Benchmark)* | **`2.400 s`** | **`4.800 s`** (Canvas OK) | `9.600 s` | `58 f*` / `115 f` / `230 f` | **`72 f` / `144 f` / `288 f`** |
| **120 BPM** *(Studio Baseline)* | `2.000 s` | **`4.000 s`** (Canvas OK) | **`8.000 s`** (Canvas Max) | **`96 f` / `192 f`** (exact) | **`120 f` / `240 f`** (exact) |
| **124 BPM** | `1.935 s` | **`3.871 s`** (Canvas OK) | **`7.742 s`** (Canvas OK) | `93 f` / `186 f` | `116 f` / `232 f` |

*\*At 100 BPM 1-bar (`2.4s`), prefer `30 fps` (`72 exact frames`) over `24 fps` (`57.6f`) to avoid cumulative drift.*

### Split-and-Swap Seam Technique & AI Glitch Trim
1. **Trim Generator End-Frame Artifacts First (`[L-011]` · `concept / gecheckt`):** Some AI video models append extra static or warped frames at the end of a clip (e.g., 8-frame tail glitch). Inspect the final 10 frames frame-by-frame and trim the clip duration cleanly (in DaVinci Resolve: `Ctrl + D` duration adjust, `[L-011]` `00:15`) *before* building the loop.
2. **Midpoint Split-and-Swap (`[L-003]` · `actief in workflow`):**
   - Lock the character silhouette in the same resting pose on frame 1 and the last frame; let only atmosphere (mist, glowing spores, rim shimmer, coat/hair sway) breathe.
   - Cut the clip in half, swap the two halves so the original clean start/end meet in the middle, and place a cross-dissolve across that **center seam**:
     - Short loops (`2.4–5.5 s`): **`6–8 frames`** cross-dissolve.
     - 4-bar loops (`7.5–8.0 s`): **`12–18 frames`** cross-dissolve.
3. **Mask the Dissolve + 3-Repeat QA Test:**
   - Lay a continuous 2D particle/dust pass and `2–3%` monochrome film grain *above* the crossfade so the eye never tracks the blend (`[L-003]`).
   - Paste the finalized loop **3 times back-to-back** on the timeline and watch with audio on: zero luma flicker, zero seam hitch, and `1–2 frame` micro-fade on any embedded audio tail.

---

## 2. Multi-Angle 2D Character Locking (Higgsfield & Seedance)

Directly addresses Tariq B.'s Q&A (`showcase-tariq-2d-consistency-01` & `#visualizers-2d`) on preventing lineweight thinning and 3D-shading drift across connected scenes:

1. **Turnaround Sheet Before Any Motion (`[L-004]`, `[L-005]` · `actief in workflow`):**
   - Never rely on random seed numbers to hold identity across cuts.
   - Build one 3-panel 2D turnaround sheet per character first: **outfit left · back view center · clean face close-up right**, with deliberately simple facial geometry and explicit fixed marks (e.g., centered chest emblem, jacket collar silhouette) locked across all panels (`[L-005]` `03:13–04:09`).
   - Keep lineweight and flat cel-shaded twilight lighting identical across all panels.
2. **Reference Order & Element Anchoring (`[L-004]`, `[L-005]`, `[L-007]` · `actief in workflow`):**
   - Upload references in strict fixed order: **character sheets first, location plate next** — and name them explicitly in the prompt (`"reference picture one is ..., two is ..."`).
   - **Leave mood-board / random style collage images OUT** of the video reference slots so stray background characters or 3D shading don't bleed in (`[L-005]` `06:20–06:28`).
   - In Higgsfield Cinema Studio (`Video > Cinema Studio > Projects > New Project`), store recurring Characters, Locations, and Props via **Create Element** and call them with `@element` tags (`[L-007]` `11:42–17:59`).
3. **Structured 6-Part Shot Formula & Multi-Angle Extend (`[L-012]`, `[L-013]` · `concept / gecheckt` — not yet tested by Odi):**
   - Keep prompts crisp instead of bloated mega-prompts:
     `[Subject @Reference + Subtle Action] + [Single Restrained Camera Move] + [Nocturnal Lighting / Flat 2D Environment] + [Ending Hold / Clean Line Note]` (`[L-012]` `2:24`).
   - For multi-angle cuts (front → 3/4 → profile), feed a verified clean frame from Shot 1 alongside the original turnaround sheet using **Extend / Edit** workflows (`[L-013]`, `concept / gecheckt`) rather than starting cold from text alone.
4. **Camera & Iteration Discipline (`[L-001]`, `[L-002]`, `[L-006]` · `actief in workflow`):**
   - Start from an uncompressed PNG plate (`2560×1440` for `16:9` or `1440×2560` for `9:16`).
   - Separate camera movement from subject movement; never stack orbit + pan + zoom + push in one prompt.
   - Test small first (`720p` or `480p` preview, check credit cost), change **one variable at a time**, then render `1080p` final and inspect locally.
   - **Open Studio Test (`[L-005]` `06:03`):** The `12 fps` hand-drawn prompt option is **still marked "not yet tested by Odi"** — keep that label whenever referencing it until Odi reports back from his own clip tests.

---

## 3. Nocturnal Lighting, Compositing & Zero-Stutter Export Checklist

1. **16-Bit Compositing Stack (`[L-003]` active + `[L-014]` `concept / gecheckt`):**
   - **Layer 1 — Base Grade Lock:** Match every generated clip back to the static cover art's twilight palette (deep midnight navy / obsidian `#040812` base + bioluminescent cyan or warm amber rim light).
   - **Layer 2 — Subtle Rim Bloom / Glow:** Isolate bright cyan/amber rim highlights via luma key/curves, apply wide soft blur, composite in **Screen** or **Add** at subtle opacity so 2D contours stay sharp.
   - **Layer 3 — Optional Plugin-Free Halation (`[L-014]` · `concept / gecheckt`, not yet tested by Odi):** In DaVinci Resolve Color/Fusion, qualify high-contrast bright rim edges, tint gently toward warm red-amber/cyan fringe, blur softly, and blend via **Soft Light / Overlay** at `5–15%` to soften harsh digital edges without losing 2D line clarity.
   - **Layer 4 — Anti-Banding Black Floor & Grain (`[L-003]` active):** Never crush shadows to pure `#000000` (lift black floor to `#040812` for OLED depth) and apply **`2–3%` monochrome film grain** across the full timeline before 8-bit delivery to dither dark-sky gradients cleanly.
2. **Delivery & Mobile Zero-Stutter Standards:**
   - **YouTube 4K (`16:9`):** `3840×2160`, `24 fps`, H.264 `45–60 Mbps` VBR (or ProRes 422 / QuickTime DNxHR intermediate for 4K upscaling, `[L-011]` `02:50`), AAC `320 kbps` `48 kHz`.
   - **Spotify Canvas (`9:16`):** `1080×1920`, `24` or `30 fps`, `3–8 s` exact seamless loop, **mute / no audio**, no text/logos.
   - **Reels / TikTok / Environment Shorts (`9:16`):** `1080×1920` (or `720×1280` web faststart stream), `18–24 Mbps` social master, focal art inside `1080×1320` safe zone.
   - **Web / Mobile Instant Playback (`faststart`):** Always encode delivery MP4s with `H.264` (`yuv420p`) + **`-movflags +faststart`** so the `moov` atom sits at the front of the file for zero-stutter streaming and instant saves to iOS/Android Photos.
   - **Pioneer Lounge Direct Upload:** `<= 4 MB` (`PNG` hero frame or `720p` `4–8 s` MP4).
