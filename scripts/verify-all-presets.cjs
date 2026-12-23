const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const rootDir = path.join(__dirname, '..');
const cacheDir = path.join(rootDir, '.cache', 'preset-verify');
const outDir = path.join(rootDir, 'test-output', 'presets');

if (!fs.existsSync(cacheDir)) fs.mkdirSync(cacheDir, { recursive: true });
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

if (process.argv.includes('--electron-child')) {
  const { app, BrowserWindow } = require('electron');

  app.whenReady().then(async () => {
    const win = new BrowserWindow({
      width: 1400,
      height: 900,
      show: false,
      webPreferences: {
        nodeIntegration: true,
        contextIsolation: false,
        webSecurity: false,
      },
    });

    const readB64 = (relPath) => fs.readFileSync(path.join(rootDir, relPath)).toString('base64');
    const surahFontB64 = readB64('public/Quran fonts/surah-name-v1.ttf');
    const amiriFontB64 = readB64('public/Quran fonts/Amiri Regular.ttf');
    const lateefFontB64 = readB64('public/Quran fonts/Lateef Regular.ttf');
    const portraitB64 = readB64('reciter_images/mishari-rashid-alafasy.jpg');
    const portraitDataUrl = `data:image/jpeg;base64,${portraitB64}`;

    const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@700;800;900&family=Hind+Siliguri:wght@600;700&family=Inter:wght@500;600;700;800&family=Oswald:wght@600;700&family=Playfair+Display:wght@600;700&family=Tiro+Bangla:ital@0;1&display=swap" rel="stylesheet">
<style>
  @font-face {
    font-family: 'surah-name-v1';
    src: url('data:font/truetype;charset=utf-8;base64,${surahFontB64}') format('truetype');
    font-weight: 400;
  }
  @font-face {
    font-family: 'Amiri';
    src: url('data:font/truetype;charset=utf-8;base64,${amiriFontB64}') format('truetype');
    font-weight: 400;
  }
  @font-face {
    font-family: 'Lateef';
    src: url('data:font/truetype;charset=utf-8;base64,${lateefFontB64}') format('truetype');
    font-weight: 400;
  }
  body { background: #000; margin: 0; }
</style>
</head>
<body>
  <canvas id="c" width="1280" height="720"></canvas>
</body>
</html>`;

    win.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);

    win.webContents.on('did-finish-load', async () => {
      try {
        const report = await win.webContents.executeJavaScript(`
          (async () => {
            const path = require('path');
            const fs = require('fs');
            const cacheDir = ${JSON.stringify(cacheDir)};
            const outDir = ${JSON.stringify(outDir)};
            const portraitDataUrl = ${JSON.stringify(portraitDataUrl)};

            const {
              THUMBNAIL_PRESET_OPTIONS,
              DEFAULT_THUMBNAIL_CONFIG,
              resolveLegacyFinishToTextStyle,
              cloneTextStyleConfig,
            } = require(path.join(cacheDir, 'shared/thumbnail-types.js'));
            const { renderThumbnailToCanvas } = require(
              path.join(cacheDir, 'renderer/components/thumbnail/thumbnail-canvas-engine.js')
            );

            await Promise.race([
              Promise.allSettled([
                document.fonts.ready,
                document.fonts.load("100px 'surah-name-v1'"),
                document.fonts.load("400 48px 'Amiri'"),
                document.fonts.load("700 64px 'Hind Siliguri'"),
                document.fonts.load("700 64px 'Cinzel'"),
                document.fonts.load("700 64px 'Oswald'"),
                document.fonts.load("700 64px 'Playfair Display'"),
                document.fonts.load("700 32px 'Inter'"),
              ]),
              new Promise(r => setTimeout(r, 3500))
            ]);

            const videoConfig = {
              surahNumber: 55,
              fromAyah: 1,
              toAyah: 78,
              fps: 30,
              aspectRatio: '16:9',
              script: 'uthmani',
              primaryTranslationLang: 'Bengali',
              primaryTranslationFile: 'Taisirul_Quran.json.txt',
              channelHandle: '@QuranVideoStudio',
            };
            const reciterInfo = {
              name: 'Mishari Rashid Alafasy',
              style: 'Murattal',
              local_img: portraitDataUrl,
              img: portraitDataUrl,
            };
            const sampleAyahs = [
              {
                surah: 55,
                ayah: 13,
                words: [
                  { text: 'فَبِأَيِّ', isAyahEnd: false },
                  { text: 'آلَاءِ', isAyahEnd: false },
                  { text: 'رَبِّكُمَا', isAyahEnd: false },
                  { text: 'تُكَذِّبَانِ', isAyahEnd: false },
                ],
                primaryTranslation: 'অতএব তোমরা তোমাদের রবের কোন অনুগ্রহকে অস্বীকার করবে?',
                secondaryTranslation: 'So which of the favors of your Lord would you deny?',
              },
            ];

            function buildConfigFromPreset(preset) {
              const ar = preset.recommendedAspectRatio || '16:9';
              const w = ar === '9:16' ? 1080 : ar === '1:1' ? 1080 : 1280;
              const h = ar === '9:16' ? 1920 : ar === '1:1' ? 1080 : 720;
              return {
                ...DEFAULT_THUMBNAIL_CONFIG,
                aspectRatio: ar,
                width: w,
                height: h,
                preset: preset.id,
                layoutMode: preset.layoutMode,
                layerTransforms: {},
                customLayers: [],
                accentThemeColor: preset.accentColor,
                surahCalligraphyColor: preset.accentColor,
                showSurahCalligraphy: preset.showSurahCalligraphy ?? true,
                calligraphyMedallion: preset.calligraphyMedallion ?? true,
                hookTitleText: preset.hookTitle,
                hookTitleSubtitle: preset.hookSubtitle,
                hookTitleColor: preset.secondaryColor,
                hookTitleBgStyle: preset.hookTitleBgStyle ?? 'glass-card',
                // Force procedural offline rendering when preset bgType is gradient; otherwise use presetUrl
                bgType: preset.bgType ?? 'gradient',
                bgSceneStyle: preset.bgSceneStyle ?? 'mosque-bokeh',
                bgPresetUrl: preset.bgPresetUrl,
                bgGradientFrom: preset.bgGradientFrom ?? '#060a14',
                bgGradientTo: preset.bgGradientTo ?? '#141a2b',
                bgGradientAngle: preset.bgGradientAngle ?? 135,
                bgOverlayOpacity: preset.bgOverlayOpacity,
                bgOverlayColor: preset.bgOverlayColor,
                bgBlur: preset.bgBlur ?? 0,
                bgColorGrade: preset.bgColorGrade ?? 'natural',
                bgFilmGrain: preset.bgFilmGrain ?? 0,
                geometricLatticeOpacity: preset.geometricLatticeOpacity ?? 0,
                mushafBorderStyle: preset.mushafBorderStyle ?? 'none',
                showIslamicArchFrame: preset.showArchFrame,
                showArabesqueCorners: preset.showArabesqueCorners,
                showSunRays: preset.showSunRays,
                showGoldenSparks: preset.showGoldenSparks,
                badgeCustomText: preset.badgeText,
                goldGradientText: preset.goldGradientText,
                titleMetallicGold: preset.goldGradientText,
                titleMaterialFinish: preset.titleMaterialFinish ?? (preset.goldGradientText ? 'liquid-gold' : 'pure-white'),
                titleTextStyle: preset.titleTextStyle
                  ? cloneTextStyleConfig(preset.titleTextStyle)
                  : resolveLegacyFinishToTextStyle(preset.titleMaterialFinish ?? (preset.goldGradientText ? 'liquid-gold' : 'pure-white')),
                titleFontFamily: preset.titleFontFamily ?? 'Hind Siliguri',
                arabicFontFamily: preset.arabicFontFamily ?? 'Amiri',
                titleFontSizeMultiplier: preset.titleFontSizeMultiplier ?? 1.0,
                titleLetterSpacing: 0,
                reciterPortraitPosition: preset.reciterPortraitPosition ?? 'right',
                reciterPortraitFrameStyle: preset.reciterPortraitFrameStyle ?? 'feathered-bleed',
                reciterPortraitFeatherWidth: preset.reciterPortraitFeatherWidth ?? 0.38,
                reciterPortraitScale: preset.reciterPortraitScale ?? 1.15,
                reciterPortraitGlow: preset.reciterPortraitGlow ?? false,
                reciterPortraitWarmth: preset.reciterPortraitWarmth ?? 0,
                reciterPortraitRimColor: preset.reciterPortraitRimColor,
                titleLanguageMode: preset.titleLanguageMode ?? (preset.layoutMode === 'reciter-focus' ? 'bengali' : 'calligraphy-english'),
                showHookTitle: preset.showHookTitle !== undefined ? preset.showHookTitle : preset.layoutMode !== 'reciter-focus',
                activeBadge: preset.activeBadge ?? 'none',
                directionalShadowRamp: preset.directionalShadowRamp !== undefined ? preset.directionalShadowRamp : true,
                directionalShadowOpacity: preset.directionalShadowOpacity ?? 0.88,
                directionalShadowWidth: preset.directionalShadowWidth ?? 0.62,
                showReciterPortrait: preset.showReciterPortrait ?? (preset.layoutMode === 'reciter-focus'),
                showAyahQuote: preset.showAyahQuote ?? false,
                ayahQuoteStyle: preset.ayahQuoteStyle ?? 'glass-plaque',
                ayahQuoteShowTranslation: preset.ayahQuoteShowTranslation ?? true,
                showChannelLogo: preset.showChannelLogo ?? false,
                channelLogoPosition: preset.channelLogoPosition ?? 'top-left',
                glassStyle: preset.glassStyle ?? 'deep-glass',
                glassBlur: preset.glassBlur ?? 22,
                glassOpacity: preset.glassOpacity ?? 0.42,
                glassTintColor: preset.glassTintColor ?? preset.accentColor,
                glassBorderOpacity: preset.glassBorderOpacity ?? 0.55,
                glassCornerRadius: preset.glassCornerRadius ?? 20,
                glassGrainIntensity: preset.glassGrainIntensity ?? 0.35,
                glassHeroFrame: preset.glassHeroFrame ?? false,
                showCornerCalligraphyWatermark: preset.showCornerCalligraphyWatermark ?? false,
                cornerWatermarkOpacity: preset.cornerWatermarkOpacity ?? 0.14,
                showAyahRangeBadge: preset.layoutMode !== 'reciter-focus',
                showTranslationBadge: preset.layoutMode !== 'reciter-focus',
              };
            }

            const canvas = document.getElementById('c');
            const rendered = [];
            const filterArg = ${JSON.stringify(process.env.PRESET_FILTER || '')};
            const list = filterArg
              ? THUMBNAIL_PRESET_OPTIONS.filter(p => filterArg.split(',').includes(p.id))
              : THUMBNAIL_PRESET_OPTIONS;

            for (const preset of list) {
              const cfg = buildConfigFromPreset(preset);
              const warnings = [];
              const t0 = performance.now();
              const bounds = await renderThumbnailToCanvas(canvas, {
                config: cfg,
                videoConfig: { ...videoConfig, aspectRatio: cfg.aspectRatio },
                reciterInfo,
                ayahs: sampleAyahs,
                exportResolution: '720p',
                warningsOut: warnings,
                isExport: true,
              });
              const elapsed = Math.round(performance.now() - t0);
              const dataUrl = canvas.toDataURL('image/png');
              const b64 = dataUrl.replace(/^data:image\\/png;base64,/, '');
              const buf = Buffer.from(b64, 'base64');
              fs.writeFileSync(path.join(outDir, preset.id + '.png'), buf);

              // Check image brightness & bounds collisions
              const ctx = canvas.getContext('2d');
              const mid = ctx.getImageData(Math.round(canvas.width / 2), Math.round(canvas.height / 2), 1, 1).data;
              const edgeClipped = bounds.filter(b => b.x < -8 || b.y < -8 || b.x + b.width > cfg.width + 8 || b.y + b.height > cfg.height + 8).map(b => b.id);
              const ytStampZoneHits = cfg.aspectRatio === '16:9'
                ? bounds.filter(b => b.id !== 'reciter-portrait' && b.x + b.width > cfg.width - 235 && b.y + b.height > cfg.height - 115).map(b => b.id)
                : [];

              rendered.push({
                id: preset.id,
                name: preset.name,
                category: preset.category,
                layout: preset.layoutMode,
                glass: cfg.glassStyle,
                ratio: cfg.aspectRatio,
                w: canvas.width,
                h: canvas.height,
                kb: Math.round(buf.length / 1024),
                ms: elapsed,
                opaque: mid[3] === 255,
                warnings,
                edgeClipped,
                ytStampZoneHits,
                boundsCount: bounds.length,
                dataUrl,
              });
            }

            // Build compact 2x3 contact sheets (6 presets per sheet) so every preset can be visually inspected!
            const perSheet = 6;
            const sheets = [];
            for (let s = 0; s < rendered.length; s += perSheet) {
              const slice = rendered.slice(s, s + perSheet);
              const sheetCanvas = document.createElement('canvas');
              sheetCanvas.width = 1920;
              sheetCanvas.height = 1140;
              const sctx = sheetCanvas.getContext('2d');
              sctx.fillStyle = '#07090d';
              sctx.fillRect(0, 0, 1920, 1140);

              for (let i = 0; i < slice.length; i++) {
                const item = slice[i];
                const col = i % 3;
                const row = Math.floor(i / 3);
                const cellW = 616;
                const cellH = 346;
                const ox = 24 + col * 632;
                const oy = 24 + row * 556;

                sctx.fillStyle = '#111827';
                sctx.fillRect(ox - 2, oy - 2, cellW + 4, cellH + 4);

                const img = new Image();
                await new Promise(res => { img.onload = res; img.onerror = res; img.src = item.dataUrl; });
                const scale = Math.min(cellW / img.width, cellH / img.height);
                const dw = img.width * scale;
                const dh = img.height * scale;
                sctx.drawImage(img, ox + (cellW - dw) / 2, oy + (cellH - dh) / 2, dw, dh);

                // Label strip below
                sctx.fillStyle = '#F8FAFC';
                sctx.font = '700 18px Inter, sans-serif';
                sctx.fillText(item.name + '  [' + item.id + ']', ox, oy + cellH + 28);
                sctx.fillStyle = '#FBBF24';
                sctx.font = '600 14px Inter, sans-serif';
                sctx.fillText(item.layout + '  •  ' + item.glass + '  •  ' + item.ratio + '  •  ' + item.kb + 'KB  •  ' + item.ms + 'ms', ox, oy + cellH + 52);
                const issues = [];
                if (item.edgeClipped.length) issues.push('CLIP:' + item.edgeClipped.join(','));
                if (item.ytStampZoneHits.length) issues.push('STAMP:' + item.ytStampZoneHits.join(','));
                if (item.warnings.length) issues.push('WARN:' + item.warnings.length);
                sctx.fillStyle = issues.length ? '#F87171' : '#34D399';
                sctx.font = '700 13px monospace';
                sctx.fillText(issues.length ? '⚠ ' + issues.join(' | ') : '✓ OK (0 warnings, 0 clip, 0 stamp)', ox, oy + cellH + 74);
              }

              const sheetName = 'sheet-' + (Math.floor(s / perSheet) + 1) + '.png';
              const sheetB64 = sheetCanvas.toDataURL('image/png').replace(/^data:image\\/png;base64,/, '');
              fs.writeFileSync(path.join(outDir, sheetName), Buffer.from(sheetB64, 'base64'));
              sheets.push(sheetName);
            }

            return {
              total: rendered.length,
              sheets,
              summary: rendered.map(({ dataUrl, ...rest }) => rest),
            };
          })()
        `);

        console.log(`\n📊 Rendered ${report.total} presets across ${report.sheets.length} contact sheet(s):`);
        for (const r of report.summary) {
          const flags = [];
          if (r.edgeClipped.length) flags.push(`CLIP(${r.edgeClipped.join(',')})`);
          if (r.ytStampZoneHits.length) flags.push(`STAMP(${r.ytStampZoneHits.join(',')})`);
          if (r.warnings.length) flags.push(`WARN(${r.warnings.join('; ')})`);
          const icon = flags.length ? '⚠️' : '✅';
          console.log(`${icon} ${r.id.padEnd(28)} ${r.layout.padEnd(18)} ${r.glass.padEnd(14)} ${String(r.kb).padStart(4)}KB ${String(r.ms).padStart(4)}ms ${flags.join(' ')}`);
        }
        console.log(`\nContact sheets saved to: ${outDir}`);
        app.quit();
      } catch (err) {
        console.error('❌ Preset Verification Error:', err);
        process.exit(1);
      }
    });
  });
} else {
  console.log('🔨 Compiling Thumbnail Engine & dependencies for real Electron render verification...');
  const filesToCompile = [
    'src/shared/thumbnail-types.ts',
    'src/shared/visual-effects-utils.ts',
    'src/shared/surahs.ts',
    'src/shared/surah-localization.ts',
    'src/shared/youtube-seo-generator.ts',
    'src/shared/quran-seo-knowledge.ts',
    'src/shared/media-url.ts',
    'src/shared/types.ts',
    'src/shared/constants.ts',
    'src/renderer/components/thumbnail/text-pbr-renderer.ts',
    'src/renderer/components/thumbnail/glass-blur-renderer.ts',
    'src/renderer/components/thumbnail/thumbnail-canvas-engine.ts',
  ];
  execSync(
    `npx tsc ${filesToCompile.join(' ')} --outDir "${cacheDir}" --module commonjs --target es2020 --skipLibCheck --moduleResolution node --resolveJsonModule --esModuleInterop`,
    { cwd: rootDir, stdio: 'inherit' }
  );
  // Copy JSON localization data if needed by surah-localization.js
  const srcData = path.join(rootDir, 'src/shared/data');
  const dstData = path.join(cacheDir, 'shared/data');
  if (fs.existsSync(srcData)) {
    fs.mkdirSync(dstData, { recursive: true });
    for (const f of fs.readdirSync(srcData)) {
      fs.copyFileSync(path.join(srcData, f), path.join(dstData, f));
    }
  }
  console.log('🚀 Launching headless Electron to render EVERY preset...');
  execSync(`./node_modules/.bin/electron "${__filename}" --electron-child`, {
    cwd: rootDir,
    stdio: 'inherit',
  });
}
