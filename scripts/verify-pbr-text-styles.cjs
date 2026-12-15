const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const rootDir = path.join(__dirname, '..');
const cacheDir = path.join(rootDir, '.cache', 'pbr-verify');
const outDir = path.join(rootDir, 'test-output');

if (!fs.existsSync(cacheDir)) fs.mkdirSync(cacheDir, { recursive: true });
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

if (process.argv.includes('--electron-child')) {
  // Running inside Electron main process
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

    const surahFontPath = path.join(rootDir, 'public/Quran fonts/surah-name-v1.ttf');
    const surahFontB64 = fs.readFileSync(surahFontPath).toString('base64');

    const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@700;800;900&family=Hind+Siliguri:wght@700&family=Inter:wght@600;700;800&display=swap" rel="stylesheet">
<style>
  @font-face {
    font-family: 'surah-name-v1';
    src: url('data:font/truetype;charset=utf-8;base64,${surahFontB64}') format('truetype');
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
        const result = await win.webContents.executeJavaScript(`
          (async () => {
            const path = require('path');
            const fs = require('fs');
            const cacheDir = ${JSON.stringify(cacheDir)};
            const outDir = ${JSON.stringify(outDir)};

            const { TEXT_STYLE_PRESETS } = require(path.join(cacheDir, 'shared/thumbnail-types.js'));
            const { renderPbrTextLine } = require(path.join(cacheDir, 'renderer/components/thumbnail/text-pbr-renderer.js'));

            await Promise.race([
              Promise.allSettled([
                document.fonts.ready,
                document.fonts.load("100px 'surah-name-v1'"),
                document.fonts.load("700 84px 'Hind Siliguri'"),
                document.fonts.load("800 72px 'Cinzel'"),
                document.fonts.load("700 84px 'Noto Sans Bengali'"),
              ]),
              new Promise(r => setTimeout(r, 2000))
            ]);

            const canvas = document.getElementById('c');
            const ctx = canvas.getContext('2d');

            function drawStudioBg(w, h) {
              const g = ctx.createLinearGradient(0, 0, w, h);
              g.addColorStop(0, '#040608');
              g.addColorStop(0.55, '#090d10');
              g.addColorStop(1, '#12181c');
              ctx.fillStyle = g;
              ctx.fillRect(0, 0, w, h);

              const rad = ctx.createRadialGradient(w * 0.35, h * 0.45, 40, w * 0.35, h * 0.45, w * 0.65);
              rad.addColorStop(0, 'rgba(245, 158, 11, 0.08)');
              rad.addColorStop(0.6, 'rgba(16, 185, 129, 0.03)');
              rad.addColorStop(1, 'rgba(0, 0, 0, 0.55)');
              ctx.fillStyle = rad;
              ctx.fillRect(0, 0, w, h);
            }

            function drawReciterFooter(x, y) {
              ctx.save();
              ctx.fillStyle = '#10B981';
              ctx.fillRect(x, y - 34, 86, 3);
              ctx.beginPath();
              ctx.arc(x + 8, y, 7, 0, Math.PI * 2);
              ctx.fill();

              ctx.font = "600 26px 'Hind Siliguri', 'Noto Sans Bengali', 'Inter', sans-serif";
              ctx.fillStyle = 'rgba(248, 250, 252, 0.94)';
              ctx.textAlign = 'left';
              ctx.textBaseline = 'middle';
              ctx.shadowColor = 'rgba(0,0,0,0.85)';
              ctx.shadowBlur = 8;
              ctx.fillText('মিশারি রাশিদ আল-আফাসি  |  Mishari Rashid Alafasy', x + 28, y);
              ctx.restore();
            }

            function renderSingleCard(presetId, filename) {
              const preset = TEXT_STYLE_PRESETS.find(p => p.id === presetId);
              if (!preset) return null;
              canvas.width = 1280;
              canvas.height = 720;
              drawStudioBg(1280, 720);

              const t0 = performance.now();
              // 1. Arabic Surah Calligraphy Crest
              ctx.save();
              ctx.font = "86px 'surah-name-v1', sans-serif";
              ctx.textAlign = 'left';
              ctx.textBaseline = 'middle';
              renderPbrTextLine(ctx, 'surah010', 92, 162, 86, { ...preset.style, bevelWidth: Math.min(preset.style.bevelWidth ?? 0.085, 0.062) });
              ctx.restore();

              // 2. Bengali Title
              ctx.save();
              ctx.font = "800 88px 'Hind Siliguri', 'Noto Sans Bengali', sans-serif";
              ctx.textAlign = 'left';
              ctx.textBaseline = 'middle';
              renderPbrTextLine(ctx, 'সূরা: আর-রাহমান', 84, 305, 88, preset.style);
              ctx.restore();

              // 3. English Title
              ctx.save();
              ctx.font = "800 72px 'Cinzel', 'Inter', sans-serif";
              ctx.textAlign = 'left';
              ctx.textBaseline = 'middle';
              renderPbrTextLine(ctx, 'Surah Ar-Rahman', 84, 422, 72, preset.style);
              ctx.restore();

              const elapsed = Math.round(performance.now() - t0);

              drawReciterFooter(86, 535);

              // Style label badge top-right
              ctx.save();
              ctx.font = "700 18px 'Inter', sans-serif";
              ctx.fillStyle = 'rgba(255,255,255,0.45)';
              ctx.textAlign = 'right';
              ctx.fillText(preset.name + ' (' + elapsed + 'ms)', 1240, 44);
              ctx.restore();

              const b64 = canvas.toDataURL('image/png').replace(/^data:image\\/png;base64,/, '');
              fs.writeFileSync(path.join(outDir, filename), Buffer.from(b64, 'base64'));
              return { id: presetId, ms: elapsed };
            }

            const targets = [
              ['liquid-gold-24k', 'pbr-gold.png'],
              ['3d-extruded-gold', 'pbr-3d-gold.png'],
              ['specular-chrome', 'pbr-chrome.png'],
              ['obsidian-gold-bevel', 'pbr-obsidian-gold.png'],
              ['carrara-marble-gold', 'pbr-marble-gold.png'],
              ['emerald-jade-foil', 'pbr-emerald-crystal.png'],
            ];

            const timings = [];
            for (const [id, fname] of targets) {
              timings.push(renderSingleCard(id, fname));
            }

            // Also render 4x2 Showcase Sheet (1920x1080)
            canvas.width = 1920;
            canvas.height = 1080;
            ctx.fillStyle = '#07090c';
            ctx.fillRect(0, 0, 1920, 1080);

            const showcaseIds = [
              'liquid-gold-24k',
              '3d-extruded-gold',
              'specular-chrome',
              'rose-gold-foil',
              'obsidian-gold-bevel',
              'carrara-marble-gold',
              'emerald-jade-foil',
              'royal-sapphire-foil',
            ];

            const cols = 2;
            const cellW = 940;
            const cellH = 252;
            showcaseIds.forEach((id, idx) => {
              const preset = TEXT_STYLE_PRESETS.find(p => p.id === id);
              if (!preset) return;
              const col = idx % cols;
              const row = Math.floor(idx / cols);
              const ox = 20 + col * 950;
              const oy = 20 + row * 265;

              ctx.save();
              ctx.fillStyle = '#0d1117';
              ctx.fillRect(ox, oy, cellW, cellH);
              ctx.strokeStyle = 'rgba(255,255,255,0.08)';
              ctx.strokeRect(ox, oy, cellW, cellH);

              ctx.font = "700 15px 'Inter', sans-serif";
              ctx.fillStyle = 'rgba(245, 158, 11, 0.85)';
              ctx.textAlign = 'left';
              ctx.textBaseline = 'top';
              ctx.fillText(preset.name.toUpperCase(), ox + 22, oy + 14);

              ctx.font = "800 58px 'Hind Siliguri', 'Noto Sans Bengali', sans-serif";
              ctx.textBaseline = 'middle';
              renderPbrTextLine(ctx, 'সূরা: আর-রাহমান', ox + 24, oy + 100, 58, preset.style);

              ctx.font = "800 46px 'Cinzel', 'Inter', sans-serif";
              renderPbrTextLine(ctx, 'Surah Ar-Rahman', ox + 24, oy + 185, 46, preset.style);

              ctx.font = "54px 'surah-name-v1', sans-serif";
              ctx.textAlign = 'right';
              renderPbrTextLine(ctx, 'surah010', ox + cellW - 28, oy + 135, 54, { ...preset.style, bevelWidth: Math.min(preset.style.bevelWidth ?? 0.085, 0.062) });
              ctx.restore();
            });

            const sheetB64 = canvas.toDataURL('image/png').replace(/^data:image\\/png;base64,/, '');
            fs.writeFileSync(path.join(outDir, 'pbr-styles-showcase.png'), Buffer.from(sheetB64, 'base64'));

            return { timings };
          })()
        `);

        console.log('PBR Render Timings:', JSON.stringify(result.timings));
        app.quit();
      } catch (err) {
        console.error('Render Error:', err);
        process.exit(1);
      }
    });
  });
} else {
  console.log('Compiling PBR renderer & types for headless Electron visual verification...');
  execSync(
    `npx tsc src/shared/thumbnail-types.ts src/renderer/components/thumbnail/text-pbr-renderer.ts --outDir "${cacheDir}" --module commonjs --target es2020 --skipLibCheck --moduleResolution node --esModuleInterop`,
    { cwd: rootDir, stdio: 'inherit' }
  );
  console.log('Launching headless Electron render...');
  execSync(`./node_modules/.bin/electron "${__filename}" --electron-child`, {
    cwd: rootDir,
    stdio: 'inherit',
  });
}
