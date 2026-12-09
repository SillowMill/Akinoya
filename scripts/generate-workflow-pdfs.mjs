import fs from 'fs';
import path from 'path';

const OUT_DIR = path.resolve(process.cwd(), 'public/assets/workflows');
fs.mkdirSync(OUT_DIR, { recursive: true });

function pdfEscape(str) {
  return String(str)
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
    .replace(/[^\x20-\x7E]/g, (ch) => {
      const map = {
        'ä': 'a',
        'Ä': 'A',
        'ë': 'e',
        'é': 'e',
        '—': '-',
        '–': '-',
        '·': '-',
        '•': '*',
        '’': "'",
        '‘': "'",
        '“': '"',
        '”': '"',
        '€': 'EUR ',
        '→': '->',
      };
      return map[ch] ?? '';
    });
}

function wrapText(text, maxChars) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let cur = '';
  for (const w of words) {
    if (!cur) {
      cur = w;
    } else if ((cur + ' ' + w).length <= maxChars) {
      cur += ' ' + w;
    } else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

function buildPageStream(docMeta, pageData, pageNum, totalPages) {
  const ops = [];
  const W = 595.28;
  const H = 841.89;

  // Clean off-white reading background
  ops.push('0.985 0.988 0.994 rg');
  ops.push(`0 0 ${W.toFixed(2)} ${H.toFixed(2)} re f`);

  // Dark cinematic Sillow Mill top header band
  ops.push('0.035 0.055 0.11 rg');
  ops.push(`0 ${(H - 118).toFixed(2)} ${W.toFixed(2)} 118 re f`);

  // Cyan/Amber accent bar under header
  ops.push('0.18 0.78 0.95 rg');
  ops.push(`0 ${(H - 122).toFixed(2)} ${(W * 0.65).toFixed(2)} 4 re f`);
  ops.push('0.95 0.72 0.20 rg');
  ops.push(`${(W * 0.65).toFixed(2)} ${(H - 122).toFixed(2)} ${(W * 0.35).toFixed(2)} 4 re f`);

  // Header metadata tag
  ops.push('BT');
  ops.push('/F2 8.5 Tf');
  ops.push('0.45 0.88 0.98 rg');
  ops.push(`46 ${(H - 34).toFixed(2)} Td`);
  ops.push(`(${pdfEscape(`SILLOW MILL / AKINOYA  |  ${docMeta.folderTag}  |  ${docMeta.versionLabel}`)}) Tj`);
  ops.push('ET');

  // Header main title
  ops.push('BT');
  ops.push('/F2 19 Tf');
  ops.push('1 1 1 rg');
  ops.push(`46 ${(H - 64).toFixed(2)} Td`);
  ops.push(`(${pdfEscape(docMeta.title)}) Tj`);
  ops.push('ET');

  // Header subtitle / page heading
  ops.push('BT');
  ops.push('/F1 10.5 Tf');
  ops.push('0.82 0.87 0.94 rg');
  ops.push(`46 ${(H - 88).toFixed(2)} Td`);
  ops.push(`(${pdfEscape(pageData.heading)}) Tj`);
  ops.push('ET');

  // Author credit line
  ops.push('BT');
  ops.push('/F1 8.5 Tf');
  ops.push('0.96 0.80 0.38 rg');
  ops.push(`46 ${(H - 106).toFixed(2)} Td`);
  ops.push(`(${pdfEscape(`Written by Odi Selis (Sillow Mill)  -  Updated ${docMeta.updatedDate}`)}) Tj`);
  ops.push('ET');

  // Body content cursor
  let y = H - 156;

  for (const section of pageData.sections) {
    // Section label pill / bar
    ops.push('0.07 0.12 0.22 rg');
    ops.push(`46 ${(y - 4).toFixed(2)} 4 16 re f`);

    ops.push('BT');
    ops.push('/F2 12.5 Tf');
    ops.push('0.06 0.10 0.19 rg');
    ops.push(`58 ${y.toFixed(2)} Td`);
    ops.push(`(${pdfEscape(section.title)}) Tj`);
    ops.push('ET');
    y -= 20;

    if (section.intro) {
      for (const line of wrapText(section.intro, 86)) {
        ops.push('BT');
        ops.push('/F1 10 Tf');
        ops.push('0.18 0.22 0.30 rg');
        ops.push(`58 ${y.toFixed(2)} Td`);
        ops.push(`(${pdfEscape(line)}) Tj`);
        ops.push('ET');
        y -= 14.5;
      }
      y -= 4;
    }

    if (section.bullets) {
      for (const bullet of section.bullets) {
        const lines = wrapText(bullet, 81);
        lines.forEach((line, idx) => {
          if (idx === 0) {
            ops.push('0.10 0.58 0.78 rg');
            ops.push(`60 ${(y + 2).toFixed(2)} 4 4 re f`);
          }
          ops.push('BT');
          ops.push('/F1 9.8 Tf');
          ops.push('0.14 0.18 0.25 rg');
          ops.push(`72 ${y.toFixed(2)} Td`);
          ops.push(`(${pdfEscape(line)}) Tj`);
          ops.push('ET');
          y -= 14;
        });
        y -= 3;
      }
    }

    if (section.tipBox) {
      const tipLines = wrapText(section.tipBox, 80);
      const boxH = 22 + tipLines.length * 13.5;
      ops.push('0.93 0.96 0.99 rg');
      ops.push(`46 ${(y - boxH + 10).toFixed(2)} ${(W - 92).toFixed(2)} ${boxH.toFixed(2)} re f`);
      ops.push('0.14 0.65 0.85 rg');
      ops.push(`46 ${(y - boxH + 10).toFixed(2)} 3.5 ${boxH.toFixed(2)} re f`);

      let ty = y - 6;
      ops.push('BT');
      ops.push('/F2 9 Tf');
      ops.push('0.06 0.34 0.50 rg');
      ops.push(`58 ${ty.toFixed(2)} Td`);
      ops.push(`(${pdfEscape("ODI'S STUDIO NOTE")}) Tj`);
      ops.push('ET');
      ty -= 14;

      for (const line of tipLines) {
        ops.push('BT');
        ops.push('/F1 9.4 Tf');
        ops.push('0.14 0.20 0.28 rg');
        ops.push(`58 ${ty.toFixed(2)} Td`);
        ops.push(`(${pdfEscape(line)}) Tj`);
        ops.push('ET');
        ty -= 13.5;
      }
      y -= boxH + 8;
    }

    y -= 12;
  }

  if (y < 62) throw new Error(`Page ${pageNum} of ${docMeta.title} overflows (y=${y.toFixed(1)})`);

  // Footer rule & page counter
  ops.push('0.82 0.85 0.90 rg');
  ops.push(`46 52 ${(W - 92).toFixed(2)} 0.7 re f`);

  ops.push('BT');
  ops.push('/F1 8.5 Tf');
  ops.push('0.40 0.45 0.54 rg');
  ops.push('46 36 Td');
  ops.push(
    `(${pdfEscape(
      'Sillow Mill - Pioneer Membership Vault (Folder 01: 2D Production Workflow)  |  sillowmill.com/community/pioneer-lounge'
    )}) Tj`
  );
  ops.push('ET');

  ops.push('BT');
  ops.push('/F2 8.5 Tf');
  ops.push('0.20 0.25 0.34 rg');
  ops.push(`${(W - 96).toFixed(2)} 36 Td`);
  ops.push(`(${pdfEscape(`Page ${pageNum} of ${totalPages}`)}) Tj`);
  ops.push('ET');

  return ops.join('\n');
}

function buildPdfBuffer(doc) {
  const objects = [];
  const addObj = (body) => {
    objects.push(body);
    return objects.length;
  };

  // 1: Catalog (placeholder), 2: Pages (placeholder), 3: Font F1, 4: Font F2
  const catalogId = addObj('');
  const pagesId = addObj('');
  const fontRegularId = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  const fontBoldId = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>');

  const pageIds = [];
  const totalPages = doc.pages.length;

  doc.pages.forEach((pageData, i) => {
    const stream = buildPageStream(doc, pageData, i + 1, totalPages);
    const streamBytes = Buffer.byteLength(stream, 'utf8');
    const contentId = addObj(`<< /Length ${streamBytes} >>\nstream\n${stream}\nendstream`);
    const pageId = addObj(
      `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 595.28 841.89] ` +
        `/Resources << /Font << /F1 ${fontRegularId} 0 R /F2 ${fontBoldId} 0 R >> >> ` +
        `/Contents ${contentId} 0 R >>`
    );
    pageIds.push(pageId);
  });

  objects[catalogId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
  objects[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;

  let pdf = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';
  const offsets = [0];

  objects.forEach((obj, idx) => {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += `${idx + 1} 0 obj\n${obj}\nendobj\n`;
  });

  const xrefOffset = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }

  pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\n`;
  pdf += `startxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(pdf, 'utf8');
}

const DOCS = [
  {
    filename: 'Odi_2D_Production_Workflow_Master_v2.5.pdf',
    folderTag: 'FOLDER 01 - 2D PRODUCTION WORKFLOW',
    versionLabel: 'VERSION 2.5',
    updatedDate: 'December 2026',
    title: "Odi's 2D Production Workflow Master Guide",
    pages: [
      {
        heading: 'Part 1: Sillow Mill 2D Visual Direction & Keyframe Architecture',
        sections: [
          {
            title: '1. Why Every Akinoya Visual Starts in Pure 2D',
            intro:
              'Before touching motion or animation, I lock the graphic identity of every release in 2D. Strong silhouettes, controlled line weight, and deep twilight contrast keep the world unmistakable whether viewed on a phone screen or a 4K projection.',
            bullets: [
              'Silhouette First: Test every character and planet composition in high-contrast monochrome. If the focal shape reads clearly at 120px wide, it will hold up during motion.',
              'Locked Color Keys: Limit every scene to one deep nocturnal base (midnight navy or obsidian violet), one luminous highlight (bioluminescent cyan or warm amber), and one subtle accent.',
              'Consistent Line Economy: Keep outer contours crisp and slightly heavier than interior texture lines so 2D motion passes never melt into glossy 3D renders.',
            ],
          },
          {
            title: '2. My 5-Stage 2D Music Visualizer Pipeline',
            intro:
              'This is the exact sequence I use when building visualizers for Sillow Mill tracks and updating member templates inside Folder 01:',
            bullets: [
              'Stage 01 - Emotional & BPM Brief: Mark chorus drops, quiet breath bars, and tempo (e.g., 118-126 BPM) so every shot length divides cleanly into 4-bar or 8-bar visual phrases.',
              'Stage 02 - Master 2D Reference Plate: Paint or composite one clean hero frame at 4K (16:9) and a vertical composition anchor (9:16) with safe margins for lyrics and UI.',
              'Stage 03 - Motion Translation (Higgsfield & 2D Motion Passes): Drive subtle atmospheric movement from the anchor plate while locking camera physics and painterly shading.',
              'Stage 04 - 2D Re-Grounding & Layer Comp: Bring clips into After Effects or DaVinci Resolve, re-apply subtle 2D line overlays, gentle parallax dust, and cover-matched color grading.',
              'Stage 05 - Beat-Synced Loop & Export: Align micro-cuts and crossfades to the snare or atmospheric swell so the visualizer breathes naturally with the track.',
            ],
            tipBox:
              'Whenever a Pioneer asks a question in the Pioneer Lounge (#visualizers-2d) about style locking or looping, I test new variations in the studio and fold the clearest techniques right into the next version of this PDF.',
          },
        ],
      },
      {
        heading: 'Part 2: Translating Modern 2D-AI & Higgsfield Techniques Into Your Own 2D Style',
        sections: [
          {
            title: '3. Preventing "3D Drift" & Keeping Your Signature Look',
            intro:
              'Modern 2D-AI and Higgsfield motion tools are fast, but default settings often push artwork toward shiny 3D realism or over-active camera swings. Here is how I translate those tools into Sillow Mill 2D work:',
            bullets: [
              'Anchor With Clean Art: Feed a high-resolution, uncluttered 2D illustration as the start frame. Avoid muddy low-res sketches because the motion pass magnifies every edge artifact.',
              'Keep Camera Verbs Restrained: Use slow dolly-in, gentle vertical drift, or locked tripod with environmental motion (wind, floating spores, blinking light beacons) instead of fast orbits.',
              'Explicit Style Guardrails: Specify "flat cel-shaded 2D graphic novel aesthetic, hand-inked contours, matte painterly sky, no 3D gloss, no photoreal skin" in your motion brief.',
              'Re-Grade Back to Your Palette: Motion outputs shift saturation slightly. Apply a single master LUT or curves adjustment matched directly to your static cover art.',
            ],
          },
          {
            title: '4. Character Consistency Across Multiple Visualizer Shots',
            intro:
              'When your character or avatar appears across an entire release campaign, consistency builds immersion:',
            bullets: [
              'Build a 3-Angle Turnaround Sheet: Front neutral, three-quarter hero angle, and rear silhouette with exact outfit colors sampled in hex values.',
              'Keep Lighting Direction Constant: Pick one rim-light angle (for example, top-left cyan moon glow) across every shot in the sequence.',
              'Separate Atmosphere From Subject: Render moving rain, glowing fog, or starlight as separate 2D blend layers on top of the character shot so facial features stay rock-solid.',
            ],
            tipBox:
              'Want personal feedback on your 2D reference frame or motion clip? Upload a PNG frame or short MP4 (up to 4 MB) directly on the Pioneer Lounge Feedback Wall and tag it "Visualizer 2D" - I review uploads personally.',
          },
        ],
      },
      {
        heading: 'Part 3: Character Consistency & Reference Order (with source receipts)',
        sections: [
          {
            title: '5. Character Sheets First, Video Second',
            intro:
              'New in v2.5. These steps come from public tutorials I checked at the timecodes shown. Where I translate them to my own 2D style, I say so.',
            bullets: [
              'Make one character sheet per character before any video. Tutorial: Anthony Mediaz, "How to Create AI Anime Videos with Consistent Characters", 00:41-03:27 (two sheets, Nano Banana 2, format Auto, quality 1K).',
              'Sheet layout used by Creating with Conor, 03:13-03:45: outfit only on the left, view from behind in the middle, face close-up on the right, with a deliberately simple face.',
              'Lock fixed marks in the prompt, e.g. a patch that stays centred on the chest in every panel (Conor, 03:53-04:09).',
              'Tell the model which reference is which character: "reference picture one is ..., reference picture two is ..." (Anthony, 05:41-06:04).',
            ],
          },
          {
            title: '6. Reference Order & Camera Rules For Multi-Scene Work',
            bullets: [
              'Upload references in a fixed order: character sheets first, location third; keep the same order across scenes (Conor, 06:20 and 07:27-07:43).',
              'Leave the mood-board style image out of the video step so stray characters from it cannot appear (Conor, 06:28).',
              'Start each new scene from a different camera angle so cuts feel smooth, and keep characters from looking into the camera (Conor, 02:49).',
              'Conor asks for 12 frames per second for a hand-drawn feel (06:03). ODI STUDIO STATUS: not yet tested by me on a full release loop - try it on one clip first.',
            ],
            tipBox:
              'The video models mentioned here are the ones named in the tutorials. Menus and model names change often, so follow feature names, not button positions (Thanh Bui, 00:42).',
          },
        ],
      },
    ],
  },
  {
    filename: 'Odi_Higgsfield_2D_Visualizer_Playbook_v1.3.pdf',
    folderTag: 'FOLDER 01 - HIGGSFIELD 2D PLAYBOOK',
    versionLabel: 'VERSION 1.3',
    updatedDate: 'December 2026',
    title: 'Higgsfield to 2D Visualizer Playbook',
    pages: [
      {
        heading: 'Part 1: Preparing Plates & Selecting Clean Higgsfield Motion Presets',
        sections: [
          {
            title: '1. Plate Preparation Before Opening Higgsfield',
            intro:
              'Great 2D visualizer loops are won before you click generate. Treat your starting illustration like an animation layout board:',
            bullets: [
              'Resolution & Ratio: Export clean PNG plates at 2560x1440 (for 16:9 YouTube) or 1440x2560 (for 9:16 Reels/Canvas). Never upload heavily compressed JPEGs with banding in dark skies.',
              'Leave Breathing Room: Keep key character eyes and horizon focal points inside the central 70% frame so slow camera pushes never clip limbs or headwear.',
              'Design Clear Depth Planes: Include a dark foreground framing element, a crisp mid-ground subject, and a softly lit distant horizon or planet so parallax reads naturally.',
            ],
          },
          {
            title: '2. Odi-Tested Camera Moves That Respect 2D Linework',
            intro:
              'Not every cinematic camera preset works for 2D graphic-novel art. These four setups consistently deliver clean, musical motion:',
            bullets: [
              'Subtle Push-In (Low Intensity): Ideal for verses and intros. Keeps character faces locked while building anticipation into the pre-chorus.',
              'Locked Tripod + Living Environment: Camera stays still while coat fabric, hair, glowing spores, water ripples, or distant clouds move softly.',
              'Slow Horizon Drift (Pan Left/Right): Best for landscape world shots and planet vistas where architectural silhouettes stay rigid.',
              'Gentle Breathing Tilt: Works well on vertical 9:16 Spotify Canvas loops when paired with a soft 12-frame dissolve back to frame 1.',
            ],
            tipBox:
              'If outlines start shimmering or morphing during a motion pass, dial motion strength down by 20-30% and trim the clip to the cleanest 2.5 to 4 seconds — short, calm shots always feel more expensive than long wobbly ones.',
          },
        ],
      },
      {
        heading: 'Part 2: Seamless BPM Looping & Blending Into Your Release',
        sections: [
          {
            title: '3. The Invisible 4-Bar Seamless Loop Technique',
            intro:
              'Most listeners notice a hard jump cut immediately. Use this simple timeline trick in After Effects, Premiere, or CapCut to create hypnotic loops:',
            bullets: [
              'Calculate Exact Bar Duration: At 120 BPM, 1 beat = 0.5s, 1 bar = 2.0s, and a 4-bar loop = 8.0s (at 124 BPM, 4 bars = 7.74s).',
              'Split-and-Swap Crossfade: Cut your clip in half. Move the second half to the start, put the first half after it, and place a 12-to-18 frame opacity crossfade across the middle seam.',
              'Mask Over Moving Dust/Light: Add a continuous 2D particle or subtle analog grain layer spanning the full 8 seconds above the seam so the eye never detects the dissolve.',
            ],
          },
          {
            title: '4. Turning One Visualizer Into a Full Release Campaign',
            intro:
              'Once your main 2D hero loop is polished, export four campaign-ready pieces from the exact same project file:',
            bullets: [
              'Full-Track YouTube Visualizer (16:9, 4K) with subtle dynamic glow pulsing gently to your sub-bass or kick sidechain.',
              'Spotify Canvas (9:16, 6-8 seconds seamless loop, muted, high contrast silhouette).',
              'TikTok / Instagram Reels Teaser (9:16, 15-30 seconds with clean bottom/right safe zones for captions and buttons).',
              'Pioneer Lounge WIP Post: Drop your test loop or reference frame in #visualizers-2d for direct studio notes before release day.',
            ],
          },
        ],
      },
      {
        heading: 'Part 3: Test-Then-Final Loop & Cinema Studio Elements (with source receipts)',
        sections: [
          {
            title: '5. Cheap Test, One Change, Then Final Render',
            intro:
              'New in v1.3. Sources are public tutorials checked at the timecodes shown.',
            bullets: [
              'First test at low resolution: 10 seconds at 720p (Thanh Bui, 01:32-01:41) or 480p in Cinema Studio (Metics Media, 18:19).',
              'If the move is wrong, change only one thing, e.g. a very slow push-in across the full length (Thanh Bui, 03:35-03:45).',
              'Then render the final at 1080p if available and review it again, because it can differ from the test (Thanh Bui, 03:53-04:05). In Cinema Studio you can use Edit > Upscale > 1080p (Metics Media, 18:58-19:16).',
              'Avoid combining orbit, pan, zoom and push in one prompt, and remember prompts do not guarantee exact movement (Thanh Bui, 02:31-02:41).',
              'Read the credit cost before each generate, and play the saved file locally; keep reference and prompt next to it (Thanh Bui, 02:48-02:56 and 04:05-04:21).',
            ],
          },
          {
            title: '6. Reusable Elements (Cinema Studio)',
            bullets: [
              'Create a project, then save a Character, a Location and a Prop as Elements (Metics Media, 11:42-16:15).',
              'In the prompt type @ to pull each Element in, so the model knows who, where and what they hold (17:22-17:59).',
              'Genre, Style and Camera controls exist in Cinema Studio; the tutorial leaves them on Auto (16:33-16:45).',
            ],
            tipBox:
              'Only use images, faces and music you have the right to use (Thanh Bui, 04:40). One of the tutorials above is sponsored by Higgsfield (Conor, 00:24), so I only keep settings I can see on screen.',
          },
        ],
      },
    ],
  },
  {
    filename: 'Odi_Visualizer_Export_And_Loop_Checklist_v1.1.pdf',
    folderTag: 'FOLDER 01 - EXPORT & QC CHECKLIST',
    versionLabel: 'VERSION 1.1',
    updatedDate: 'December 2026',
    title: '2D Visualizer Export & Loop Checklist',
    pages: [
      {
        heading: 'Part 1: Exact Render Settings for YouTube, Spotify Canvas & Socials',
        sections: [
          {
            title: '1. Platform-Ready Master Export Specs',
            intro:
              'Use these verified Sillow Mill export settings so dark atmospheric 2D gradients stay rich and free of ugly compression blocks:',
            bullets: [
              'YouTube 4K Visualizer: 3840x2160 (16:9), 24 fps, H.264 / MP4 (or ProRes 422 Master), 45-60 Mbps VBR 2-pass, AAC 320 kbps 48 kHz stereo audio.',
              'Spotify Canvas: 1080x1920 (9:16), 24 fps, MP4 H.264, 3 to 8 seconds exact loop, no audio stream, no burned-in text or logos.',
              'Instagram Reels & TikTok: 1080x1920 (9:16), 24 or 30 fps, H.264 MP4 at 18-24 Mbps, keep focal art inside the middle 1080x1320 safe zone.',
              'Pioneer Lounge Quick Upload (Feedback): Compress short preview clips under 4 MB (720p MP4, 4-8 seconds) or export a crisp PNG hero frame for direct wall upload.',
            ],
          },
          {
            title: '2. Anti-Banding Secret for Dark Nocturnal 2D Art',
            intro:
              'Streaming platforms aggressively compress dark navy and purple skies. Two small steps protect your gradients:',
            bullets: [
              'Work in 16-bit color depth inside your compositor before final 8-bit MP4 delivery.',
              'Add 2% to 3% subtle monochrome film grain over the final master adjustment layer — this dithers dark gradients so YouTube and Instagram preserve smooth twilight transitions.',
              'Avoid pure #000000 crush unless intentional; lifting deepest shadows to #040812 keeps rich depth on OLED phone displays.',
            ],
            tipBox:
              'Always preview your final MP4 on your own phone at 50% screen brightness before publishing. If the character silhouette and atmosphere pop on mobile, your visualizer is release-ready.',
          },
        ],
      },
      {
        heading: 'Part 2: 5-Minute Pre-Release Quality Control Sign-Off',
        sections: [
          {
            title: '3. Final Studio Sign-Off Before Upload',
            intro:
              'Run through these six quick checks right before you schedule a music release or teaser:',
            bullets: [
              '[Check 1] Loop Seam Test: Watch the loop turn over 3 times with audio on — confirm zero visual stutter or pop at the seam.',
              '[Check 2] Palette Match: Place your static single/album cover next to frame 1 of the visualizer — highlights and shadows should feel like the same universe.',
              '[Check 3] Audio Loudness & Sync: Verify vocal transient alignment at 00:00 and confirm integrated loudness sits cleanly around -14 LUFS for streaming teasers.',
              '[Check 4] UI Safe Zones: Overlay a Reels/TikTok guide to make sure handles, icons, and captions never cover your title or character face.',
              '[Check 5] Thumbnail Frame: Pick one crisp, uncluttered still frame that reads clearly even at tiny feed size.',
              '[Check 6] Need a Second Pair of Eyes? Post your clip or question in the Pioneer Lounge (sillowmill.com/community/pioneer-lounge) — I check in to help Pioneers ship with confidence.',
            ],
          },
        ],
      },
    ],
  },
];

for (const doc of DOCS) {
  const buf = buildPdfBuffer(doc);
  const outPath = path.join(OUT_DIR, doc.filename);
  fs.writeFileSync(outPath, buf);
  console.log(`Generated ${doc.filename}: ${buf.length} bytes (${buf.toString('utf8', 0, 8)})`);
}
