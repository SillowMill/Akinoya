# Sillow Mill / Äkinoya — Community FAQ & Studio Reply Snippets

> **Owner:** Odi Selis (Sillow Mill) · **Updated:** 2026-12-22  
> **Usage Rule:** Concise, authentic first-person starting points in **Odi Selis's voice** for **Pioneer Lounge Q&A**, onboarding, and client studio inquiries.  
> **Strict Guardrails:**
> - **Authentic first-person voice of Odi Selis** (zero synthetic, robotic, or generic corporate phrasing).
> - **Zero VR terminology** — Sillow Mill / Äkinoya is a **shared 2D sci-fi music & comic universe** where fans create planets that can be featured in upcoming visualizers.
> - **Own-project honesty:** If mentioning any external tutorial step not yet tested by Odi (including `12 fps`, Seedance 2.6 Extend, or Resolve halation nodes), explicitly label it *"not yet tested by me yet"* and validate drafts with `node scripts/lounge-reply-draft.mjs check <file>`.

---

## FAQ 01 — Keeping 2D Character Proportions & Line Weight Consistent Across Scenes
*(Topics: `#visualizers-2d`, Character Locking, Higgsfield)*

> Start every character with one locked 2D turnaround sheet before generating any video — outfit on the left, back view in the middle, simple face close-up on the right, with identical ink weight and flat twilight cel values across all three panels (`[L-004]`, `[L-005]`). Upload your references in the same order every time (character sheets first, location next) and leave mood-board style collages out so stray faces or 3D shading don't sneak in. In Higgsfield, lock clean start/end keyframes or save recurring characters and locations as Elements (`[L-001]`, `[L-007]`), stick to one restrained camera move per shot (slow push-in or locked tripod with living atmosphere — never stack orbit + pan + zoom), and finish with one unified twilight grade plus 2–3% monochrome film grain. Full steps live in the Folder 01 2D Production Workflow Dossier too.

---

## FAQ 02 — Seamless 2.4s / BPM Visualizer Loops & Spotify Canvas Timing
*(Topics: `#visualizers-2d`, Loop Timing, Spotify Canvas, Reels)*

> Lock your loop length straight to the BPM first: `(beats × 60) / BPM` gives seconds, and multiplying by your frame rate gives total frames (`[L-003]`). For example, 1 bar at 100 BPM is exactly `2.40 s` — that lands on an exact `72 frames` at `30 fps`, whereas `24 fps` gives `57.6` frames (so for short `2.4 s` loops I stick to `30 fps` or double to a 2-bar `4.8 s` / Spotify Canvas `3–8 s` window). Always trim the final duplicate boundary frame so frame 1 doesn't play twice on wraparound, cut the clip in half, swap the halves, and put a `6–8 frame` cross-dissolve (for short loops) or `12–18 frame` dissolve (for 4-bar loops) across the middle seam under a continuous 2D dust + `2–3%` film grain layer. Play it 3 times back-to-back with audio before exporting `1080×1920` (mute for Spotify Canvas, `-movflags +faststart` for web/mobile).

---

## FAQ 03 — Dialing In the Folder 02 Logic Pro Vocal Chain for Darker Baritone Vocals
*(Topics: `Vocals`, Folder 02 `SillowTemplate.logicx`)*

> On lower baritone leads, start by pulling the high-pass filter gently down to `90–100 Hz` so you keep chest warmth, then take a wide `1.5–2 dB` scoop around `240–300 Hz` to clear boxiness (`[own]`). Keep two light compression stages instead of slamming one (fast peak control first, slower glue second), keep dynamic de-essing (`5–8 kHz`, `3–6 dB`) *before* any `10–12 kHz` air shelf so `"S"` sounds stay silky, and high-pass your cosmic reverb return around `350 Hz` with sidechain ducking from the dry lead nudged a touch deeper so the low-mids stay punchy and clear.

---

## FAQ 04 — Keeping Wide Vocal Harmonies Clean Without Crowding the Lead
*(Topics: `Vocals`, `Remix`, `#feedback`, Stereo Width)*

> Keep your main lead anchored dead-center (`Pan 0`) and high-pass your harmony stacks around `180–220 Hz` (`[own]`). In the verse, tuck harmony doubles down `~2 dB` and pan them a bit closer (`±30–50`) so the groove feels intimate, then open your double-tracked chorus harmonies wide (`±70–100`) for lift. Always toggle **Mono** on your stereo output (`Gain` or `Multimeter` in Logic) to make sure nothing goes hollow or disappears on phone speakers — if harmonies drop out in mono, ease off stereo wideners before adding more volume.

---

## FAQ 05 — Preparing & Exporting Clean 24-Bit Vocal Stems in Logic Pro
*(Topics: `Vocals`, `Remix`, Folder 03 A Cappella Stems)*

> Set your yellow Cycle bar from Bar 1 Beat 1 past the very end of the last reverb tail, add tiny `5–15 ms` fades to region edges, bypass any master bus limiter, and export via **File > Export > Tracks as Audio Files (`Cmd + Shift + E`)** as **`24-bit WAV`** at your session's native sample rate (`48 kHz` if syncing to video). Most important toggle: make sure **Normalize is OFF** so your headroom (`-6 dBFS` peaks) and balance stay intact (`[own]`). Re-import the exported WAVs into a blank session at the same BPM to verify everything lines up cleanly before sharing. *(Note: Folder 03 monthly A Cappella drops are already prepped this way for Pioneers.)*

---

## FAQ 06 — How *Create Your World* Works (Comic QR → Planet → Visualizers)
*(Topics: Onboarding, Welcome & Vision, Planet Creation — Zero VR Wording)*

> Creating your own planet in the shared Sillow Mill Universe takes four quick steps:
> 1. **Get the Comic Book** — grab your physical collector's copy of *Bingäa* to unlock your world-building key.
> 2. **Scan the QR Code** — scan the QR code on the final page to open the dedicated planet-creator gate.
> 3. **Name & Answer** — pick your planet's name and answer 5 short world-building questions (landscape, elemental drive, color palette, wildlife/presence, and planetary motto) to shape its look and lore.
> 4. **Enter the Universe** — submit your world to join the shared *Äkinoya* galaxy. Your queued planet appears privately in your **My World** dashboard while it prepares for the **January 9, 2027** reveal, and community planets can be featured directly in upcoming *Äkinoya* visualizers.

---

## FAQ 07 — Working With Sillow Mill Studio (Artists & Release Visuals)
*(Topics: Client Inquiries, Creative Direction & Visual Release Production)*

> If you want Sillow Mill to direct and build a custom 2D visual universe for your own release, head to the **Work With Me** services page. We work across three transparent, all-in tiers — **World-Building & Visual Direction** (blueprint, style bible & character sheets from €450, 100% credited if you upgrade), **Release Content Engine** (30+ character-locked short-form reels & animated lyric visuals from €850), and **Complete Visual Release Production** (long-form visualizer + full short-form launch ecosystem from €1,950). Everything is 100% unreleased-safe (NDA available), 100% artist-owned, with a fair 50/50 milestone split and zero hidden render fees.
