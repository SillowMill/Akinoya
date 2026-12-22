# Sillow Mill / Äkinoya — Audio & Vocal Production Playbook

> **Owner:** Odi Selis (Sillow Mill) · **Updated:** 2026-12-22  
> **Scope:** Internal studio & Pioneer Lounge Q&A reference designed to complement **Folder 02 (`SillowTemplate.logicx`)** and **Folder 03 (24-bit A Cappella Stems)** — *without modifying any protected Vault audio or template files*.  
> **Grounding Rule:** Entries tagged `[own]` reflect Odi's live studio habits and published Pioneer Lounge replies. External 2025–2026 YouTube references (`[L-008]`–`[L-010]`) are kept `concept / gecheckt` until tested by Odi on a full Äkinoya session.

---

## 1. Lead Vocal Signal-Chain Order (`SillowTemplate.logicx` Companion)

Use this exact top-to-bottom processing order on the lead vocal strip so dynamics stay controlled before air EQ and cosmic throws bloom:

| Stage | Logic Pro / Studio Tool | Verified Target Parameters | Source / Status |
| :--- | :--- | :--- | :--- |
| **0. Input & Gain Staging** | Region Clip Gain + `Mix > Pre-Fader Metering` | Record / clip-gain raw lead to **-20 dBFS RMS** with peaks at **-18 to -12 dBFS** (never near 0 dBFS before inserts); gain-match every plugin bypass. | `[L-010]` · `concept / gecheckt` |
| **1. Subtractive Cleanup EQ** | Logic **Channel EQ** | **Standard / brighter lead:** HPF `100–120 Hz` (18–24 dB/oct). **Darker baritone lead** *(Sander V. Q&A)*: pull HPF gently down to **`90–100 Hz`** to keep chest weight, then scoop **`1.5–2 dB`** wide around **`240–300 Hz`** to clear low-mid mud. | `[own]` (Pioneer Lounge reply `reply-odi-sander-01`) |
| **2. Serial Compression — Peak Catch** | Logic **Compressor** (`Studio FET` or `Studio VCA`) | Fast attack (`1–5 ms`), medium-fast release (`30–60 ms`), ratio `4:1`, targeting **`3–6 dB`** gain reduction on loudest words only. | `concept / gecheckt` (2025–2026 Logic Pro vocal chain baseline) |
| **3. Serial Compression — Body & Glue** | Logic **Compressor** (`Vintage Opto` / Optical) | Slower attack (`15–30 ms`), Auto release, ratio `2:1–3:1`, targeting **`2–3 dB`** smooth leveling so the vocal sits locked in the groove. | `concept / gecheckt` |
| **4. Dynamic De-Essing (Before Air EQ)** | Logic **DeEsser 2** | Target **`5–8 kHz`** (`6–8 kHz` for crisp studio mics), threshold tuned for **`3–6 dB`** reduction on `"S"`/`"Sh"`/`"T"` hits only — placed **before** any high-shelf air boost so sibilance never turns piercing. | `[own]` (Pioneer `#news` digest) |
| **5. Tone & Air Shelf** | Channel EQ / Vintage Tube EQ | Gentle **`+1.5 to +2.5 dB`** shelf at **`10–12 kHz`** only after de-essing has controlled `6–8 kHz`. | `[own]` (Pioneer `#news` digest) |
| **6. Parallel Reverb / Delay Ducking** | Aux Bus (`Space Designer` / `ChromaVerb` `100% wet`) + Logic **Compressor** | 1. High-pass the reverb Aux return around **`350 Hz`** so low-mids stay dry (`[own]`). 2. Insert Logic **Compressor** *after* the reverb on the Aux strip. 3. Set **Side Chain** (top-right dropdown) to the **dry Lead Vocal** track/bus. 4. Fast-medium attack, medium release: tails tuck down while singing and bloom cleanly in gaps (`[L-008]`). On baritone leads, nudge ducking slightly deeper (`[own]`). | `[own]` + `[L-008]` (`concept / gecheckt`) |

---

## 2. Harmony Stacks, Stereo Width & Mono Compatibility

Directly addresses Nora D.'s `#feedback` / Q&A question (*"Do the harmonies sit too wide or pull focus from the main vocal hook?"*):

1. **Center Anchor Rule (`[own]`):**
   - Keep the main lead vocal dead center (**Pan `0`**).
   - High-pass harmony stacks around **`180–220 Hz`** (minimum `120–150 Hz` on low octaves) so stacked doubles never fight the lead's chest warmth.
2. **Track Stack Routing (`[L-009]` · `concept / gecheckt`):**
   - Select paired harmony takes → **Create Track Stack > Summing Stack (`Cmd + Shift + D`)** so one shared EQ, glue compressor, and level automation shapes the whole background vocal bed.
3. **Verse vs. Chorus Panning & Level Arc (`[own]` + `[L-009]`):**
   - **Verse:** Keep doubles narrower (**`±30` to `±50`**) and tuck them **`~2 dB`** lower than the chorus so the verse stays intimate and focused on the center lead.
   - **Chorus Hook:** Open double-tracked high harmonies wider (**`±70` to `±100`**), keeping symmetrical L/R pairs (two distinct takes, never a copied mono region). Keep lower-register anchor harmonies closer to center (**`±15`**).
   - **True Stereo Panning in Logic Pro:** Control-click a stereo bus pan knob → switch from *Balance* to **Stereo Pan** so both sides narrow/widen cleanly instead of muting one channel.
   - **Subtle M/S Air Lift:** On the Harmony Summing Stack, gently boost `> 5 kHz` on the **Sides** channel while keeping **Mid** scooped slightly (`1–2 dB` around `2–4 kHz`) for lead clarity.
4. **Mandatory Mono Compatibility Check (Phone & Club Translation):**
   - Insert Logic's **Gain** or **Multimeter** plugin on Stereo Output (`Output 1–2`) and toggle **Mono** on/off.
   - **Troubleshooting:**
     - *Harmonies drop > 3 dB or sound hollow/flanged in Mono?* Pull back artificial stereo wideners (Haas delays / MicroShift / Direction Mixer spread) first.
     - *Natural double-tracks still phase-cancelling?* Micro-nudge one side by **`5–10 ms`** or tighten timing alignment with Flex Time.

---

## 3. Logic Template Prep & 24-Bit Vocal Stem Export Checklist

Use this protocol before exporting A Cappella drops (Folder 03 standard) or sending stems for mixing/remixes (`[L-010]` · `concept / gecheckt` + `[own]` studio hygiene):

1. **Session Cleanup Before Export:**
   - Name every track explicitly with role + BPM + key (e.g., `01_LeadVox_88BPM_Fmin`, `02_HarmonyHigh_L`, `03_HarmonyHigh_R`, `04_VoxReverbReturn_Wet`).
   - Add short fade-ins/fade-outs (`5–15 ms`) on every region edge (`[L-010]` `05:26`) to eliminate digital clicks and breath cuts.
   - Check every channel meter so zero tracks clip red (`0 dBFS`) (`[L-010]` `06:08`). Target **`-6 dBFS` peak headroom** on stems.
2. **Wet vs. Dry Discipline:**
   - **Dry Stems:** Keep pitch correction, subtractive EQ, and core dynamic control; bypass heavy time-based reverbs/delays (or print reverb/delay returns as separate wet stems).
   - **Wet Stems:** Print creative throws/FX only when they are an irreplaceable part of the sound design.
3. **Exact Logic Pro Export Settings (`Cmd + Shift + E` → *Export [X] Tracks as Audio Files*, `[L-010]` `04:41`, `07:40`):**
   - **Cycle Range:** Set yellow Cycle locators from **Bar 1 Beat 1 (`1 1 1 1`)** through the complete final reverb/delay tail (`+2–4 bars` after last note).
   - **Stereo Output / Master Bus:** Bypass Master Limiter / Mastering Assistant before exporting mixing stems.
   - **Format:** `WAV` · **Bit Depth:** `24-bit` · **Sample Rate:** native session rate (`48 kHz` for video/visualizer sync; `44.1 kHz` if music-only session).
   - **Normalize:** **`OFF`** (CRITICAL — *Overload Protection* or *On* alters relative gain staging and ruins stem balance).
   - **Preview Bounces vs. Stems:** Use `-14 LUFS` integrated / `-1.0 dBTP` true peak for teaser/Lounge audio bounces (`<= 4 MB` MP3 for direct Lounge upload), and un-limited `24-bit WAV` with `-6 dBFS` headroom for studio stems.
4. **Post-Export Round-Trip Check:**
   - Drag all exported stems into a fresh blank Logic session at the same BPM and press Play. Every stem must align at `1 1 1 1`, sound identical to the source mix, and never clip the Stereo Out.
