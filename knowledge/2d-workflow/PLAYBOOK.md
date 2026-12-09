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

| ID | Onderwerp | Bron / Creator | Tijdstip / Sectie (Receipt) | Doel in dossier | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **L-001** | Higgsfield I2V Keyframe-Anchor & Motion Prompts | [Higgsfield Official Blog](https://higgsfield.ai/blog/photo-to-ai-video) | Gids direct opgehaald 2026-12-09 (aspect ratio, 720p/1080p, motion prompt) | `Dossier §04` | `actief in workflow` |
| **L-002** | Higgsfield Camera Motion Controls (Camera vs. Subject) | [Higgsfield Camera Controls](https://higgsfield.ai/camera-controls) | Preset-pagina (Dolly & Camera Controls) direct opgehaald 2026-12-09 | `Dossier §04` | `actief in workflow` |
| **L-003** | 2D Re-Grounding, 4-Bar BPM Loop & Anti-Banding Export | [Sillow Mill dossier v3.0](https://www.sillowmill.com/assets/workflows/Sillow_Mill_2D_Production_Workflow.pdf) | Dossier sectie 05 | `Dossier §05` | `actief in workflow` |
| **L-004** | Karakterbladen eerst, referentievolgorde | [Anthony Mediaz (YouTube)](https://www.youtube.com/watch?v=INZO_VI5Iv0) | 00:41-03:27, 05:41-06:04, 06:40-07:43 | `Dossier §03` | `actief in workflow` |
| **L-005** | Meerdere scenes: bladvolgorde, cameraregels, 12 fps-gevoel | [Creating with Conor (YouTube)](https://www.youtube.com/watch?v=xOCEMDqVd4I) | 02:49, 03:13-04:09, 06:03-06:28, 09:00-09:41 (gesponsord door Higgsfield) | `Dossier §03` | `actief in workflow` |
| **L-006** | Test klein, wijzig één ding, render final | [Thanh Bui Blog (YouTube)](https://www.youtube.com/watch?v=fGTtcANTJvU) | 01:32-01:41, 02:31-02:56, 03:35-04:21, 04:40 | `Dossier §04` | `actief in workflow` |
| **L-007** | Cinema Studio: projecten, Elements, @-verwijzingen | [Metics Media (YouTube)](https://www.youtube.com/watch?v=3W1VhiKLNp4) | 11:42-16:15, 16:25-17:59, 18:13-19:16 | `Dossier §04` | `actief in workflow` |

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
- **Bron:** Odi's Studio Baseline (`https://www.sillowmill.com/assets/workflows/Sillow_Mill_2D_Production_Workflow.pdf`)
- **Tijdstip / Sectie:** Dossier v3.0 sectie 05 (`receiptVerified: true`)
- **Concrete stappen & instellingen:**
  1. Split-and-swap op exacte 4-bar BPM-duur (bijv. `8.0s` op 120 BPM) met 12–18 frames crossfade in het midden.
  2. Compositing in 16-bit + 2–3% subtiele monochrome filmgrain over donkere achtergronden (`#040812`) tegen compressie-banding.
  3. Re-grade elke clip terug naar het kleurenpalet van de statische release-cover.
  4. Lever af in YouTube 4K (`3840×2160`, 24fps, 45–60 Mbps), Spotify Canvas (`1080×1920`, 3–8s zonder audio) en Reels/TikTok (`1080×1920`, 1080×1320 safe zone).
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

---

## 5. Koppeling met de Folder 01 dossier-PDF & Verplichte Zelfcontrole

Folder 01 bevat nog maar **één** PDF: `Sillow_Mill_2D_Production_Workflow.pdf` (dossier v3.0, 6 pagina's). De PDF bevat bewust **geen** YouTube-tijdcodes, creator-namen of interne logs; die blijven alleen in dit playbook en in `lessons.json`.

- **PDF-generator in repo:** [scripts/generate-workflow-pdfs.mjs](../../scripts/generate-workflow-pdfs.mjs) (`npm run generate:workflow-pdfs`, gebruikt Google Chrome, logo `src/assets/images/Sillowmilllogo.png`)
- **Verplichte zelfcontrole vóór oplevering:** [scripts/employee-engine-check.mjs](../../scripts/employee-engine-check.mjs) (`npm run verify:engine`) + [.agents/skills/odi-self-check-loop/SKILL.md](../../.agents/skills/odi-self-check-loop/SKILL.md)
- **Zelfcontrole-logboek:** [SELF_CHECK_LOG.md](./SELF_CHECK_LOG.md)
