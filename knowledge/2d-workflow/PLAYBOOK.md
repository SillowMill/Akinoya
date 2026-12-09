# Sillow Mill / Äkinoya — 2D Production Workflow Playbook & Scout Receipts

> **Eigenaar:** Odi Selis (Sillow Mill) · **Basiscommit:** `e0a2bbe` · **Laatst gescout:** 2026-12-09  
> **Scope:** Alleen **Folder 01 (`01_Production_Workflow`)**, `public/assets/workflows/*.pdf` en **Pioneer Lounge** (`/community/pioneer-lounge`).  
> **Beschermd (nooit aanraken):** Folders 02 t/m 05 (Logic Pro Template, A Cappella Stems, Unreleased Music, Digital Comic Book).

---

## 1. Odi's 2D-Stijlkompas (Filter voor Elke Nieuwe Les)

Elke techniek uit **Higgsfield**, YouTube-tutorials of 2D-AI-tools wordt eerst vertaald naar deze 4 vaste Sillow Mill-pijlers voordat hij in Folder 01 of de Pioneer Lounge terechtkomt:

1. **Silhouet Eerst:** Elk karakter en planeetbeeld moet op klein mobiel formaat (120px) direct leesbaar zijn.
2. **Zuivere 2D-Lijnvoering (Geen 3D-Drift):** Geen glanzende 3D-renders of wilde 360°-orbits; altijd flat/cel-shaded 2D-contouren met beheerste camerabeweging (slow push-in, locked tripod + levende atmosfeer, of rustige horizon-drift).
3. **Nachtelijk Kleurenpalet-Slot:** Elke bewegende clip wordt teruggegrade naar de statische cover-art (diep nachtblauw/obsidiaan + bioluminescent cyaan of warm amber) mét 2–3% subtiele filmgrain tegen banding.
4. **Muzikale BPM-Loopbaarheid:** Clips worden op 4-bar / 8-bar BPM-maten gesneden (split-and-swap crossfade) zodat één master-project direct levert voor YouTube 4K (`16:9`), Spotify Canvas (`9:16`) en Reels/TikTok (`9:16`).

---

## 2. YouTube-Leerlaag & `last30days`-Scout Routine

Werkwijze vastgelegd in [.agents/skills/higgsfield-2d-scout/SKILL.md](../../.agents/skills/higgsfield-2d-scout/SKILL.md):

| Lens | Vaste `last30days` / Scout-zoekopdrachten | Doel |
| :--- | :--- | :--- |
| **Higgsfield Updates** | `"Higgsfield AI" ("camera controls" OR "Cinema Studio" OR "Elements" OR "First Last Frame") workflow` | Nieuwe camera-presets, Elements-locking & I2V-instellingen |
| **2D / Anime Consistentie** | `YouTube "Higgsfield" ("2D" OR "anime") consistent characters workflow tutorial` | Karakter- en lijnconsistentie zonder 3D-drift |
| **2D Music Visualizers** | `"2D music visualizer" seamless loop BPM ("After Effects" OR "DaVinci" OR "CapCut") AI video` | Naadloze BPM-loops, compositing & export-instellingen |

### Bron- & Tijdcode-Receipt Regel
- **Geen verzonnen tijdscodes:** Noteer een `mm:ss`-tijdstip uitsluitend wanneer dat direct uit video-hoofdstukken, tijdcode-transcript of bekeken videoframes komt.
- **Status-discipline:**
  - `concept / gecheckt` → Bron, creator en workflow-samenvatting zijn geverifieerd (bijv. via canonieke URL + YouTube oEmbed), maar minuutcode-inspectie (`mm:ss`) of eigen studiotest moet nog gebeuren vóór promotie naar de Folder 01 PDF's.
  - `actief in workflow` → Volledige bron-/sectie- of `mm:ss`-receipt is geverifieerd (`receiptVerified: true`), vertaald naar Odi's 2D-stijl en actief opgenomen in de Folder 01 Workflow PDF's.

---

## 3. Overzichtstabel Lessen & Receipts (`lessons.json`)

| ID | Onderwerp | Bron / Creator | Tijdstip / Sectie (Receipt) | Doel-PDF | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **L-001** | Higgsfield I2V Keyframe-Anchor & Motion Prompts | [Higgsfield Official Blog](https://higgsfield.ai/blog/photo-to-ai-video) | Gids direct opgehaald 2026-12-09 (aspect ratio, 720p/1080p, motion prompt) | `Playbook v1.2` | `actief in workflow` |
| **L-002** | Higgsfield Camera Motion Controls (Camera vs. Subject) | [Higgsfield Camera Controls](https://higgsfield.ai/camera-controls) | Preset-pagina (Dolly & Camera Controls) direct opgehaald 2026-12-09 | `Playbook v1.2` | `actief in workflow` |
| **L-003** | 2D Re-Grounding, 4-Bar BPM Loop & Anti-Banding Export | [Sillow Mill Checklist v1.1](https://www.sillowmill.com/assets/workflows/Odi_Visualizer_Export_And_Loop_Checklist_v1.1.pdf) | Checklist p.1 + Playbook v1.2 p.2 | `Checklist v1.1` | `actief in workflow` |
| **L-004** | Consistente 2D/Anime Personages (Elements & Sheets) | [Anthony Mediaz (YouTube)](https://www.youtube.com/watch?v=INZO_VI5Iv0) | oEmbed geverifieerd; `mm:ss` frame-check openstaand | `Master v2.4 → v2.5` | `concept / gecheckt` |
| **L-005** | 2D Animatiepijplijn: Higgsfield Clips → Timeline & Sync | [Creating with Conor (YouTube)](https://www.youtube.com/watch?v=xOCEMDqVd4I) | oEmbed geverifieerd; `mm:ss` frame-check openstaand | `Playbook v1.2 → v1.3` | `concept / gecheckt` |
| **L-006** | Photo-to-Video Setup & Credit-Slimme 720p→1080p Lus | [Thanh Bui Blog (YouTube)](https://www.youtube.com/watch?v=fGTtcANTJvU) | oEmbed geverifieerd; `mm:ss` frame-check openstaand | `Playbook v1.2 → v1.3` | `concept / gecheckt` |
| **L-007** | Cinema Studio: Elements, Lenskeuze (24mm/85mm) & Modellen | [Metics Media (YouTube)](https://www.youtube.com/watch?v=3W1VhiKLNp4) | oEmbed geverifieerd; `mm:ss` frame-check openstaand | `Master v2.4 → v2.5` | `concept / gecheckt` |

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

### L-003 — Sillow Mill 2D Re-Grounding, 4-Bar BPM Looping & Anti-Banding Master Export
- **Bron:** Odi's Studio Baseline (`https://www.sillowmill.com/assets/workflows/Odi_Visualizer_Export_And_Loop_Checklist_v1.1.pdf`)
- **Tijdstip / Sectie:** Checklist v1.1 p.1 + Playbook v1.2 p.2 (`receiptVerified: true`)
- **Concrete stappen & instellingen:**
  1. Split-and-swap op exacte 4-bar BPM-duur (bijv. `8.0s` op 120 BPM) met 12–18 frames crossfade in het midden.
  2. Compositing in 16-bit + 2–3% subtiele monochrome filmgrain over donkere achtergronden (`#040812`) tegen compressie-banding.
  3. Re-grade elke clip terug naar het kleurenpalet van de statische release-cover.
  4. Lever af in YouTube 4K (`3840×2160`, 24fps, 45–60 Mbps), Spotify Canvas (`1080×1920`, 3–8s zonder audio) en Reels/TikTok (`1080×1920`, 1080×1320 safe zone).
- **Relevantie voor Odi's 2D-stijl:** De vaste Sillow Mill kwaliteitsstempel vóór release.
- **Status:** `actief in workflow`

### L-004 — Consistente 2D/Anime Personages via Asset Sheets & Higgsfield Elements
- **Bron / Video:** *How to Create AI Anime Videos with Consistent Characters* — Anthony Mediaz (`https://www.youtube.com/watch?v=INZO_VI5Iv0`)
- **Tijdstip / Minuut:** oEmbed & samenvatting geverifieerd op 2026-12-09; exacte `mm:ss`-tijdcode nog te checken vóór promotie naar `Master v2.5`.
- **Concrete stappen & instellingen:** 3-aanzicht 2D turnaround- en expressiesheet opslaan als herbruikbare *Higgsfield Elements*, gevolgd door subtiele micro-bewegingen (ademhaling, bewegend haar).
- **Relevantie voor Odi's 2D-stijl:** Sluit direct aan op Sillow Mill Character Locking en toekomstige member-avatars in muziekvisualizers.
- **Status:** `concept / gecheckt`

### L-005 — End-to-End 2D Animatiepijplijn: Higgsfield Clips naar Timeline-Edit & Audio-Sync
- **Bron / Video:** *How to Make 2D Animation Videos with AI (Full Guide)* — Creating with Conor (`https://www.youtube.com/watch?v=xOCEMDqVd4I`)
- **Tijdstip / Minuut:** oEmbed & samenvatting geverifieerd op 2026-12-09; exacte `mm:ss`-tijdcode nog te checken vóór promotie.
- **Concrete stappen & instellingen:** Korte losse 2D-clips (`4–8s`) monteren in CapCut / Premiere / After Effects op de beat met crossfade/ping-pong-loops en lichte stof/grain-overlays.
- **Relevantie voor Odi's 2D-stijl:** Toegankelijke route voor leden in `#visualizers-2d` zonder zware VFX-software.
- **Status:** `concept / gecheckt`

### L-006 — Snelle Photo-to-Video Setup & Credit-Slimme 720p→1080p Iteratielus
- **Bron / Video:** *Higgsfield AI Beginner Tutorial: Turn a Photo into Video | 5-Minute Guide* — Thanh Bui Blog (`https://www.youtube.com/watch?v=fGTtcANTJvU`)
- **Tijdstip / Minuut:** oEmbed & samenvatting geverifieerd op 2026-12-09; exacte `mm:ss`-tijdcode nog te checken vóór promotie.
- **Concrete stappen & instellingen:** Eerst `16:9` / `9:16` en `5s` vastzetten, beweging testen op `720p`, korte gerichte motion prompt (2–3 zinnen) en pas definitieve take op `1080p` exporteren.
- **Relevantie voor Odi's 2D-stijl:** Voorkomt credit-verspilling bij leden die voor het eerst een 2D-cover laten bewegen.
- **Status:** `concept / gecheckt`

### L-007 — Higgsfield Cinema Studio Overzicht: Elements, Lenskeuze & Multi-Model Keuze
- **Bron / Video:** *Master Higgsfield AI in 20 Minutes (Beginner Tutorial)* — Metics Media (`https://www.youtube.com/watch?v=3W1VhiKLNp4`)
- **Tijdstip / Minuut:** oEmbed & samenvatting geverifieerd op 2026-12-09; exacte `mm:ss`-tijdcode nog te checken vóór promotie.
- **Concrete stappen & instellingen:** Achtergrondstijl + karakter opslaan in *Cinema Studio Elements*, bewust kiezen tussen `24mm` (werelddiepte) en `85mm` (portretcompressie), en per shot het model kiezen dat 2D-contouren het strakst houdt.
- **Relevantie voor Odi's 2D-stijl:** Goede basis voor een nieuw hoofdstuk *Lens- & Modelkeuze voor 2D-Visualizers* in de volgende PDF-update.
- **Status:** `concept / gecheckt`

---

## 5. Koppeling met Folder 01 PDF's & Verplichte Zelfcontrole

- **PDF-generator in repo:** [scripts/generate-workflow-pdfs.mjs](../../scripts/generate-workflow-pdfs.mjs) (`npm run generate:workflow-pdfs`)
- **Verplichte zelfcontrole vóór oplevering:** [scripts/employee-engine-check.mjs](../../scripts/employee-engine-check.mjs) (`npm run verify:engine`) + [.agents/skills/odi-self-check-loop/SKILL.md](../../.agents/skills/odi-self-check-loop/SKILL.md)
- **Zelfcontrole-logboek:** [SELF_CHECK_LOG.md](./SELF_CHECK_LOG.md)
