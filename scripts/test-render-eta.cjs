const path = require('path');
const fs = require('fs');
const { execSync } = require('child_process');

console.log('🧪 Running Render ETA Estimator & Encoding Status Test Suite...\n');

let passed = 0;
let total = 0;

function assert(condition, testName) {
  total++;
  if (condition) {
    console.log(`  ✅ [PASS] ${testName}`);
    passed++;
  } else {
    console.error(`  ❌ [FAIL] ${testName}`);
    process.exitCode = 1;
  }
}

function pctErr(estimated, actual) {
  if (actual <= 0) return 0;
  return Math.abs(estimated - actual) / actual;
}

(async () => {
  const testCacheDir = path.join(__dirname, '..', '.cache', 'test-render-eta');
  if (fs.existsSync(testCacheDir)) {
    fs.rmSync(testCacheDir, { recursive: true, force: true });
  }
  fs.mkdirSync(testCacheDir, { recursive: true });

  const transpiledDir = path.join(testCacheDir, 'transpiled');
  execSync(
    `npx tsc src/shared/render-eta-estimator.ts src/shared/foreground-frame-planner.ts --rootDir src --outDir "${transpiledDir}" --module commonjs --target es2020 --skipLibCheck --moduleResolution node --resolveJsonModule --esModuleInterop`,
    { stdio: 'inherit' }
  );

  const {
    RenderEtaEstimator,
    estimateConcatRemainingMs,
  } = require(path.join(transpiledDir, 'shared', 'render-eta-estimator.js'));
  const {
    planChunkForegroundFrames,
    computeChunkUniqueFrameCounts,
  } = require(path.join(transpiledDir, 'shared', 'foreground-frame-planner.js'));

  // ==========================================
  // Test Group 1: Exactness & Speed of computeChunkUniqueFrameCounts
  // ==========================================
  console.log('--- Test Group 1: computeChunkUniqueFrameCounts Exactness & Speed ---');

  const baseConfig = {
    fps: 30,
    aspectRatio: '16:9',
    enableIntroVideo: true,
    introMode: 'branded-graphic',
    introVideoDurationSeconds: 4,
    introTransition: 'dip-black',
    enableSurahTitleCard: true,
    titleCardDurationSeconds: 3.5,
    titleCardTransition: 'dip-black',
    enableOutroVideo: true,
    outroMode: 'branded-graphic',
    outroVideoDurationSeconds: 4.5,
    showWaveform: false,
    showBranding: false,
    ambientEffect: 'none',
    bgBreathPulse: false,
    readingProgressBar: 'none',
    arabicSurfaceEffect: 'none',
    animationIn: 'float-up',
    animationOut: 'fade',
    animationDurationFrames: 18,
    staggerSubtitles: true,
    preambleAnimationStyle: 'calligraphy-reveal',
    arabicPauseBridgeMs: 650,
    arabicHighlightTransitionMs: 110,
    chunkTransition: 'fade',
    showPrimaryTranslation: true,
    backgroundClips: [],
  };

  const makeAyah = (ayahNum, durSec, wordCount) => {
    const words = [];
    const segments = [];
    const segMs = (durSec * 1000) / wordCount;
    for (let w = 1; w <= wordCount; w++) {
      words.push({
        id: ayahNum * 100 + w,
        location: `5:${ayahNum}:${w}`,
        surah: 5,
        ayah: ayahNum,
        word: w,
        text: `كلمة${w}`,
      });
      segments.push({
        wordIndex: w,
        startMs: Math.round((w - 1) * segMs + 50),
        endMs: Math.round(w * segMs - 50),
      });
    }
    return {
      surah: 5,
      ayah: ayahNum,
      surahNameArabic: 'المائدة',
      surahNameTransliterated: "Al-Ma'idah",
      words,
      audioUrl: '',
      durationInFrames: Math.round(durSec * 30),
      segments,
    };
  };

  const sampleAyahs = [
    {
      surah: 5,
      ayah: -1,
      preambleType: 'taawwudh',
      surahNameArabic: 'المائدة',
      surahNameTransliterated: "Al-Ma'idah",
      words: [],
      audioUrl: '',
      durationInFrames: 120,
      segments: [],
    },
    makeAyah(1, 14, 6),
    makeAyah(2, 18, 8),
    {
      surah: 5,
      ayah: 0,
      isInterstitial: true,
      interstitialTitle: 'Pause',
      surahNameArabic: 'المائدة',
      surahNameTransliterated: "Al-Ma'idah",
      words: [],
      audioUrl: '',
      durationInFrames: 90,
      segments: [],
    },
    makeAyah(3, 15, 7),
  ];

  const totalSampleFrames =
    120 + 105 + sampleAyahs.reduce((s, a) => s + a.durationInFrames, 0) + 135;
  const sampleChunks = [];
  for (let start = 0; start < totalSampleFrames; start += 450) {
    sampleChunks.push({
      startFrame: start,
      endFrame: Math.min(totalSampleFrames - 1, start + 449),
    });
  }

  const singlePassCounts = computeChunkUniqueFrameCounts({
    config: baseConfig,
    ayahs: sampleAyahs,
    totalDurationInFrames: totalSampleFrames,
    isHybridVideoBackground: true,
    chunks: sampleChunks,
  });

  const referenceCounts = sampleChunks.map((ch) =>
    planChunkForegroundFrames({
      config: baseConfig,
      ayahs: sampleAyahs,
      totalDurationInFrames: totalSampleFrames,
      chunkStartFrame: ch.startFrame,
      chunkEndFrame: ch.endFrame,
      isHybridVideoBackground: true,
    }).uniqueFrames.length
  );

  const exactMatch = singlePassCounts.every((v, i) => v === referenceCounts[i]);
  assert(
    exactMatch,
    `Single-pass counts match planChunkForegroundFrames identically (${JSON.stringify(singlePassCounts)})`
  );

  // Speed test on 60-minute (108,000 frames, 120 chunks) realistic timeline
  const hourAyahs = [];
  let sumFrames = 0;
  let ayahNum = 1;
  const targetScriptureFrames = 108000 - 120 - 105 - 135;
  while (sumFrames < targetScriptureFrames) {
    const durSec = Math.min(30, (targetScriptureFrames - sumFrames) / 30);
    const a = makeAyah(ayahNum++, Math.max(1, durSec), Math.max(2, Math.round(durSec * 0.6)));
    if (sumFrames + a.durationInFrames > targetScriptureFrames) {
      a.durationInFrames = targetScriptureFrames - sumFrames;
    }
    hourAyahs.push(a);
    sumFrames += a.durationInFrames;
  }
  const hourChunks = [];
  for (let s = 0; s < 108000; s += 900) {
    hourChunks.push({ startFrame: s, endFrame: Math.min(107999, s + 899) });
  }
  const t0 = Date.now();
  const hourCounts = computeChunkUniqueFrameCounts({
    config: baseConfig,
    ayahs: hourAyahs,
    totalDurationInFrames: 108000,
    isHybridVideoBackground: true,
    chunks: hourChunks,
  });
  const countElapsedMs = Date.now() - t0;
  assert(
    hourCounts.length === 120 && countElapsedMs < 500,
    `Computed 120 chunks (108,000 frames) in ${countElapsedMs}ms`
  );

  // Helper to simulate a full render against true physical chunk durations
  function simulateRender({
    name,
    chunks,
    isDedupActive,
    concurrency,
    coldStartupMs,
    warmStartupMs,
    trueChunkModel,
    preCompletedCount = 0,
  }) {
    const totalFrames = chunks.reduce((s, c) => s + c.outputFrames, 0);
    const concatMs = Math.round(Math.max(2000, Math.min(60000, (totalFrames / 30) * 10)));

    // Compute ground-truth chunk timings
    const truth = chunks.map((c, idx) => {
      if (idx < preCompletedCount) return { startupMs: 0, chromiumMs: 0, drainMs: 0, bpMs: 0, totalMs: 0 };
      const startupMs = idx === preCompletedCount ? coldStartupMs : warmStartupMs;
      const m = trueChunkModel(c, idx);
      const totalMs = startupMs + Math.max(m.chromiumMs + m.bpMs, m.chromiumMs + m.drainMs);
      return { startupMs, chromiumMs: m.chromiumMs, drainMs: m.drainMs, bpMs: m.bpMs, totalMs };
    });

    const estimator = new RenderEtaEstimator({
      chunks: chunks.map((c, idx) => ({ ...c, completed: idx < preCompletedCount })),
      totalFrames,
      fps: 30,
      concurrency,
      isDedupActive,
    });

    const snapshots = {};
    let clock = 0;

    // Ground truth remaining time from any point
    const trueRemainingFrom = (chunkIdx, inChunkElapsedMs) => {
      let rem = Math.max(0, truth[chunkIdx].totalMs - inChunkElapsedMs);
      for (let j = chunkIdx + 1; j < chunks.length; j++) {
        rem += truth[j].totalMs;
      }
      return rem + concatMs;
    };

    for (let i = preCompletedCount; i < chunks.length; i++) {
      const c = chunks[i];
      const tr = truth[i];
      estimator.beginChunk(i, clock);

      // Early chunk 0 frame 1-2 warmup check (should return undefined, NOT 3+ hours!)
      if (i === preCompletedCount) {
        const earlyEta = estimator.recordChunkProgress({
          nowMs: clock + tr.startupMs + 50,
          uniqueRendered: 1,
          outputFramesDone: 1,
          backpressureWallMs: 0,
        });
        snapshots.firstFrameEta = earlyEta;
      }

      // Simulate progress steps inside chunk
      const steps = 10;
      const activeDur = tr.totalMs - tr.startupMs;
      for (let s = 1; s <= steps; s++) {
        const frac = s / steps;
        const tNow = clock + tr.startupMs + frac * (tr.chromiumMs + tr.bpMs);
        const eta = estimator.recordChunkProgress({
          nowMs: tNow,
          uniqueRendered: Math.round(c.uniqueFrames * frac),
          outputFramesDone: Math.round(c.outputFrames * frac),
          backpressureWallMs: Math.round(tr.bpMs * frac),
        });
        if (i === preCompletedCount && s === steps) {
          snapshots.chunk0MidEndEta = eta;
          snapshots.chunk0MidEndTrue = trueRemainingFrom(i, tr.startupMs + tr.chromiumMs + tr.bpMs);
        }
      }

      clock += tr.totalMs;
      const doneEta = estimator.completeChunk({
        chunkIndex: i,
        nowMs: clock,
        uniqueRendered: c.uniqueFrames,
        outputFrames: c.outputFrames,
        startupMs: tr.startupMs,
        chromiumActiveMs: tr.chromiumMs + tr.bpMs,
        ffmpegDrainMs: tr.drainMs,
        backpressureWallMs: tr.bpMs,
      });

      const relDone = i - preCompletedCount;
      if (relDone === 0) {
        snapshots.afterChunk0 = { eta: doneEta, truth: trueRemainingFrom(i + 1, 0) };
      } else if (relDone === 1) {
        snapshots.afterChunk1 = { eta: doneEta, truth: trueRemainingFrom(i + 1, 0) };
      } else if (relDone === 5) {
        snapshots.afterChunk5 = { eta: doneEta, truth: trueRemainingFrom(i + 1, 0) };
      } else if (i === Math.floor((preCompletedCount + chunks.length) / 2)) {
        snapshots.midpoint = { eta: doneEta, truth: trueRemainingFrom(i + 1, 0) };
      }
      void activeDur;
    }

    const fmtMin = (ms) => (ms === undefined ? 'n/a' : `${(ms / 60000).toFixed(2)}m`);
    console.log(`\n  [${name}]`);
    console.log(`    First frame ETA: ${fmtMin(snapshots.firstFrameEta)} (expected n/a during warmup)`);
    console.log(`    After Chunk 0:   ETA=${fmtMin(snapshots.afterChunk0?.eta)} vs True=${fmtMin(snapshots.afterChunk0?.truth)}`);
    console.log(`    After Chunk 1:   ETA=${fmtMin(snapshots.afterChunk1?.eta)} vs True=${fmtMin(snapshots.afterChunk1?.truth)}`);
    if (snapshots.afterChunk5) {
      console.log(`    After Chunk 5:   ETA=${fmtMin(snapshots.afterChunk5.eta)} vs True=${fmtMin(snapshots.afterChunk5.truth)}`);
    }
    if (snapshots.midpoint) {
      console.log(`    Midpoint:        ETA=${fmtMin(snapshots.midpoint.eta)} vs True=${fmtMin(snapshots.midpoint.truth)}`);
    }
    console.log(`    Diagnostics:     ${JSON.stringify(estimator.getDiagnostics())}`);
    return snapshots;
  }

  // ==========================================
  // Test Group 2: Al-Ma'idah -83% Dedup (Chromium-bound, ~15m true runtime)
  // ==========================================
  const dedupChunks120 = Array.from({ length: 120 }, (_, i) => ({
    index: i,
    startFrame: i * 900,
    endFrame: i * 900 + 899,
    outputFrames: 900,
    uniqueFrames: i === 0 ? 700 : i === 119 ? 350 : 148,
    completed: false,
  }));

  const sChromium = simulateRender({
    name: "Al-Ma'idah 60m (-83% dedup, Chromium-bound)",
    chunks: dedupChunks120,
    isDedupActive: true,
    concurrency: 7,
    coldStartupMs: 12000,
    warmStartupMs: 1500,
    trueChunkModel: (c) => ({
      chromiumMs: c.uniqueFrames * 40,
      drainMs: 80,
      bpMs: 0,
    }),
  });
  assert(sChromium.firstFrameEta === undefined, 'Suppresses wild cold-start ETA on frame 1');
  assert(
    sChromium.afterChunk0.eta < 25 * 60000 &&
      pctErr(sChromium.afterChunk0.eta, sChromium.afterChunk0.truth) <= 0.15,
    `Chromium-bound after chunk 0 accurate within 15% (got ${(pctErr(sChromium.afterChunk0.eta, sChromium.afterChunk0.truth) * 100).toFixed(1)}% err)`
  );
  assert(
    pctErr(sChromium.afterChunk1.eta, sChromium.afterChunk1.truth) <= 0.08,
    `Chromium-bound after chunk 1 accurate within 8% (got ${(pctErr(sChromium.afterChunk1.eta, sChromium.afterChunk1.truth) * 100).toFixed(1)}% err)`
  );
  assert(
    pctErr(sChromium.midpoint.eta, sChromium.midpoint.truth) <= 0.05,
    `Chromium-bound midpoint accurate within 5% (got ${(pctErr(sChromium.midpoint.eta, sChromium.midpoint.truth) * 100).toFixed(1)}% err)`
  );

  // ==========================================
  // Test Group 3: AMD VAAPI FFmpeg-bound Dedup (Chunk 0 Chromium-bound, body FFmpeg-bound)
  // ==========================================
  const sFfmpeg = simulateRender({
    name: 'AMD VAAPI 60m (Chunk 0 Chromium-bound, body FFmpeg-bound @ 90fps)',
    chunks: dedupChunks120.map((c) => ({ ...c, uniqueFrames: c.index === 0 ? 600 : c.index === 119 ? 300 : 135 })),
    isDedupActive: true,
    concurrency: 7,
    coldStartupMs: 12000,
    warmStartupMs: 1000,
    trueChunkModel: (c) => {
      const crMs = c.uniqueFrames * 40;
      const ffMs = c.outputFrames * 11.1; // 90 fps measured on this machine
      if (ffMs > crMs) {
        return { chromiumMs: crMs, drainMs: ffMs - crMs, bpMs: 0 };
      }
      return { chromiumMs: crMs, drainMs: 50, bpMs: 0 };
    },
  });
  assert(
    pctErr(sFfmpeg.afterChunk1.eta, sFfmpeg.afterChunk1.truth) <= 0.12,
    `FFmpeg-bound after chunk 1 accurate within 12% (got ${(pctErr(sFfmpeg.afterChunk1.eta, sFfmpeg.afterChunk1.truth) * 100).toFixed(1)}% err)`
  );
  assert(
    pctErr(sFfmpeg.midpoint.eta, sFfmpeg.midpoint.truth) <= 0.05,
    `FFmpeg-bound midpoint accurate within 5% (got ${(pctErr(sFfmpeg.midpoint.eta, sFfmpeg.midpoint.truth) * 100).toFixed(1)}% err)`
  );

  // ==========================================
  // Test Group 4: Backpressure-paced FFmpeg + Shared CPU Contention
  // ==========================================
  const sContend = simulateRender({
    name: 'Shared CPU Contention (backpressure-paced)',
    chunks: dedupChunks120,
    isDedupActive: true,
    concurrency: 7,
    coldStartupMs: 10000,
    warmStartupMs: 1500,
    trueChunkModel: (c) => {
      const crMs = c.uniqueFrames * 42;
      const ffMs = c.outputFrames * 13;
      const wall = 0.78 * crMs + 0.72 * ffMs;
      const bpMs = Math.max(0, wall - crMs);
      return { chromiumMs: crMs, drainMs: 150, bpMs };
    },
  });
  assert(
    pctErr(sContend.afterChunk5.eta, sContend.afterChunk5.truth) <= 0.18,
    `CPU-contention after chunk 5 accurate within 18% (got ${(pctErr(sContend.afterChunk5.eta, sContend.afterChunk5.truth) * 100).toFixed(1)}% err)`
  );
  assert(
    pctErr(sContend.midpoint.eta, sContend.midpoint.truth) <= 0.10,
    `CPU-contention midpoint accurate within 10% (got ${(pctErr(sContend.midpoint.eta, sContend.midpoint.truth) * 100).toFixed(1)}% err)`
  );

  // ==========================================
  // Test Group 5: Non-Dedup (Waveform ON / Bundled FFmpeg)
  // ==========================================
  const nonDedupChunks = Array.from({ length: 40 }, (_, i) => ({
    index: i,
    startFrame: i * 900,
    endFrame: i * 900 + 899,
    outputFrames: 900,
    uniqueFrames: 900,
    completed: false,
  }));
  const sNonDedup = simulateRender({
    name: 'Non-Dedup 20m (Waveform ON)',
    chunks: nonDedupChunks,
    isDedupActive: false,
    concurrency: 7,
    coldStartupMs: 15000,
    warmStartupMs: 1800,
    trueChunkModel: (c) => ({ chromiumMs: c.outputFrames * 22, drainMs: 0, bpMs: 0 }),
  });
  assert(
    pctErr(sNonDedup.afterChunk0.eta, sNonDedup.afterChunk0.truth) <= 0.12,
    `Non-dedup after chunk 0 accurate within 12% (got ${(pctErr(sNonDedup.afterChunk0.eta, sNonDedup.afterChunk0.truth) * 100).toFixed(1)}% err)`
  );

  // ==========================================
  // Test Group 6: Resumed Session (60 of 120 chunks already completed)
  // ==========================================
  const sResumed = simulateRender({
    name: 'Resumed 60m Session (50% pre-completed)',
    chunks: dedupChunks120,
    isDedupActive: true,
    concurrency: 7,
    coldStartupMs: 10000,
    warmStartupMs: 1500,
    preCompletedCount: 60,
    trueChunkModel: (c) => ({ chromiumMs: c.uniqueFrames * 40, drainMs: 60, bpMs: 0 }),
  });
  assert(
    pctErr(sResumed.afterChunk0.eta, sResumed.afterChunk0.truth) <= 0.12,
    `Resumed session estimates ONLY remaining 50% (got ${(pctErr(sResumed.afterChunk0.eta, sResumed.afterChunk0.truth) * 100).toFixed(1)}% err)`
  );

  // ==========================================
  // Test Group 7: Concat ETA & ExportDialog 'encoding' Regression Check
  // ==========================================
  console.log('\n--- Test Group 7: Concat ETA & UI Encoding Status Check ---');
  assert(
    estimateConcatRemainingMs({ elapsedMs: 500, outTimeSeconds: 10, totalDurationSeconds: 3600 }) === undefined,
    'Concat ETA waits for >= 1s elapsed before displaying estimate'
  );
  const concatEta = estimateConcatRemainingMs({
    elapsedMs: 10000,
    outTimeSeconds: 1800,
    totalDurationSeconds: 3600,
  });
  assert(
    concatEta !== undefined && concatEta >= 20000 && concatEta <= 30000,
    `Concat ETA projects remaining copy + faststart accurately (got ${concatEta}ms)`
  );

  const exportDialogSrc = fs.readFileSync(
    path.join(__dirname, '..', 'src', 'renderer', 'components', 'modals', 'ExportDialog.tsx'),
    'utf8'
  );
  assert(
    exportDialogSrc.includes("renderProgress.status === 'encoding'") &&
      exportDialogSrc.indexOf("renderProgress.status === 'encoding'") <
        exportDialogSrc.indexOf("'Rendering Failed'"),
    'ExportDialog explicitly handles encoding status before Rendering Failed fallback'
  );
  assert(
    !exportDialogSrc.includes('elapsed / renderProgress.currentFrame'),
    'ExportDialog removed broken total-elapsed/frame ETA fallback'
  );

  console.log(`\n🎉 ETA & Status Test Suite Completed: ${passed}/${total} assertions passed!`);
})();
