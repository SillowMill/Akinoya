# Odi 2D Workflow & Pioneer Lounge — Self-Check Audit Log

Elke aanpassing aan **Folder 01 (`01_Production_Workflow`)**, een **Workflow PDF-verversing** (`public/assets/workflows/*.pdf`) of een **Pioneer Lounge productie-/visualizer-antwoord** doorloopt eerst de 5-staps zelfcontrole uit [.agents/skills/odi-self-check-loop/SKILL.md](../../.agents/skills/odi-self-check-loop/SKILL.md) en `npm run verify:engine`.

---

## Audit Template (Kopieer bij Elke Nieuwe Controle)

```markdown
### YYYY-MM-DD — [Korte titel van update of Lounge Q&A]
- **Scope & Beschermde Vault (Gate 1):** [PASS/FAIL] — Alleen Folder 01 / Playbook / Lounge geraakt; Folders 02–05 ongemoeid.
- **Stem van Odi & Zero Bot-taal (Gate 2):** [PASS/FAIL] — 0 vermeldingen van "AI-agent"/"bot".
- **2D Workflow-consistentie (Gate 3):** [PASS/FAIL] — Sluit aan op 2D-stijlkompas & actuele PDF-versies.
- **Bron-/Tijdcode-Receipts (Gate 4):** [PASS/FAIL] — Alle `actief in workflow`-lessen hebben geverifieerde URL + sectie/tijdcode; ongeverifieerde tijdscodes blijven `concept / gecheckt`.
- **Gevonden & Herstelde Zwakke Plekken (Gate 5):** [Geen / lijst met herstelde punten vóór oplevering]
- **Automatische Checks:** `npm run verify:engine` [PASS] · `npx tsc --noEmit` [PASS/N.V.T.] · `npm run build` [PASS/N.V.T.]
```

---

## Uitgevoerde Zelfcontroles

### 2026-12-09 — Inrichting Employee Engine Framework op Commit `e0a2bbe`
- **Scope & Beschermde Vault (Gate 1):** `PASS` — Alleen interne kennis-/regellaag (`AGENTS.md`, `.agents/skills/*`, `knowledge/2d-workflow/*`, `scripts/employee-engine-check.mjs`, `scripts/generate-workflow-pdfs.mjs`, `package.json`) ingericht. Folders 02 t/m 05 en live Pioneer Lounge-data zijn 100% ongemoeid.
- **Stem van Odi & Zero Bot-taal (Gate 2):** `PASS` — Alle publieke UI-bestanden, Pioneer Lounge-seeddata en alle 3 de Folder 01 PDF-streams bevatten 0 vermeldingen van `"AI-agent"`, `"bot"` of automatiseringstaal.
- **2D Workflow-consistentie (Gate 3):** `PASS` — Alle 3 actieve Folder 01 PDF's (`Master v2.4`, `Higgsfield 2D Playbook v1.2`, `Export & Loop Checklist v1.1`) komen overeen met de actieve lessen `L-001` t/m `L-003` in `lessons.json` en `PLAYBOOK.md`.
- **Bron-/Tijdcode-Receipts (Gate 4):** `PASS` — Officiële `higgsfield.ai`-documentatie en canonieke YouTube-URL's via redirect-resolutie en YouTube oEmbed geverifieerd. De 4 nieuw gescoute YouTube-tutorials (`L-004` t/m `L-007`) zijn bewust als `concept / gecheckt` gemarkeerd zolang minuut-niveau (`mm:ss`) frame-inspectie nog openstaat (geen verzonnen tijdscodes).
- **Gevonden & Herstelde Zwakke Plekken (Gate 5):** Tijdelijke Google-grounding redirect-URL's omgezet naar echte canonieke `higgsfield.ai`- en `youtube.com/watch?v=...`-URL's, en de PDF-generator verhuisd vanuit de tijdelijke scratch-map naar het reproduceerbare repo-script `scripts/generate-workflow-pdfs.mjs`.
- **Automatische Checks:** `npm run verify:engine` `PASS` · `npx tsc --noEmit` `PASS` · `npm run build` `PASS`.

### 2026-12-09 — Receipt-hercontrole L-001 & L-002 (Higgsfield officiële pagina's)
- **Gate 4:** Beide pagina's direct opgehaald (HTTP 200). L-001 bevat aantoonbaar *aspect ratio*, *720p/1080p*, *motion prompt* en *camera movement*. L-002 bevat de *Dolly*-presets en *Camera Controls*.
- **Herstelde zwakke plek:** "First/Last Frame" stond in L-002 maar werd niet op de camera-controls-pagina teruggevonden → verwijderd als receipt. De regel "motion intensity 20–30% lager" is gemarkeerd als Odi-studioregel (geen Higgsfield-instelling). Exacte paginatitels als `sourceTitle` vastgelegd.
- **Automatische checks:** `npm run verify:engine` PASS.

### 2026-12-09 — Tijdcode-inspectie L-004 t/m L-007 en PDF Master v2.5 / Playbook v1.3
- **Gate 4:** Hoofdstukken uit de YouTube-beschrijvingen (L-004, L-006, L-007) en de transcripten van alle 4 video's via de gewone YouTube-interface uitgelezen; elke tijdcode in de lessen komt uit die tekst. De directe transcript-download gaf een lege respons en is niet omzeild.
- **Herstelde zwakke plekken:** (1) L-007: lensmaten 24mm/85mm en de modelvergelijking Kling/WAN stonden niet in de video → verwijderd. (2) L-004: Higgsfield Elements zit niet in die video → verwijderd. (3) L-005: ping-pong-loops en stofoverlays stonden niet in de video → vervangen door wat er echt wordt getoond; video is gesponsord door Higgsfield, dat staat nu in de receipt. (4) L-006: "prompt van 2-3 zinnen" stond niet letterlijk in de video → verwijderd.
- **Ongetest, bewust zo gemarkeerd:** 12 fps voor handgetekend gevoel (Conor, 06:03) staat in de PDF als "nog niet door Odi getest".
- **Wijziging:** Master v2.4 → v2.5 en Playbook v1.2 → v1.3 (elk nu 3 pagina's); Folder 01 verwijst naar de nieuwe versies. Folders 02–05 ongemoeid.

### 2026-12-09 — Link-previews, overzichtsfilters en reply-concepten in de Pioneer Lounge
- **Gate 1:** Alleen Pioneer Lounge-bestanden en workspace-scripts aangepast; Folders 02–05 ongemoeid.
- **Gate 2:** Geen bot-/automatiseringstaal in de nieuwe UI-teksten ("NO REPLY YET", "Odi replied", filterlabels). Odi's reacties blijven `ODI · STUDIO FEEDBACK`; de interface toont ze niet als instant-reactie.
- **Link-previews:** Server haalt de preview één keer op bij het plaatsen (SSRF-guard: alleen http/https op poort 80/443, alleen publieke IP's, ook na elke redirect; 4 s timeout; 300 KB; HTML-only; YouTube en SoundCloud via oEmbed). Door leden aangeleverde preview-data wordt genegeerd. Lokaal getest: 127.0.0.1, localhost, ::1, 10.x, 169.254.169.254, vreemde poort en onbekend domein → allemaal "unavailable" zonder titel/afbeelding; `javascript:` → 400.
- **Reply-concepten:** `npm run lounge:draft` maakt een concept met context van de post; `check` blokkeert bot-taal, onbekende bronnen (L-nnn), tijdcodes die niet in de receipt staan en ongeteste dingen (zoals 12 fps) zonder "not yet tested". Er wordt niets gepubliceerd: Odi plaatst de tekst zelf.
- **Open punt:** de DNS-controle en de daadwerkelijke fetch zijn twee losse stappen (theoretisch DNS-rebinding mogelijk); risico is beperkt omdat de uitkomst alleen titel/omschrijving/afbeelding-URL is.

### 2026-12-09 — Eén dossier-PDF en één download-widget in Folder 01
- **Gate 1:** Alleen Folder 01, de PDF-generator, het dossier-cover en tekstverwijzingen naar "PDFs" aangepast; Folders 02–05 ongemoeid.
- **Gate 2/4:** De PDF bevat geen YouTube-tijdcodes, creator-namen of bot-taal: de generator controleert dat bij elke run en stopt anders. Alle bron-receipts blijven alleen in `lessons.json` en dit playbook.
- **Gate 3:** Eén PDF (`Sillow_Mill_2D_Production_Workflow.pdf`, v3.0, 6 pagina's); `verify:engine` eist nu precies één PDF in `public/assets/workflows/`. Pagina-overflow wordt in de generator gecontroleerd.
- **Eigen-projecten-regel:** 12 fps staat in het dossier als "not yet tested by me"; camera- en Higgsfield-punten zijn geformuleerd als eigen werkwijze of startpunt, zonder tests te claimen die niet zijn gedaan.

### 2026-12-09 — Mobile app-polish Community Hub (390 px)
- **Gate 1:** Alleen de Community Hub-shell (header + onderste balk-ruimte) aangepast; Folders 02–05 en alle inhoud ongemoeid.
- **Oorzaak overlap:** het venster scrolt in de hub niet, maar de banner erboven maakte de hub 72 px te hoog, waardoor de onderkant buiten beeld viel en de vaste onderste balk echte inhoud afdekte. De hub is nu exact zo hoog als de ruimte onder de banner (gemeten), en de balk heeft een eigen strook.
- **Header:** twee regels (kicker + sectienaam) in plaats van één afgekapte titel; op mobiel korte sectienamen, vanaf tablet de volledige naam. Geen `…`, geen overlap met de knoppen.
- **Gemeten:** 390x844 onderkant hub = bovenkant balk (771), Unlock the Vault klikbaar boven de balk, geen horizontale overflow; ook 768x1024 en 1440x900 correct.


### 2026-12-09 — Mobiele swipe fade-hint & diagnose/afvang `user_dossiers` 404
- **Gate 1:** Alleen `src/components/CommunityHub.tsx` (mobiele onderste swipe-balk fade-hint) en `src/data/contest.ts` (veilige client-guard voor ontbrekende `public.user_dossiers` tabel) aangepast; Folders 02–05 ongemoeid, geen database-wijzigingen uitgevoerd.
- **Gate 2:** Geen bot-/automatiseringstaal toegevoegd; puur visuele fade-hint (`aria-hidden`, `pointer-events-none`) en technische client-guard.
- **Diagnose `user_dossiers` 404:** Live PostgREST gaf `HTTP 404` / `PGRST205` (`Could not find the table 'public.user_dossiers' in the schema cache`) omdat `supabase/migrations/20261013_user_dossiers_one_shot.sql` nog niet op de remote Supabase-database is uitgevoerd. Omdat `/api/dossier/submissions`, `/api/dossier/votes` en `/api/dossier/mine` de actuele werelden al serveren, zijn directe browser-aanroepen op `user_dossiers` in `src/data/contest.ts` opt-in gemaakt (`VITE_ENABLE_SUPABASE_USER_DOSSIERS=true`) met automatische sessie-afvang bij `PGRST205`/`42P01`/`404`.
- **Automatische checks:** `npm run verify:engine` PASS · `npx tsc --noEmit` PASS · `npm run build` PASS.


### 2026-12-10 — Pioneer Lounge v2.5 2-rijen filter- & zoekbalk
- **Gate 1:** Alleen `src/components/PioneerLounge.tsx` aangepast; `DriveFolderVault.tsx` en alle Vault-mappen (01–05) zijn 100% ongemoeid gebleven.
- **Gate 2:** Geen bot-/automatiseringstaal; alle labels (`All`, `Production Q&A`, `Work Feedback`, `Topic: All`, `Status: All`, `Needs Reply`, `Odi Replied`, `With Link / Media`, `Newest first`, `Oldest first`, `Reset`) zijn strak en natuurlijk geformuleerd.
- **UI-opschoning:** 4 gestapelde filterrijen + geneste doos vervangen door 2 strakke rijen (3 primaire tabs met zero-count hygiëne + één horizontale zoek- en dropdown-toolbar met conditionele `Reset`).
- **Automatische checks:** `npm run verify:engine` PASS · `npx tsc --noEmit` PASS · `npm run build` PASS.


### 2026-12-10 — Pioneer Lounge v2.7 Traction, Chat Blur Gate, Safe-Link Scanner & #news Feed
- **Gate 1:** Alleen Pioneer Lounge-bestanden (`src/components/PioneerLounge.tsx`, `src/data/pioneerVault.ts`, `src/data/pioneerNewsFeed.ts`, `src/server/safeLinkScanner.ts`, `src/server/pioneerLoungeService.ts`, `src/server/apiRouter.ts`, `data/pioneer_lounge_store.json`) aangepast; `DriveFolderVault.tsx` en alle Vault-mappen (01–05) zijn 100% ongemoeid gebleven.
- **Gate 2:** Geen verboden bot/AI-agent/chatbot-taal; alle community-posts en Odi-antwoorden klinken authentiek vanuit Odi Selis en Pioneer Members (geen self-replies meer).
- **Beveiliging & Toegang:** Niet-leden zien Live Pioneer Chat geblurd achter de Äkinoya unlock-kaart met `#news` vergrendeld (en server-side gestript uit `/api/lounge/state`), terwijl de Q&A Wall publiek read-only doorzoekbaar/filterbaar is met behoud van de 2-rijen filterbalk uit `9f1a8a5`. Links in chat worden zowel client- als server-side gescand via `/api/scan-link` (alleen `https://`, blokkeert executabels/archieven/shorteners/privé-IP's + optionele Safe Browsing / VirusTotal-integratie).
- **Automatische checks:** `npm run verify:engine` PASS · `npx tsc --noEmit` PASS · `npm run build` PASS.


### 2026-12-10 — Folder 04 (`04_Unreleased_Music`) v2.8: 2 Stream-Only Tracks & Hardened Anti-Scrape Security
- **Gate 1:** Op expliciet verzoek van Odi uitsluitend Folder 04 in `src/components/DriveFolderVault.tsx`, de server-side streambeveiliging (`src/server/vaultAudioService.ts`, `src/server/apiRouter.ts`), `public/robots.txt` en `vercel.json` aangepast. `PioneerLounge.tsx`, Vault Folders 01, 02, 03 en 05, `public/audio/*` en `public/assets/Bingaa*` zijn 100% ongemoeid gebleven.
- **Gate 2:** Geen verboden bot/AI-agent/chatbot-taal in user-facing UI-bestanden; crawler-UA-regels staan uitsluitend server-side en in `public/robots.txt`.
- **Stream-Only & Beveiliging:** Folder 04 teruggebracht naar 2 exclusieve stream-only tracks zonder enige downloadknop of directe audiobestand-link in de client-bundle. Niet-leden ontvangen uitsluitend server-side geredigeerde placeholders (`Track 01 · Locked`, `Track 02 · Locked`). Actieve leden streamen via 30s sessie- en UA-gebonden HMAC-SHA256 tokens (`POST /api/vault/stream-token` → `GET /api/vault/stream/:trackId`) met 512 KB `206 Partial Content`-chunks, `Content-Disposition: inline`, strikte anti-cache/noai-headers, same-origin checks, sliding-window rate limits en scraper-UA-blokkade (`403`).
- **Automatische checks:** `npm run verify:engine` PASS · `npx tsc --noEmit` PASS · `npm run build` PASS.


### 2026-12-10 — Universal Vault Anti-Scrape Download Gateway & Drop 01 (`"Don't Need"` Vocal Stems) v2.9
- **Gate 1:** Op expliciet verzoek van Odi `private_vault/` ingericht (`SillowTemplate.logicx.zip` verplaatst uit `public/`, `Dont_Need_Vocals.zip` gecomprimeerd vanuit 7 24-bit WAV-stems naar 39.6 MB met `unzip -t` OK), centrale manifest (`src/server/vaultAssetsManifest.ts`) en single-use ticket gateway (`src/server/vaultDownloadService.ts`, `src/server/apiRouter.ts`) toegevoegd, en Drop 01 + veilige downloadknoppen gekoppeld in `src/components/DriveFolderVault.tsx`. `PioneerLounge.tsx`, Folder 04 (2 stream-only tracks), Drops 02–04, `public/audio/*` en `public/assets/Bingaa*` zijn ongemoeid gebleven.
- **Gate 2:** Geen verboden bot/AI-agent/chatbot-taal in user-facing UI-bestanden.
- **Beveiliging:** Alle ZIP-downloadables staan buiten `public/` (`private_vault/`). Publieke probes op `/Dont_Need_Vocals.zip` en `/SillowTemplate.logicx.zip` zijn geblokkeerd (`404`/`403`, nul archiefbytes). `POST /api/vault/download-ticket` en `GET /api/vault/download/:assetId` vereisen actieve Pioneer Member/Founder-sessie (`403 MEMBERSHIP_REQUIRED`), same-origin, 30s single-use HMAC-ticket gebonden aan `{ assetId, userId, uaHash }`, rate limit (max. 4/10 min per lid & IP), scraper-UA-blokkade (`403`) en strikte `no-store`/`noai`/`same-origin` headers met auditlogging.
- **Automatische checks:** `npm run verify:engine` PASS · `npx tsc --noEmit` PASS · `npm run build` PASS.


### 2026-12-10 — Folder 04 (`04_Unreleased_Music`) v2.10: Echte Masters `"Right Now"` & `"One More Time"` (Stream-Only)
- **Gate 1:** Op expliciet verzoek van Odi de twee echte unreleased masters getranscodeerd naar 320 kbps AAC stream-masters in `private_vault/` (`unreleased_01_right_now.m4a` · 02:09 · 5.8 MB en `unreleased_02_one_more_time.m4a` · 02:29 · 87 BPM · 5.9 MB; totale `private_vault/`-grootte 133 MB, ruim onder Vercel's 250 MB-limiet), originele WAV-bestanden veilig geback-upt buiten de repo op `/Users/odi/Desktop/Sillow_Mill_Unreleased_WAV_Backups/`, en gekoppeld in `src/server/vaultAudioService.ts`. `PioneerLounge.tsx`, Drops 01–04 en alle overige Vault-mappen zijn ongemoeid gebleven.
- **Gate 2 & Zero-Leak:** Titels `"Right Now"` en `"One More Time"` komen nergens voor in `dist/assets/*.js` of in niet-ingelogde `/api/vault/unreleased`-responsen (blijven `Track 01 · Locked` en `Track 02 · Locked`). Actieve leden ontvangen exact `"Right Now"` (#1) en `"One More Time"` (#2) en streamen via 30s HMAC-tokens (`HTTP 206`, `Content-Disposition: inline`, `no-store`, `noai`, 0 downloads).
- **Automatische checks:** `npm run verify:engine` PASS · `npx tsc --noEmit` PASS · `npm run build` PASS.


### 2026-12-10 — Folder 04 (`04_Unreleased_Music`) v2.11: Volgordewissel, Lockscreen Media Session & 28s Fade-Out Preview
- **Gate 1:** Op expliciet verzoek van Odi uitsluitend Folder 04 (`src/server/vaultAudioService.ts`, `src/server/apiRouter.ts`, `src/components/DriveFolderVault.tsx`) en `private_vault/unreleased_01_preview_28s.m4a` (893 KB, exact 28.0s met vloeiende 2.5s fade-out) bijgewerkt. `PioneerLounge.tsx` en Drops 01–04 ongemoeid.
- **Volgorde & Beveiliging:** Track #1 (`unreleased-01`) = **`One More Time`** (`02:29 · 87 BPM`, met server-geclipte 28s guest-preview via `/api/vault/preview-token` → `/api/vault/preview/unreleased-01` met scope-scheiding zodat preview-tokens niet op `/api/vault/stream/*` werken); Track #2 (`unreleased-02`) = **`Right Now`** (`02:09 · Unreleased Master`, 100% Members-Only). Niet-leden zien geblurde geredigeerde titels (0 lekkage van echte titels in HTML/JS/API/lockscreen).
- **Mobile Lockscreen Playback:** Persistente native `<audio playsInline preload="metadata">` (nooit gepauzeerd op `visibilitychange`) + `navigator.mediaSession` metadata & `play`/`pause`/`stop`-handlers.
- **Automatische checks:** `npm run verify:engine` PASS · `npx tsc --noEmit` PASS · `npm run build` PASS.


### 2026-12-10 — Folder 04 (`04_Unreleased_Music`) v2.11 (3-Track Lineup): `"One More Time"`, `"Thought That I"` & `"Right Now"`
- **Gate 1:** Op expliciet verzoek van Odi `"Thought That I.wav"` getranscodeerd naar 320 kbps AAC (`private_vault/unreleased_thought_that_i.m4a`, 4.0 MB, `01:41 · 88 BPM`) + server-geclipte 16s fade-out preview (`private_vault/unreleased_02_preview_16s.m4a`, 513 KB, `16.0s` met 2.0s fade-out), originele WAV veilig geback-upt in `/Users/odi/Desktop/Sillow_Mill_Unreleased_WAV_Backups/`, en de 3-track lineup geactiveerd (`#1 One More Time` 28s preview, `#2 Thought That I` 16s preview, `#3 Right Now` 100% Members-Only). `PioneerLounge.tsx` en Drops 01–04 ongemoeid.
- **Zero-Leak & Lockscreen:** Alle 3 titels blijven voor niet-leden geblurd (`blur(5px)`) en server-side geredigeerd (`Track 01/02/03 · Locked`, lockscreen `Unreleased Preview #01/#02`), 0 titellekken in `dist/assets/*.js`, en `unreleased-03` retourneert `403` op elke preview-aanvraag.
- **Automatische checks:** `npm run verify:engine` PASS · `npx tsc --noEmit` PASS · `npm run build` PASS.


### 2026-12-10 — Pioneer Lounge: Kalendertijdstempels en datums verwijderd uit Chat & Q&A-threads
- **Gate 1:** Alleen `src/components/PioneerLounge.tsx` aangepast; `DriveFolderVault.tsx`, de 900px equal-height panelen, de vastgezette reply-dock en alle API-/scannerlogica zijn 100% ongemoeid gebleven.
- **Gate 2:** Geen bot-/automatiseringstaal; alle 4 weergaves van `formatRelativeTime(...)` verwijderd (Live Chat `#lounge`/`#visualizers-2d`/`#feedback`, `#news`-kaarten, Q&A-threadheaders en replies) met behoud van interne `createdAt`-sortering (`Newest first` / `Oldest first`).
- **Automatische checks:** `npm run verify:engine` PASS · `npx tsc --noEmit` PASS · `npm run build` PASS.


### 2026-12-10 — Folder 04 (`04_Unreleased_Music`) v2.13: Audio Playback Fix (28s & 16s Guest Previews + 60s Member Stream)
- **Gate 1:** Op expliciet verzoek van Odi uitsluitend `src/server/vaultAudioService.ts` en Folder 04 in `src/components/DriveFolderVault.tsx` bijgewerkt; `PioneerLounge.tsx` en Drops 01–04 ongemoeid.
- **Root Cause & Fix:** (1) 512 KB afkapping op `GET /api/vault/preview/:trackId` verwijderd — zonder `Range` levert de server nu `200 OK` met de volledige server-geclipte preview (`28s` / `16s`), met `Range` het exacte opgevraagde bereik (`206`), en voor volledige member-tracks `60s` HMAC-tokens met 2 MB chunks + suffix-range ondersteuning voor Safari/iOS `moov`-atoms. (2) React `src={activeStreamUrl}` re-render race op `<audio>` verwijderd en guest-previews omgezet naar fetch-to-Blob (`URL.createObjectURL` met nette `revokeObjectURL` cleanup en foutafhandeling zodat Play nooit vastloopt op `0:00`).
- **Automatische checks:** `npm run verify:engine` PASS · `npx tsc --noEmit` PASS · `npm run build` PASS.


### 2026-12-10 — Folder 04 (`04_Unreleased_Music`) v2.14: Volgordewissel #1 `"Thought That I"` (16s) & #2 `"One More Time"` (28s)
- **Gate 1:** Alleen `src/server/vaultAudioService.ts` en de Folder 04 trackslots in `src/components/DriveFolderVault.tsx` bijgewerkt; `PioneerLounge.tsx`, Drops 01–04 en alle v2.13 playback-/anti-scrape-regels ongemoeid.
- **Volgorde:** Track #1 (`unreleased-01`) = **`Thought That I`** (`01:41 · 88 BPM`, 16s preview, `14.0s → 16.0s` fade-out); Track #2 (`unreleased-02`) = **`One More Time`** (`02:29 · 87 BPM`, 28s preview, `25.5s → 28.0s` fade-out); Track #3 (`unreleased-03`) = **`Right Now`** (`02:09 · Unreleased Master`, 100% Members-Only `403`).
- **Automatische checks:** `npm run verify:engine` PASS · `npx tsc --noEmit` PASS · `npm run build` PASS.


### 2026-12-10 — Drive Asset Vault v2.15: Standaard 5-Folder Overzicht & Expliciete Folder-Persistentie bij Refresh
- **Gate 1:** Alleen navigatie-/folderstate in `src/components/DriveFolderVault.tsx` en `src/components/CommunityHub.tsx` aangepast; alle v2.9–v2.14 beveiliging, Folder 04 playback, Drops 01–04 en `PioneerLounge.tsx` zijn 100% ongemoeid gebleven.
- **Root Cause & Fix:** Verwijderd dat `CommunityHub` bij herladen van `/community#downloads` een verouderde `akinoya_hub_vault_folder` uit `sessionStorage` of fallback naar Folder 01 opende. Standaard state is nu altijd `null` (`EXCLUSIVE MEMBER FOLDERS (5)`). Pas bij een expliciete klik op een folder wordt `?folder=<slug>` in de URL (met behoud van `#downloads`) en `sessionStorage` gesynchroniseerd; klikken op `← Back to All 5 Folders`, de `Drive Asset Vault`-breadcrumb, `ALL 5 FOLDERS` of wisselen van tab wist `?folder=` en keert schoon terug naar het 5-mappenoverzicht.
- **Automatische checks:** `npm run verify:engine` PASS · `npx tsc --noEmit` PASS · `npm run build` PASS.


### 2026-12-10 — v3.0 Launch Hardening & 60fps Smoothness Polish
- **Gate 1 & Scope:** Productie-headers (`vercel.json`, `server.ts`, `src/server/apiRouter.ts`), `sourcemap: false` (`vite.config.ts`), Gate 6 build-artifact & secret guard (`scripts/employee-engine-check.mjs`), per-IP rate limits (`POST /api/auth/*` max 15/15m, Lounge writes max 20/min) en server-side XSS-sanitatie (`src/server/pioneerLoungeService.ts`, `src/server/apiRouter.ts`), plus 60fps UI-polish (schone lazy-splitting van `FreeWallpaperPackModal` via `src/utils/wallpaperModal.ts`, hoogte-gematchte dark skeletons in `src/components/CommunityHub.tsx`, hover/touch-prefetch van Folder 04 en expliciete afbeelding-dimensies + mobile-safe `backdrop-blur` in `src/components/DriveFolderVault.tsx` en `src/components/PioneerLounge.tsx`). Alle v2.9–v2.15 Vault/Audio/Lounge-garanties blijven 100% intact.
- **Gate 2 & Gate 6:** 0 verboden bot-/AI-agent-termen in user-facing UI, 0 `.map`-bestanden in `dist/assets/`, 0 server-secrets en 0 unreleased tracktitels in client-bundles.
- **Automatische checks:** `npm run build` PASS · `npx tsc --noEmit` PASS · `npm run verify:engine` (6-Gate) PASS.


### 2026-12-22 — Closed-Loop Community Question R&D, Studio Playbook Upgrade & Folder 01 Dossier v3.1
- **Scope & Beschermde Vault (Gate 1):** `PASS` — Alleen interne kennislaag (`knowledge/2d-workflow/PLAYBOOK.md`, `lessons.json`, `AUDIO_VOCAL_PLAYBOOK.md`, `CHARACTER_LOOP_PLAYBOOK.md`, `COMMUNITY_FAQ_SNIPPETS.md`, `SELF_CHECK_LOG.md`), PDF-generator (`scripts/generate-workflow-pdfs.mjs`), Folder 01 PDF + cover (`public/assets/workflows/Sillow_Mill_2D_Production_Workflow.pdf`, `src/assets/images/workflow_dossier_cover.png`) en Folder 01 versie-metadata (`v3.0` → `v3.1`) in `src/components/DriveFolderVault.tsx` aangepast. `PioneerLounge.tsx`, `WelcomeVisionPortal.tsx`, Folders 02–05, `private_vault/`, `public/audio/*` en `public/assets/Bingaa*` zijn 100% ongemoeid.
- **Stem van Odi & Zero Bot-taal (Gate 2):** `PASS` — 0 vermeldingen van bot/chatbot/AI-agent-taal en 0 VR-terminologie in user-facing UI, Folder 01 PDF v3.1 en `COMMUNITY_FAQ_SNIPPETS.md`.
- **2D Workflow-consistentie (Gate 3):** `PASS` — Dossier v3.1 (6 pagina's, 0 overflow, 0 creator-namen, 0 video-tijdcodes) aangevuld met exacte BPM-naar-frame loop-wiskunde (`(beats × 60) / BPM`, `100 BPM` = `2.4 s` = `72f @ 30fps`), dubbele eindframe trimmen (`N - 1`) en `faststart` MP4-export; `12 fps` blijft expliciet gemarkeerd als `"not yet tested by me"`.
- **Bron-/Tijdcode-Receipts (Gate 4):** `PASS` — 7 nieuwe 2025–2026 bronnen (`L-008` t/m `L-014`) geverifieerd via canonieke URL + YouTube oEmbed / publieke hoofdstukken / HTTP 200 officiële Higgsfield-docs en eerlijk als `concept / gecheckt` gelogd (niets ongetests gepromoveerd naar `actief in workflow`).
- **Question → YouTube Insight → Knowledge Update Log:**
  1. **Q1 (Sander V. — Baritone lead EQ, de-essing & reverb ducking in Folder 02)** → *Logic Pro 11 Sidechaining | #12 Dynamic Delay & Reverb Ducking* (MusicTechHelpGuy, 2025-09-19, `L-008`) → Nieuw [AUDIO_VOCAL_PLAYBOOK.md](./AUDIO_VOCAL_PLAYBOOK.md) §1 + [COMMUNITY_FAQ_SNIPPETS.md](./COMMUNITY_FAQ_SNIPPETS.md) FAQ 03.
  2. **Q2 (Nora D. — Harmony panning, stereo width & mono translation)** → *How to Mix Your Background Vocals in Logic Pro* (justin makes stuff, 2026-11-06, `L-009`) → [AUDIO_VOCAL_PLAYBOOK.md](./AUDIO_VOCAL_PLAYBOOK.md) §2 + [COMMUNITY_FAQ_SNIPPETS.md](./COMMUNITY_FAQ_SNIPPETS.md) FAQ 04.
  3. **Q3 (Sander V. / Week 01 Drop — Logic template prep & 24-bit stem export)** → *How To Prepare & Export Stems For Mixing | Logic Pro* (Flo of Music, 2026-11-07, hoofdstukken `00:45–14:29`, `L-010`) → [AUDIO_VOCAL_PLAYBOOK.md](./AUDIO_VOCAL_PLAYBOOK.md) §3 + [COMMUNITY_FAQ_SNIPPETS.md](./COMMUNITY_FAQ_SNIPPETS.md) FAQ 05.
  4. **Q4 (Mila K. — 2.4s & 4-bar BPM loop timing & wraparound cut fix)** → *How to Make PERFECT Seamless Loop VFX in DaVinci Resolve (Fix Veo 3.1's 8-Frame Glitch!) | AI VFX #1* (Rebro Broni, 2026-12-20, hoofdstukken `00:15`, `00:25`, `02:50`, `L-011`) + eigen BPM/frame-wiskunde (`L-003`) → [CHARACTER_LOOP_PLAYBOOK.md](./CHARACTER_LOOP_PLAYBOOK.md) §1, Dossier v3.1 §05 + FAQ 02.
  5. **Q5 (Tariq B. — 2D character locking & multi-angle line consistency)** → *How to Make Consistent AI Characters in Seedance 2.5* (Authority Edge, 2026-11-02, hoofdstukken `0:10–6:25`, `L-012`) & *How to Make Videos with Seedance 2.6* (Higgsfield Official Docs, HTTP 200 2026-12-22, `L-013`) → [CHARACTER_LOOP_PLAYBOOK.md](./CHARACTER_LOOP_PLAYBOOK.md) §2 + FAQ 01.
  6. **Q6 (Studio / Shorts — Nocturnal rim-light compositing & anti-banding faststart delivery)** → *How to Get Real Film Halation in DaVinci Resolve (No Plugins)* (Ben Farris, 2026-07-16, `L-014`) + Odi's `#040812` + `2–3%` grain & `faststart` baseline (`L-003`) → [CHARACTER_LOOP_PLAYBOOK.md](./CHARACTER_LOOP_PLAYBOOK.md) §3 + Dossier v3.1 §05.
  7. **Q7 (Welcome & Vision / QrSynthesisGate — *Create Your World* 4-step onboarding & studio services)** → Gesynchroniseerd op actuele 3-widget onboarding (`WelcomeVisionPortal.tsx`, `QrSynthesisGate.tsx`, `PlanetGeneratorChat.tsx`, `CreativeServicesPage.tsx`) zonder VR-terminologie → [COMMUNITY_FAQ_SNIPPETS.md](./COMMUNITY_FAQ_SNIPPETS.md) FAQ 06 & FAQ 07.
- **Automatische Checks:** `npm run generate:workflow-pdfs` PASS (6 pages, 0 overflow) · `npx tsc --noEmit` PASS · `npm run build` PASS · `npm run verify:engine` PASS (7/7 checks, 0 failures, 0 warnings).
