# Sillow Mill / Äkinoya — 2D Production Workflow Playbook & Scout Receipts

> **Eigenaar:** Odi Selis (Sillow Mill) · **Basiscommit:** `a1640c5` · **Laatst gescout:** 2026-12-22  
> **Scope:** Alleen **Folder 01 (`01_Production_Workflow`)**, `public/assets/workflows/*.pdf`, **Pioneer Lounge** (`/community/pioneer-lounge`) en interne kennisbestanden in `knowledge/2d-workflow/`.  
> **Beschermd (nooit aanraken):** Folders 02 t/m 05 (Logic Pro Template, A Cappella Stems, Unreleased Music, Digital Comic Book) en `private_vault/`.

---

## 0. Modulaire Studio-Playbooks (Kennislaag)

Naast dit hoofdplaybook bevat `knowledge/2d-workflow/` drie gerichte, nul-fluff deelgidsen gevoed door echte Pioneer Lounge-vragen, onboarding-stappen en geverifieerde 2025–2026 YouTube R&D:

- **[AUDIO_VOCAL_PLAYBOOK.md](./AUDIO_VOCAL_PLAYBOOK.md)** — Logic Pro signaalketen (`SillowTemplate.logicx` companion), baritone EQ/de-essing, seriële compressie, reverb-ducking, harmonie-panning & mono-check, en 24-bit stem-export.
- **[CHARACTER_LOOP_PLAYBOOK.md](./CHARACTER_LOOP_PLAYBOOK.md)** — 2.4s & BPM-naar-frame-wiskunde, dubbele-eindframe-fix, multi-angle 2D character locking (Higgsfield/Seedance), en nachtelijke compositing & `faststart` export.
- **[COMMUNITY_FAQ_SNIPPETS.md](./COMMUNITY_FAQ_SNIPPETS.md)** — Authentieke Odi-antwoordtemplates (0 bot-taal, 0 VR-terminologie) voor Pioneer Lounge Q&A, *Create Your World* onboarding en studio-aanvragen.

### Community Question Gap Audit (2026-12-22)

| Community / Onboarding Question (Bron) | Huidige Dekking vóór Update | Ontbrekend Detail / Verouderde Stap (Nu Aangevuld) |
| :--- | :--- | :--- |
| **Q1. Baritone lead vocal EQ & de-essing in Folder 02 Logic Pro template** (*Sander V., `showcase-sander-logic-baritone-02`*) | Geen playbook in `knowledge/2d-workflow/` (alleen korte Lounge-reply + `#news` 3-bullet digest) | Volledige signaalketenvolgorde, gain staging (`-20 dBFS` RMS), 2-traps seriële compressie (FET/VCA → Opto), DeEsser 2 vóór air shelf, en sidechain reverb-ducking (`AUDIO_VOCAL_PLAYBOOK.md`, `L-008`) |
| **Q2. Harmonie-panning, stereobreedte & mono-translatie op nachtelijke synths** (*Nora D., `showcase-nora-nocturnal-bounce-04`*) | Geen playbook | Summing Stack routing (`Cmd+Shift+D`), couplet (`±30–50`, `-2 dB`) vs. refrein (`±70–100`) panning-boog, True Stereo Panning, M/S zij-air, en verplichte Mono-check (`AUDIO_VOCAL_PLAYBOOK.md`, `L-009`) |
| **Q3. 24-bit vocal stem prep & export zonder clipping of balansverlies** (*Sander V. `#lounge`, Week 01 Drop, `CreativeServicesPage`*) | Geen playbook | Cycle-range vanaf `1 1 1 1` voorbij galmstaart, regio-fades, Master Limiter bypass, `Normalize = OFF`, `-6 dBFS` stem-headroom vs. `-14 LUFS` bounce, en round-trip check (`AUDIO_VOCAL_PLAYBOOK.md`, `L-010`) |
| **Q4. 2.4s & 4-bar BPM seamless loop frame-wiskunde voor Spotify Canvas** (*Mila K., `showcase-mila-bpm-loop-03`*) | Deels (`L-003` had alleen 120 BPM = 8.0s) | Exacte BPM→seconden→frames-tabel incl. **2.4s (`100 BPM` = 72f @ 30fps vs. 57.6f @ 24fps drift-val)**, dubbele eindframe trimmen (`N - 1`), AI eindframe-glitch trim (`L-011`) en 3-repeat QA-test (`CHARACTER_LOOP_PLAYBOOK.md`, Dossier v3.1) |
| **Q5. 2D character locking & lijnconsistentie over meerdere camerahoeken** (*Tariq B., `showcase-tariq-2d-consistency-01` & `#visualizers-2d`*) | Deels (`L-004`, `L-005`, `L-007`) | Start/End keyframe-verankering vs. seed-chasing, 6-delige shot-formule (`L-012`), en Seedance 2.6 Multi-Reference + Extend/Edit-continuïteit (`L-013`, `concept / gecheckt`) |
| **Q6. Nachtelijke rim-light compositing, anti-banding & zero-stutter mobile MP4** (*`L-003`, Environment Shorts & `CreativeServicesPage`*) | Deels (`16-bit` + `2–3%` grain) | Concrete 16-bit laagvolgorde, plugin-vrije Resolve halation/rim-glow (`L-014`, `concept / gecheckt`), `#040812` schaduwvloer, en `-movflags +faststart` (`yuv420p`) mobiele levering (`CHARACTER_LOOP_PLAYBOOK.md`, Dossier v3.1) |
| **Q7. *Create Your World* 4-stappen onboarding & visualizer-integratie** (*`WelcomeVisionPortal.tsx`, `QrSynthesisGate.tsx`, `PlanetGeneratorChat.tsx`*) | Geen FAQ-snippet | Strakke 4-stappen uitleg (Comic Book → Final-Page QR → Naam & 5 vragen → Gedeeld Sillow Mill Universum, release 9 jan 2027) zónder VR-taal (`COMMUNITY_FAQ_SNIPPETS.md`) |

---

## 1. Odi's 2D-Stijlkompas (Filter voor Elke Nieuwe Les)

Elke techniek uit **Higgsfield**, YouTube-tutorials of 2D-AI-tools wordt eerst vertaald naar deze 4 vaste Sillow Mill-pijlers voordat hij in Folder 01 of de Pioneer Lounge terechtkomt:

1. **Silhouet Eerst:** Elk karakter en planeetbeeld moet op klein mobiel formaat (120px) direct leesbaar zijn.
2. **Zuivere 2D-Lijnvoering (Geen 3D-Drift):** Geen glanzende 3D-renders of wilde 360°-orbits; altijd flat/cel-shaded 2D-contouren met beheerste camerabeweging (slow push-in, locked tripod + levende atmosfeer, of rustige horizon-drift).
3. **Nachtelijk Kleurenpalet-Slot:** Elke bewegende clip wordt teruggegrade naar de statische cover-art (diep nachtblauw/obsidiaan + bioluminescent cyaan of warm amber) mét 2–3% subtiele filmgrain tegen banding.
4. **Muzikale BPM-Loopbaarheid:** Clips worden op exacte BPM-maten en gehele frames gesneden (dubbele eindframe eraf + split-and-swap crossfade) zodat één master-project direct levert voor YouTube 4K (`16:9`), Spotify Canvas (`9:16`) en Reels/TikTok (`9:16`).

---

## 2. YouTube-Leerlaag & `last30days`-Scout Routine

Werkwijze vastgelegd in [.agents/skills/higgsfield-2d-scout/SKILL.md](../../.agents/skills/higgsfield-2d-scout/SKILL.md):

| Lens | Vaste `last30days` / Scout-zoekopdrachten | Doel |
| :--- | :--- | :--- |
| **Higgsfield Updates** | `"Higgsfield AI" ("camera controls" OR "Cinema Studio" OR "Elements" OR "First Last Frame") workflow` | Nieuwe camera-presets, Elements-locking & I2V-instellingen |
| **2D / Anime Consistentie** | `YouTube "Higgsfield" ("2D" OR "anime") consistent characters workflow tutorial` | Karakter- en lijnconsistentie zonder 3D-drift |
| **2D Music Visualizers** | `"2D music visualizer" seamless loop BPM ("After Effects" OR "DaVinci" OR "CapCut") AI video` | Naadloze BPM-loops, compositing & export-instellingen |
| **Community Audio / Logic Q&A** | `YouTube 2025 2026 "Logic Pro" vocal chain sidechain reverb ducking harmony panning 24-bit stems` | Companion-antwoorden naast Folder 02/03 zonder beschermde mappen te wijzigen |

### Bron- & Tijdcode-Receipt Regel
- **Geen verzonnen tijdscodes:** Noteer een `mm:ss`-tijdstip uitsluitend wanneer dat direct uit video-hoofdstukken, tijdcode-transcript of bekeken videoframes komt.
- **Status-discipline:**
  - `concept / gecheckt` → Bron, creator en workflow-samenvatting zijn geverifieerd (bijv. via canonieke URL + YouTube oEmbed / hoofdstukken), maar minuutcode-inspectie (`mm:ss`) of Odi's eigen studiotest moet nog gebeuren vóór promotie naar de Folder 01 PDF.
  - `actief in workflow` → Volledige bron-/sectie- of `mm:ss`-receipt is geverifieerd (`receiptVerified: true`), vertaald naar Odi's 2D-stijl en actief opgenomen in de Folder 01 Workflow PDF.

---

## 3. Overzichtstabel Lessen & Receipts (`lessons.json`)

| ID | Onderwerp | Bron / Creator | Tijdstip / Sectie (Receipt) | Doel | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **L-001** | Higgsfield I2V Keyframe-Anchor & Motion Prompts | [Higgsfield Official Blog](https://higgsfield.ai/blog/photo-to-ai-video) | Gids direct opgehaald 2026-12-09 (aspect ratio, 720p/1080p, motion prompt) | `Dossier §04` | `actief in workflow` |
| **L-002** | Higgsfield Camera Motion Controls (Camera vs. Subject) | [Higgsfield Camera Controls](https://higgsfield.ai/camera-controls) | Preset-pagina (Dolly & Camera Controls) direct opgehaald 2026-12-09 | `Dossier §04` | `actief in workflow` |
| **L-003** | 2D Re-Grounding, 2.4s/BPM Loop Math & Anti-Banding Faststart Export | [Sillow Mill dossier v3.1](https://www.sillowmill.com/assets/workflows/Sillow_Mill_2D_Production_Workflow.pdf) | Dossier v3.1 sectie 05 | `Dossier §05` | `actief in workflow` |
| **L-004** | Karakterbladen eerst, referentievolgorde | [Anthony Mediaz (YouTube)](https://www.youtube.com/watch?v=INZO_VI5Iv0) | 00:41-03:27, 05:41-06:04, 06:40-07:43 | `Dossier §03` | `actief in workflow` |
| **L-005** | Meerdere scenes: bladvolgorde, cameraregels, 12 fps-gevoel | [Creating with Conor (YouTube)](https://www.youtube.com/watch?v=xOCEMDqVd4I) | 02:49, 03:13-04:09, 06:03-06:28, 09:00-09:41 (gesponsord door Higgsfield) | `Dossier §03` | `actief in workflow` |
| **L-006** | Test klein, wijzig één ding, render final | [Thanh Bui Blog (YouTube)](https://www.youtube.com/watch?v=fGTtcANTJvU) | 01:32-01:41, 02:31-02:56, 03:35-04:21, 04:40 | `Dossier §04` | `actief in workflow` |
| **L-007** | Cinema Studio: projecten, Elements, @-verwijzingen | [Metics Media (YouTube)](https://www.youtube.com/watch?v=3W1VhiKLNp4) | 11:42-16:15, 16:25-17:59, 18:13-19:16 | `Dossier §04` | `actief in workflow` |
| **L-008** | Logic Pro 11 Dynamic Delay & Reverb Ducking | [MusicTechHelpGuy (YouTube)](https://www.youtube.com/watch?v=0UaToMksP7w) | oEmbed verified 2025-09-19 (`mm:ss` pending) | `AUDIO_VOCAL_PLAYBOOK` | `concept / gecheckt` |
| **L-009** | Logic Pro Background Vocals, Summing Stacks & Mono Check | [justin makes stuff (YouTube)](https://www.youtube.com/watch?v=FipOQMp5jY4) | oEmbed verified 2026-11-06 (`mm:ss` pending) | `AUDIO_VOCAL_PLAYBOOK` | `concept / gecheckt` |
| **L-010** | Logic Pro 24-Bit Vocal Stem Prep & Export (`Normalize OFF`) | [Flo of Music (YouTube)](https://www.youtube.com/watch?v=Lm6SKJIlmIU) | Chapters 2026-11-07: `00:45`, `04:41`, `05:26`, `06:08`, `07:40`, `14:29` | `AUDIO_VOCAL_PLAYBOOK` | `concept / gecheckt` |
| **L-011** | Seamless AI Video Loops in DaVinci Resolve (End-Frame Trim & DNxHR) | [Rebro Broni (YouTube)](https://www.youtube.com/watch?v=tk3mLVMtHrA) | Chapters 2026-12-20: `00:15`, `00:25`, `02:50` | `CHARACTER_LOOP_PLAYBOOK` | `concept / gecheckt` |
| **L-012** | Consistent Multi-Angle Characters & 6-Part Shot Formula (Seedance 2.5) | [Authority Edge (YouTube)](https://www.youtube.com/watch?v=fUPVRQ0QmeY) | Chapters 2026-11-02: `0:10`, `0:30`, `1:20`, `1:52`, `2:24`, `6:25` | `CHARACTER_LOOP_PLAYBOOK` | `concept / gecheckt` |
| **L-013** | Seedance 2.6 Multi-Reference Anchoring & Extend/Edit Continuity | [Higgsfield Official Blog](https://higgsfield.ai/blog/how-to-make-videos-with-seedance-2-6) | Official sections fetched HTTP 200 on 2026-12-22 | `CHARACTER_LOOP_PLAYBOOK` | `concept / gecheckt` |
| **L-014** | Plugin-Free Film Halation & Nocturnal Rim-Light Polish (DaVinci Resolve) | [Ben Farris (YouTube)](https://www.youtube.com/watch?v=bOm03Zb16R8) | oEmbed verified 2026-07-16 (`mm:ss` pending) | `CHARACTER_LOOP_PLAYBOOK` | `concept / gecheckt` |

---

## 4. Uitgewerkte Leskaarten

### L-001 — Higgsfield Image-to-Video: Schone Keyframe-Anchor & Gerichte Motion Prompts
- **Bron:** Photo to AI Video — Higgsfield AI Official Docs (`https://higgsfield.ai/blog/photo-to-ai-video`)
- **Tijdstip / Sectie:** Official Guide — *Prepare Source Image, Resolution Staging & Motion Prompting* (`receiptVerified: true`)
- **Concrete stappen & instellingen:**
  1. Exporteer een haarscherpe 2D PNG-plaat (`2560×1440` voor `16:9` of `1440×2560` voor `9:16`), nooit zwaar gecomprimeerde JPEG.
  2. Test beweging eerst op `720p` (`4–5s`) om credits te besparen; schaal pas naar `1080p` zodra silhouet en camerapad kloppen.
  3. Beschrijf in de motion prompt uitsluitend subtiele beweging, tempo en cameratraject (niet opnieuw het hele onderwerp); houd lichtrichting expliciet vast.
  4. Pas per iteratie maximaal 1 variabele tegelijk aan.
- **Relevantie voor Odi's 2D-stijl:** Voorkomt lijnvervaging en 3D-drift bij donkere Sillow Mill-illustraties.
- **Status:** `actief in workflow`

### L-002 — Higgsfield Camera Motion Controls: Camera- vs. Onderwerpbeweging Scheiden
- **Bron:** Higgsfield Camera Controls — Cinema Studio (`https://higgsfield.ai/camera-controls`)
- **Tijdstip / Sectie:** Official Reference — *Camera Presets (Dolly Push-In, Locked Tripod, Slow Horizon Pan) & Lens Controls* (`receiptVerified: true`)
- **Concrete stappen & instellingen:**
  1. Scheid camerabeweging en onderwerpbeweging (bijv. langzame push-in op stabiel karakter, óf vaste camera met bewegende sporen/regen/jas).
  2. Vermijd snelle 360°-orbits en crash-zooms rond 2D-gezichten.
  3. Verlaag motion intensity met 20–30% zodra lijnen gaan trillen; knip terug naar de schoonste `2.5–4s`.
  4. *(First/Last Frame niet teruggevonden op deze pagina — niet als receipt opgenomen.)*
- **Relevantie voor Odi's 2D-stijl:** Houdt personage-silhouetten en cel-shading rustig en filmisch.
- **Status:** `actief in workflow`

### L-003 — Sillow Mill 2D Re-Grounding, 2.4s/BPM Looping & Anti-Banding Master Export
- **Bron:** Odi's Studio Baseline (`https://www.sillowmill.com/assets/workflows/Sillow_Mill_2D_Production_Workflow.pdf`)
- **Tijdstip / Sectie:** Dossier v3.1 sectie 05 (`receiptVerified: true`)
- **Concrete stappen & instellingen:**
  1. Bereken exacte maatduur (`(beats × 60) / BPM`) en gehele frames (bijv. `100 BPM` 1 bar = `2.40 s` = `72f @ 30fps`; `120 BPM` 4 bar = `8.0 s` = `192f @ 24fps`) en trim altijd het dubbele eindframe (`N - 1`).
  2. Split-and-swap op het middenpunt met `6–8` frames crossfade (korte loops) of `12–18` frames crossfade (4-bar loops).
  3. Compositing in 16-bit + schaduwvloer `#040812` + `2–3%` subtiele monochrome filmgrain over donkere achtergronden tegen compressie-banding.
  4. Re-grade elke clip terug naar het kleurenpalet van de statische release-cover.
  5. Lever af in YouTube 4K (`3840×2160`, 24fps, 45–60 Mbps), Spotify Canvas (`1080×1920`, 3–8s zonder audio), Reels/TikTok (`1080×1920`, `1080×1320` safe zone) en mobiele web-MP4's met `-movflags +faststart` (`yuv420p`).
- **Relevantie voor Odi's 2D-stijl:** De vaste Sillow Mill kwaliteitsstempel vóór release.
- **Status:** `actief in workflow`

### L-004 — Karakterbladen eerst, referentievolgorde vastleggen
- **Bron / Video:** *How to Create AI Anime Videos with Consistent Characters* — Anthony Mediaz (YouTube) (https://www.youtube.com/watch?v=INZO_VI5Iv0)
- **Tijdcodes (receipt):** 00:41-03:27 (twee karakterbladen), 05:41-06:04 (referentiebeelden benoemen), 06:40-07:43 (video-instellingen)
- **Concrete stappen & instellingen:**
  1. Maak per personage eerst een karakterblad voordat je video genereert (00:41-03:27; Nano Banana 2, format Auto, kwaliteit 1K).
  2. Zeg in de prompt welk referentiebeeld welk personage is: "reference picture one is ..., two is ..." en controleer de volgorde (05:41-06:04).
  3. Videomodel-instellingen in de video: 16:9, HD (4K optioneel), tot 15 s, hoge bitrate, geluid aan (06:40-07:34).
- **Relevantie voor Odi's 2D-stijl:** Voor Character Locking en de latere member-avatars: eerst bladen, dan beweging. De video gebruikt geen Higgsfield Elements; dat staat bij L-007.
- **Status:** `actief in workflow` (opgenomen in het dossier, sectie 03)

### L-005 — Meerdere scenes: bladvolgorde, cameraregels en 12 fps-gevoel
- **Bron / Video:** *How to Make 2D Animation Videos with AI (Full Guide)* — Creating with Conor (YouTube) (https://www.youtube.com/watch?v=xOCEMDqVd4I)
- **Tijdcodes (receipt):** 02:49 (cameraregels), 03:13-04:09 (bladindeling), 06:03-06:28 (12 fps, referentievolgorde), 09:00-09:41 (CapCut-montage); video is gesponsord door Higgsfield (00:24)
- **Concrete stappen & instellingen:**
  1. Bladindeling: outfit links, achterkant midden, gezicht rechts, bewust simpel gezicht (03:13-03:45); vaste kenmerken in elk paneel vastzetten (04:01).
  2. Referenties in vaste volgorde uploaden (bladen eerst, locatie derde); stijlbeeld weglaten zodat er geen vreemde personages in komen (06:20-06:28).
  3. Elke scene vanuit een andere hoek starten en nooit in de camera laten kijken (02:49).
  4. Prompt vraagt 12 beelden per seconde voor een handgetekend gevoel (06:03); montage in CapCut, fade-out 3 s, export 1080p MP4 30 fps (09:00-09:41).
- **Relevantie voor Odi's 2D-stijl:** Bruikbaar voor multi-scene visualizers. 12 fps heb ik zelf nog niet getest op een volledige release-loop; eerst op een korte clip proberen.
- **Status:** `actief in workflow` (opgenomen in het dossier, sectie 03)

### L-006 — Test klein, wijzig één ding, render dan final
- **Bron / Video:** *Higgsfield AI Beginner Tutorial: Turn a Photo into Video | 5-Minute Guide* — Thanh Bui Blog (YouTube) (https://www.youtube.com/watch?v=fGTtcANTJvU)
- **Tijdcodes (receipt):** 01:32-01:41 (10 s en 720p), 02:31-02:56 (push-in, cost check), 03:35-04:21 (één variabele, 1080p, download-check), 04:40 (rechten)
- **Concrete stappen & instellingen:**
  1. Testrender: 10 seconden en 720p (01:32-01:41).
  2. Geen orbit, pan, zoom en push combineren; prompts geven geen garantie op exacte beweging (02:31-02:41).
  3. Lees de actuele credit-kosten voor elke generate (02:48-02:56).
  4. Pas bij een foute beweging maar één instructie aan, bv. zeer langzame push-in over de volle 10 s (03:35-03:45).
  5. Final op 1080p als beschikbaar, daarna opnieuw bekijken; opgeslagen bestand lokaal afspelen en referentie plus prompt erbij bewaren (03:53-04:21).
  6. Gebruik alleen beeld, gezichten en muziek waarvoor je toestemming hebt (04:40).
- **Relevantie voor Odi's 2D-stijl:** Voorkomt credit-verspilling bij Pioneers in #visualizers-2d.
- **Status:** `actief in workflow` (opgenomen in het dossier, sectie 04)

### L-007 — Cinema Studio: projecten, Elements en @-verwijzingen
- **Bron / Video:** *Master Higgsfield AI in 20 Minutes (Beginner Tutorial)* — Metics Media (YouTube) (https://www.youtube.com/watch?v=3W1VhiKLNp4)
- **Tijdcodes (receipt):** 11:42-16:15 (project en Elements), 16:25-17:59 (Genre/Style/Camera en @-prompt), 18:13-19:16 (480p test, upscale 1080p)
- **Concrete stappen & instellingen:**
  1. Video > Cinema Studio > Projects > New Project (11:55-12:34).
  2. Sla Character, Location en Prop op als Elements via Create Element (14:10-16:15).
  3. Typ @ in de prompt om Elements te kiezen (17:22-17:59).
  4. Genre, Style en Camera staan in de video op Auto (16:33-16:45).
  5. Eerste generatie op 480p; daarna Edit > Upscale > 1080p (18:19 en 18:58-19:16).
- **Relevantie voor Odi's 2D-stijl:** Basis voor herbruikbare personages en locaties. Eerdere aannames over lensmaten (24mm/85mm) en modelvergelijking (Kling/WAN) stonden NIET in de video en zijn verwijderd.
- **Status:** `actief in workflow` (opgenomen in het dossier, sectie 04)

### L-008 — Logic Pro 11 Dynamic Delay & Reverb Ducking via Sidechain Compressor
- **Bron / Video:** *Logic Pro 11 Sidechaining | #12 Dynamic Delay & Reverb Ducking* — MusicTechHelpGuy (YouTube) (https://www.youtube.com/watch?v=0UaToMksP7w)
- **Receipt:** Video overview verified via YouTube oEmbed (gepubliceerd 2025-09-19; `mm:ss`-inspectie openstaand, `receiptVerified: false`)
- **Concrete stappen & instellingen:**
  1. Stuur droge lead-zang via een Bus naar een `100% wet` reverb/delay Aux-strip.
  2. Zet een Logic Compressor *na* de reverb op die Aux en kies de droge Lead Vocal in het Side Chain-menu.
  3. Stel attack/release zo in dat galmstaarten tijdens het zingen wegduiken en in stille maten schoon openbloeien.
- **Status:** `concept / gecheckt` (opgenomen in `AUDIO_VOCAL_PLAYBOOK.md`, nog niet door Odi op tijdcodes uitgeschreven)

### L-009 — Logic Pro Background Vocals: Summing Stacks, Tiered Panning & Mono Check
- **Bron / Video:** *How to Mix Your Background Vocals in Logic Pro* — justin makes stuff (YouTube) (https://www.youtube.com/watch?v=FipOQMp5jY4)
- **Receipt:** Video overview verified via YouTube oEmbed (gepubliceerd 2026-11-06; `mm:ss`-inspectie openstaand, `receiptVerified: false`)
- **Concrete stappen & instellingen:**
  1. Route gepaarde harmonieën via `Cmd + Shift + D` naar één Summing Stack.
  2. Pan couplet-dubbels matig (`±30–50`), refrein-harmonieën breed (`±70–100`) en lage ankerharmonieën dichter bij het midden (`±15`).
  3. Toggle Mono via Gain/Multimeter op Stereo Out om fase-uitdoving direct te horen.
- **Status:** `concept / gecheckt` (opgenomen in `AUDIO_VOCAL_PLAYBOOK.md`)

### L-010 — Logic Pro 24-Bit Vocal Stem Prep & Export (`Normalize OFF`)
- **Bron / Video:** *How To Prepare & Export Stems For Mixing | Logic Pro* — Flo of Music (YouTube) (https://www.youtube.com/watch?v=Lm6SKJIlmIU)
- **Hoofdstukken (receipt, gepubliceerd 2026-11-07):** `00:45` Volume & Pan Balance, `02:35` Plugins, `04:41` Cycle region, `05:26` Fade ins & outs, `06:08` No distortion/clipping, `07:40` Export settings, `14:29` Name your folder (`receiptVerified: true`)
- **Concrete stappen & instellingen:**
  1. Check volume/pan, regio-fades (`05:26`) en nul clipping op elk spoor (`06:08`).
  2. Zet de Cycle-range van Bar 1 tot voorbij de volledige galmstaart (`04:41`).
  3. Exporteer `24-bit WAV` met **Normalize = OFF** (`07:40`) en duidelijke spoornamen (`14:29`).
- **Status:** `concept / gecheckt` (opgenomen in `AUDIO_VOCAL_PLAYBOOK.md`)

### L-011 — Seamless AI Video Loops in DaVinci Resolve (End-Frame Glitch Trim & DNxHR)
- **Bron / Video:** *How to Make PERFECT Seamless Loop VFX in DaVinci Resolve (Fix Veo 3.1's 8-Frame Glitch!) | AI VFX #1* — Rebro Broni (YouTube) (https://www.youtube.com/watch?v=tk3mLVMtHrA)
- **Hoofdstukken (receipt, gepubliceerd 2026-12-20):** `00:15` Fix 8 extra frames (`Ctrl + D`), `00:25` Testing seamless loop transitions on timeline, `02:50` Timeline resolution check & QuickTime DNxHR export (`receiptVerified: true`)
- **Concrete stappen & instellingen:**
  1. Trim overtollige/kapotte AI-eindframes weg (`Ctrl + D` in DaVinci Resolve, `00:15`) vóór het knippen van de loop.
  2. Test de loop herhaald op de tijdlijn op luma- of bewegingshapering (`00:25`).
  3. Gebruik een hoogwaardige tussenmaster (QuickTime DNxHR) bij 4K-upscaling (`02:50`).
- **Status:** `concept / gecheckt` (opgenomen in `CHARACTER_LOOP_PLAYBOOK.md` — nog niet door Odi getest)

### L-012 — Consistent Multi-Angle Characters & 6-Part Shot Formula in Seedance 2.5
- **Bron / Video:** *How to Make Consistent AI Characters in Seedance 2.5* — Authority Edge (YouTube) (https://www.youtube.com/watch?v=fUPVRQ0QmeY)
- **Hoofdstukken (receipt, gepubliceerd 2026-11-02):** `0:10` Why characters change, `0:30` Seedance 2.5 settings, `1:20` Lock character first, `1:52` Character sheet, `2:24` Six-part shot formula, `6:25` Mistakes to avoid (`receiptVerified: true`)
- **Concrete stappen & instellingen:**
  1. Lock het karakter eerst op een multi-angle sheet (`1:20`, `1:52`).
  2. Schrijf gestructureerde 6-delige shot-prompts in plaats van lange mega-prompts (`2:24`).
  3. Vermijd tegenstrijdige stijlaanduidingen tussen scenes (`6:25`).
- **Status:** `concept / gecheckt` (opgenomen in `CHARACTER_LOOP_PLAYBOOK.md` — nog niet door Odi getest)

### L-013 — Higgsfield Seedance 2.6 Multi-Reference Anchoring & Extend/Edit Continuity
- **Bron:** *How to Make Videos with Seedance 2.6* — Higgsfield AI Official Docs (`https://higgsfield.ai/blog/how-to-make-videos-with-seedance-2-6`)
- **Secties (receipt, HTTP 200 op 2026-12-22):** *How Do References Keep Characters and Products Consistent?*, *How Do You Edit or Extend a Seedance 2.6 Video?*, *Settings by Use Case* (`receiptVerified: true`)
- **Concrete stappen & instellingen:**
  1. Veranker karakter- en locatiereferenties direct in het References-paneel.
  2. Gebruik Edit of Extend op een schoon frame uit Shot 1 + het karakterblad om door te schakelen naar een nieuwe camerahoek.
- **Status:** `concept / gecheckt` (opgenomen in `CHARACTER_LOOP_PLAYBOOK.md` — nog niet door Odi getest)

### L-014 — Plugin-Free Film Halation & Nocturnal Rim-Light Polish (DaVinci Resolve)
- **Bron / Video:** *How to Get Real Film Halation in DaVinci Resolve (No Plugins)* — Ben Farris (YouTube) (https://www.youtube.com/watch?v=bOm03Zb16R8)
- **Receipt:** Video overview verified via YouTube oEmbed (gepubliceerd 2026-07-16; `mm:ss`-inspectie openstaand, `receiptVerified: false`)
- **Concrete stappen & instellingen:**
  1. Isoleer heldere rim-light-randen met een luma Qualifier-node.
  2. Geef subtiele kleurverschuiving + zachte blur en meng via Soft Light/Overlay op `5–15%` vóór de uiteindelijke `2–3%` filmgrain.
- **Status:** `concept / gecheckt` (opgenomen in `CHARACTER_LOOP_PLAYBOOK.md` — nog niet door Odi getest)

---

## 5. Koppeling met de Folder 01 dossier-PDF & Verplichte Zelfcontrole

Folder 01 bevat nog maar **één** PDF: `Sillow_Mill_2D_Production_Workflow.pdf` (dossier v3.1, 6 pagina's). De PDF bevat bewust **geen** YouTube-tijdcodes, creator-namen of interne logs; die blijven alleen in dit playbook, de deelplaybooks en `lessons.json`.

- **PDF-generator in repo:** [scripts/generate-workflow-pdfs.mjs](../../scripts/generate-workflow-pdfs.mjs) (`npm run generate:workflow-pdfs`, gebruikt Google Chrome, logo `src/assets/images/Sillowmilllogo.png`)
- **Verplichte zelfcontrole vóór oplevering:** [scripts/employee-engine-check.mjs](../../scripts/employee-engine-check.mjs) (`npm run verify:engine`) + [.agents/skills/odi-self-check-loop/SKILL.md](../../.agents/skills/odi-self-check-loop/SKILL.md)
- **Zelfcontrole-logboek:** [SELF_CHECK_LOG.md](./SELF_CHECK_LOG.md)
