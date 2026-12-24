const path = require('path');
const fs = require('fs');
const { execSync, spawn } = require('child_process');

console.log('🚀 Running Hardware Acceleration & Background Video Optimization Test Suite...\n');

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

function ffprobeJson(filePath) {
  const out = execSync(
    `ffprobe -v error -show_entries format=duration:stream=codec_name,profile,pix_fmt,width,height,r_frame_rate,nb_frames -of json "${filePath}"`
  ).toString();
  return JSON.parse(out);
}

function pipePngFramesToFfmpeg({ ffmpegPath, preInputArgs, bgSpec, enc, fps, frameCount, pngBytes, outputPath }) {
  return new Promise((resolve, reject) => {
    const overlayGraph = bgSpec.useYuv420Overlay
      ? `${bgSpec.filterPrefix};[${bgSpec.foregroundInputIndex}:v]scale=out_color_matrix=bt709:out_range=tv:flags=lanczos,format=yuva420p[fg];[${bgSpec.bgOutputLabel}][fg]overlay=0:0:shortest=1:format=yuv420,${enc.yuvVfSuffix}[outv]`
      : `${bgSpec.filterPrefix};[${bgSpec.bgOutputLabel}][${bgSpec.foregroundInputIndex}:v]overlay=0:0:shortest=1:format=rgb,${enc.vfSuffix}[outv]`;

    const args = [
      '-hide_banner',
      '-loglevel',
      'error',
      '-y',
      ...preInputArgs,
      ...bgSpec.inputArgs,
      '-framerate',
      String(fps),
      '-f',
      'image2pipe',
      '-vcodec',
      'png',
      '-i',
      'pipe:0',
      '-filter_complex',
      overlayGraph,
      '-map',
      '[outv]',
      '-an',
      '-frames:v',
      String(frameCount),
      ...enc.codecArgs,
      outputPath,
    ];

    const proc = spawn(ffmpegPath, args, { stdio: ['pipe', 'pipe', 'pipe'] });
    let stderr = '';
    proc.stderr.on('data', (d) => {
      stderr += d.toString();
    });
    proc.stdin.on('error', () => {});
    proc.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`FFmpeg exited ${code}: ${stderr}`));
    });

    (async () => {
      for (let i = 0; i < frameCount; i++) {
        if (!proc.stdin.write(pngBytes)) {
          await new Promise((r) => proc.stdin.once('drain', r));
        }
      }
      proc.stdin.end();
    })().catch(reject);
  });
}

(async () => {
  const testCacheDir = path.join(__dirname, '..', '.cache', 'test-render-opt');
  if (fs.existsSync(testCacheDir)) {
    fs.rmSync(testCacheDir, { recursive: true, force: true });
  }
  fs.mkdirSync(testCacheDir, { recursive: true });

  const transpiledDir = path.join(testCacheDir, 'transpiled');
  execSync(
    `npx tsc src/main/services/hw-accel-service.ts src/main/services/background-media-optimizer.ts src/shared/foreground-frame-planner.ts src/shared/visual-effects-utils.ts --outDir "${transpiledDir}" --module commonjs --target es2020 --skipLibCheck --moduleResolution node --resolveJsonModule --esModuleInterop`,
    { stdio: 'inherit' }
  );

  const { hwAccelService, resolveWorkerConcurrency } = require(path.join(transpiledDir, 'main', 'services', 'hw-accel-service.js'));
  const { backgroundMediaOptimizer } = require(path.join(
    transpiledDir,
    'main',
    'services',
    'background-media-optimizer.js'
  ));
  const {
    checkForegroundDedupEligibility,
    planChunkForegroundFrames,
    estimateTimelineDedupSummary,
  } = require(path.join(transpiledDir, 'shared', 'foreground-frame-planner.js'));
  const {
    COLOR_GRADE_PRESETS,
    buildAudioMasteringFilters,
  } = require(path.join(transpiledDir, 'shared', 'visual-effects-utils.js'));

  // ==========================================
  // Test Group 1: Hardware Encoder Detection
  // ==========================================
  console.log('\n--- Test Group 1: AMD Hardware & VRAM Detection ---');
  const hwInfo = await hwAccelService.detectHardwareEncoder(true);
  console.log('  Detected HW Info:', JSON.stringify(hwInfo));

  assert(hwInfo.isSystemFfmpeg === true, 'System FFmpeg detected');
  assert(hwInfo.encoder === 'h264_vaapi', `Detected h264_vaapi encoder (got ${hwInfo.encoder})`);
  assert(hwInfo.vaapiDevice === '/dev/dri/renderD128', `Detected VAAPI render node /dev/dri/renderD128 (got ${hwInfo.vaapiDevice})`);
  assert(hwInfo.vendor === 'amd', `Detected AMD vendor (got ${hwInfo.vendor})`);
  assert(hwInfo.vramMB === 512, `Detected 512 MB dedicated VRAM (got ${hwInfo.vramMB})`);
  assert(hwInfo.gttMB !== null && hwInfo.gttMB > 4096, `Detected APU shared GTT memory > 4 GB (got ${hwInfo.gttMB} MB)`);
  assert(hwInfo.recommendedConcurrency <= 4, `VRAM-aware balanced concurrency capped <= 4 (got ${hwInfo.recommendedConcurrency})`);
  assert(hwInfo.recommendedHighConcurrency > hwInfo.recommendedConcurrency, `High pressure concurrency scales past balanced (got ${hwInfo.recommendedHighConcurrency} vs ${hwInfo.recommendedConcurrency})`);
  assert(hwInfo.recommendedTurboConcurrency >= hwInfo.recommendedHighConcurrency, `Turbo concurrency >= high concurrency (got ${hwInfo.recommendedTurboConcurrency})`);
  assert(resolveWorkerConcurrency(hwInfo, false, 'balanced') === hwInfo.recommendedConcurrency, 'resolveWorkerConcurrency(balanced) matches baseline');
  assert(resolveWorkerConcurrency(hwInfo, false, 'high') === hwInfo.recommendedHighConcurrency, 'resolveWorkerConcurrency(high) matches high tier');
  assert(resolveWorkerConcurrency(hwInfo, false, 'turbo') === hwInfo.recommendedTurboConcurrency, 'resolveWorkerConcurrency(turbo) matches turbo tier');
  assert(hwInfo.chromiumGl === null, 'Chromium GL kept null by default to protect 512MB VRAM');
  assert(hwInfo.supportsHybridCompositor === true, 'Hybrid GPU compositor supported');

  // ==========================================
  // Test Group 2: Cross-GPU Encode Args Matrix
  // ==========================================
  console.log('\n--- Test Group 2: Cross-GPU Encoder Argument Builder ---');
  const backends = [
    'h264_vaapi',
    'h264_nvenc',
    'h264_amf',
    'h264_qsv',
    'h264_videotoolbox',
    'libx264',
  ];

  for (const backend of backends) {
    const mockInfo = {
      ...hwInfo,
      encoder: backend,
      isHardware: backend !== 'libx264',
      vaapiDevice: backend === 'h264_vaapi' ? '/dev/dri/renderD128' : undefined,
    };
    const res = hwAccelService.buildVideoEncodeArgs(mockInfo, {
      resolution: '1080p',
      exportQuality: 'balanced',
      useHardwareEncoder: true,
      fps: 30,
    });
    const argsStr = res.codecArgs.join(' ');
    assert(res.encoderUsed === backend, `Backend ${backend} selected`);
    assert(argsStr.includes('-profile:v high'), `Backend ${backend} enforces -profile:v high`);
    assert(
      argsStr.includes('-video_track_timescale 90000'),
      `Backend ${backend} enforces -video_track_timescale 90000`
    );
    if (backend === 'libx264') {
      assert(argsStr.includes('-preset veryfast'), 'libx264 balanced uses explicit -preset veryfast');
    }
  }

  // Also verify master quality forces libx264 medium
  const masterRes = hwAccelService.buildVideoEncodeArgs(hwInfo, {
    resolution: '1080p',
    exportQuality: 'master',
    useHardwareEncoder: true,
    fps: 30,
  });
  assert(masterRes.encoderUsed === 'libx264', 'Master quality uses software libx264');
  assert(masterRes.codecArgs.includes('medium'), 'Master quality uses -preset medium');

  // Verify intermediate proxy uses near-lossless QP/CRF and balanced VAAPI uses higher-quality QP 17
  const vaapiBalanced = hwAccelService.buildVideoEncodeArgs(hwInfo, {
    resolution: '1080p',
    exportQuality: 'balanced',
    useHardwareEncoder: true,
    fps: 30,
  });
  const vaapiProxy = hwAccelService.buildVideoEncodeArgs(hwInfo, {
    resolution: '1080p',
    exportQuality: 'balanced',
    useHardwareEncoder: true,
    fps: 30,
    isIntermediateProxy: true,
  });
  const x264Proxy = hwAccelService.buildVideoEncodeArgs(hwInfo, {
    resolution: '1080p',
    exportQuality: 'master',
    useHardwareEncoder: false,
    fps: 30,
    isIntermediateProxy: true,
  });
  assert(vaapiBalanced.codecArgs.includes('17'), 'h264_vaapi balanced 1080p uses tighter -qp 17');
  assert(vaapiProxy.codecArgs.includes('12'), 'h264_vaapi intermediate proxy uses near-lossless -qp 12');
  assert(
    x264Proxy.codecArgs.includes('superfast') && x264Proxy.codecArgs.includes('13'),
    'libx264 intermediate proxy uses fast superfast preset + near-lossless -crf 13'
  );

  // ==========================================
  // Test Group 3: Deduplication & Persistent Proxy Cache
  // ==========================================
  console.log('\n--- Test Group 3: Deduplication & Persistent Disk Proxy Cache ---');
  const sampleVideoA = path.join(testCacheDir, 'sample_bg_a.mp4');
  const sampleVideoB = path.join(testCacheDir, 'sample_bg_b.mp4');
  execSync(
    `ffmpeg -hide_banner -loglevel error -y -f lavfi -i testsrc2=duration=1:size=1920x1080:rate=30 -c:v libx264 -preset ultrafast -pix_fmt yuv420p "${sampleVideoA}"`
  );
  execSync(
    `ffmpeg -hide_banner -loglevel error -y -f lavfi -i smptehdbars=duration=1:size=1920x1080:rate=30 -c:v libx264 -preset ultrafast -pix_fmt yuv420p "${sampleVideoB}"`
  );

  const shortClipAutoLoop = backgroundMediaOptimizer.computeClipSequences(
    [
      {
        id: 'short-auto',
        type: 'video',
        source: sampleVideoA,
        name: 'Short Auto',
        percentage: 100,
        durationRatio: 1.0,
        speed: 1,
        autoFitSpeed: true,
        sourceDurationSeconds: 4.0,
        trimStartSeconds: 0,
        transition: 'cut',
        transitionDurationFrames: 0,
      },
    ],
    1500, // 50s @ 30fps
    30
  );
  assert(
    shortClipAutoLoop[0].isLoop === true &&
      shortClipAutoLoop[0].effectivePlaybackRate >= 0.5 &&
      shortClipAutoLoop[0].effectivePlaybackRate <= 0.75,
    `Short video with unset loopVideo uses calm 0.5x-0.75x slow-mo loop (got loop=${shortClipAutoLoop[0].isLoop}, rate=${shortClipAutoLoop[0].effectivePlaybackRate})`
  );

  const nearSlotClip = backgroundMediaOptimizer.computeClipSequences(
    [
      {
        id: 'near-slot',
        type: 'video',
        source: sampleVideoA,
        name: 'Near Slot',
        percentage: 100,
        durationRatio: 1.0,
        speed: 1,
        autoFitSpeed: true,
        sourceDurationSeconds: 30.0,
        trimStartSeconds: 0,
        transition: 'cut',
        transitionDurationFrames: 0,
      },
    ],
    1500, // 50s @ 30fps
    30
  );
  assert(
    nearSlotClip[0].isLoop === false && Math.abs(nearSlotClip[0].effectivePlaybackRate - 0.6) < 0.01,
    `Clip >= 50% of slot stretches smoothly in one pass without repeating (got loop=${nearSlotClip[0].isLoop}, rate=${nearSlotClip[0].effectivePlaybackRate})`
  );

  // Verify seamless crossfade loop proxy generation on >= 2.5s clip
  const sampleVideoLong = path.join(testCacheDir, 'sample_bg_3s.mp4');
  execSync(
    `ffmpeg -hide_banner -loglevel error -y -f lavfi -i testsrc2=duration=3.2:size=1920x1080:rate=30 -c:v libx264 -preset ultrafast -pix_fmt yuv420p "${sampleVideoLong}"`
  );
  const xfadeLoopSeq = backgroundMediaOptimizer.computeClipSequences(
    [
      {
        id: 'xfade-loop',
        type: 'video',
        source: sampleVideoLong,
        name: 'Xfade Loop 3.2s',
        percentage: 100,
        durationRatio: 1.0,
        speed: 1,
        autoFitSpeed: true,
        sourceDurationSeconds: 3.2,
        trimStartSeconds: 0,
        transition: 'cut',
        transitionDurationFrames: 0,
      },
    ],
    900,
    30
  );
  const prepXfade = await backgroundMediaOptimizer.prepareDeduplicatedProxies({
    sequences: xfadeLoopSeq,
    config: {
      aspectRatio: '16:9',
      resolution: '1080p',
      fps: 30,
      exportQuality: 'balanced',
      useHardwareEncoder: true,
      overlayOpacity: 0.45,
      vignetteIntensity: 0.85,
      backgroundClips: xfadeLoopSeq.map((s) => s.clip),
    },
    hwInfo,
    cleanMediaFilePath: (p) => p || '',
  });
  const xfadeProxy = prepXfade.proxyMap.get(prepXfade.clipToCacheKey.get(0));
  assert(
    Boolean(xfadeProxy) && xfadeProxy.durationSeconds > 2.0 && xfadeProxy.durationSeconds < 3.0,
    `Seamless crossfade loop proxy encoded cleanly with overlap folded in (got ${xfadeProxy?.durationSeconds?.toFixed(2)}s)`
  );

  const shortClipNoLoop = backgroundMediaOptimizer.computeClipSequences(
    [
      {
        id: 'short-noloop',
        type: 'video',
        source: sampleVideoA,
        name: 'Short No Loop',
        percentage: 100,
        durationRatio: 1.0,
        speed: 1,
        loopVideo: false,
        autoFitSpeed: true,
        sourceDurationSeconds: 4.0,
        trimStartSeconds: 0,
        transition: 'cut',
        transitionDurationFrames: 0,
      },
    ],
    1500, // 50s @ 30fps
    30
  );
  assert(
    shortClipNoLoop[0].isLoop === false && shortClipNoLoop[0].effectivePlaybackRate >= 0.5,
    `Explicit loopVideo=false caps slow-motion at >= 0.5x (got rate=${shortClipNoLoop[0].effectivePlaybackRate})`
  );

  const mockConfigMultiRepeated = {
    aspectRatio: '16:9',
    resolution: '1080p',
    fps: 30,
    exportQuality: 'balanced',
    useHardwareEncoder: true,
    overlayOpacity: 0.45,
    vignetteIntensity: 0.85,
    kenBurnsEffect: false,
    backgroundType: 'video',
    backgroundPath: sampleVideoA,
    backgroundClips: [
      {
        id: 'c1',
        type: 'video',
        source: sampleVideoA,
        name: 'A-1',
        percentage: 34,
        durationRatio: 0.34,
        speed: 1,
        autoFitSpeed: false,
        loopVideo: true,
        sourceDurationSeconds: 1.0,
        trimStartSeconds: 0,
        transition: 'cut',
        transitionDurationFrames: 0,
      },
      {
        id: 'c2',
        type: 'video',
        source: sampleVideoA,
        name: 'A-2',
        percentage: 33,
        durationRatio: 0.33,
        speed: 1,
        autoFitSpeed: false,
        loopVideo: true,
        sourceDurationSeconds: 1.0,
        trimStartSeconds: 0,
        transition: 'crossfade',
        transitionDurationFrames: 12,
      },
      {
        id: 'c3',
        type: 'video',
        source: sampleVideoA,
        name: 'A-3',
        percentage: 33,
        durationRatio: 0.33,
        speed: 1,
        autoFitSpeed: false,
        loopVideo: true,
        sourceDurationSeconds: 1.0,
        trimStartSeconds: 0,
        transition: 'crossfade',
        transitionDurationFrames: 12,
      },
    ],
  };

  const seqsRepeated = backgroundMediaOptimizer.computeClipSequences(
    mockConfigMultiRepeated.backgroundClips,
    180,
    30
  );
  const prep1 = await backgroundMediaOptimizer.prepareDeduplicatedProxies({
    sequences: seqsRepeated,
    config: mockConfigMultiRepeated,
    hwInfo,
    cleanMediaFilePath: (p) => p || '',
  });
  assert(prep1.stats.uniqueSources === 1, `3 identical slots deduplicated to 1 unique source (got ${prep1.stats.uniqueSources})`);
  assert(prep1.stats.deduplicatedReuses === 2, `Reported 2 deduplicated reuses (got ${prep1.stats.deduplicatedReuses})`);
  assert(prep1.stats.newlyEncoded === 1, `Encoded only 1 proxy on first run (got ${prep1.stats.newlyEncoded})`);

  const prep2 = await backgroundMediaOptimizer.prepareDeduplicatedProxies({
    sequences: seqsRepeated,
    config: mockConfigMultiRepeated,
    hwInfo,
    cleanMediaFilePath: (p) => p || '',
  });
  assert(prep2.stats.cacheHits === 1, `Second run hit disk proxy cache (got ${prep2.stats.cacheHits})`);
  assert(prep2.stats.newlyEncoded === 0, `Second run performed 0 proxy re-encodes (got ${prep2.stats.newlyEncoded})`);

  // ==========================================
  // Test Group 4: Single Looping Background + RGBA PNG Pipe + Lossless Concat on AMD VAAPI
  // ==========================================
  console.log('\n--- Test Group 4: Single Loop Hybrid GPU Pipe & Lossless Chunk Concat (AMD VAAPI) ---');
  const fgPng = path.join(testCacheDir, 'fg_overlay.png');
  execSync(
    `ffmpeg -hide_banner -loglevel error -y -f lavfi -i "color=c=black@0.0:s=1920x1080:d=0.04,format=rgba,drawbox=x=360:y=420:w=1200:h=240:color=0xF59E0B@0.85:t=fill" -frames:v 1 "${fgPng}"`
  );
  const pngBytes = fs.readFileSync(fgPng);

  const singleLoopConfig = {
    ...mockConfigMultiRepeated,
    backgroundClips: [
      {
        id: 'loop1',
        type: 'video',
        source: sampleVideoA,
        name: 'Loop A',
        percentage: 100,
        durationRatio: 1.0,
        speed: 1,
        autoFitSpeed: false,
        loopVideo: true,
        sourceDurationSeconds: 1.0,
        trimStartSeconds: 0,
        transition: 'cut',
        transitionDurationFrames: 0,
      },
    ],
  };

  const eligibilityLoop = backgroundMediaOptimizer.canUseHybridBackgroundCompositor(
    singleLoopConfig,
    (p) => p || '',
    hwInfo
  );
  assert(eligibilityLoop.eligible && eligibilityLoop.mode === 'single-loop', `Detected single-loop eligibility (got ${eligibilityLoop.mode})`);

  const seqLoop = backgroundMediaOptimizer.computeClipSequences(singleLoopConfig.backgroundClips, 120, 30);
  const encVaapi = hwAccelService.buildVideoEncodeArgs(hwInfo, {
    resolution: '1080p',
    exportQuality: 'balanced',
    useHardwareEncoder: true,
    fps: 30,
  });

  const chunk0Path = path.join(testCacheDir, 'loop_chunk_0.mp4');
  const chunk1Path = path.join(testCacheDir, 'loop_chunk_1.mp4');

  const bgSpecChunk0 = backgroundMediaOptimizer.buildChunkBackgroundSpec({
    chunkStartFrame: 0,
    chunkEndFrame: 59,
    scriptureStartFrame: 0,
    outroStartFrame: 120,
    hasPrecedingFadeIn: false,
    width: 1920,
    height: 1080,
    fps: 30,
    mode: 'single-loop',
    sequences: seqLoop,
    proxyMap: prep2.proxyMap,
    clipToCacheKey: prep2.clipToCacheKey,
    overlayOpacity: 0.45,
    vignetteIntensity: 0.85,
  });

  const bgSpecChunk1 = backgroundMediaOptimizer.buildChunkBackgroundSpec({
    chunkStartFrame: 60,
    chunkEndFrame: 119,
    scriptureStartFrame: 0,
    outroStartFrame: 120,
    hasPrecedingFadeIn: false,
    width: 1920,
    height: 1080,
    fps: 30,
    mode: 'single-loop',
    sequences: seqLoop,
    proxyMap: prep2.proxyMap,
    clipToCacheKey: prep2.clipToCacheKey,
    overlayOpacity: 0.45,
    vignetteIntensity: 0.85,
  });

  const tLoop0 = Date.now();
  await pipePngFramesToFfmpeg({
    ffmpegPath: hwInfo.ffmpegPath,
    preInputArgs: encVaapi.preInputArgs,
    bgSpec: bgSpecChunk0,
    enc: encVaapi,
    fps: 30,
    frameCount: 60,
    pngBytes,
    outputPath: chunk0Path,
  });
  const dt0 = (Date.now() - tLoop0) / 1000;

  const tLoop1 = Date.now();
  await pipePngFramesToFfmpeg({
    ffmpegPath: hwInfo.ffmpegPath,
    preInputArgs: encVaapi.preInputArgs,
    bgSpec: bgSpecChunk1,
    enc: encVaapi,
    fps: 30,
    frameCount: 60,
    pngBytes,
    outputPath: chunk1Path,
  });
  const dt1 = (Date.now() - tLoop1) / 1000;
  console.log(
    `  ⚡ VAAPI Hybrid RGBA Pipe speed: chunk0=${(60 / dt0).toFixed(1)} fps (${dt0.toFixed(2)}s), chunk1=${(60 / dt1).toFixed(1)} fps (${dt1.toFixed(2)}s)`
  );

  const probeC0 = ffprobeJson(chunk0Path);
  const probeC1 = ffprobeJson(chunk1Path);
  assert(
    probeC0.streams[0].codec_name === 'h264' &&
      probeC0.streams[0].profile === 'High' &&
      probeC0.streams[0].pix_fmt === 'yuv420p' &&
      probeC0.streams[0].width === 1920 &&
      probeC0.streams[0].height === 1080 &&
      Number(probeC0.streams[0].nb_frames) === 60 &&
      Math.abs(Number(probeC0.format.duration) - 2.0) < 0.05,
    `Chunk 0 valid 1080p High yuv420p 60 frames / 2.00s (got ${probeC0.streams[0].nb_frames} frames, ${probeC0.format.duration}s)`
  );
  assert(
    Number(probeC1.streams[0].nb_frames) === 60 && Math.abs(Number(probeC1.format.duration) - 2.0) < 0.05,
    `Chunk 1 (non-zero loop offset) valid 60 frames / 2.00s (got ${probeC1.streams[0].nb_frames} frames, ${probeC1.format.duration}s)`
  );

  // Verify non-zero loop offset uses zero-waste tail (-ss) + head (-stream_loop -1) concat
  const bgSpecMidOffset = backgroundMediaOptimizer.buildChunkBackgroundSpec({
    chunkStartFrame: 15,
    chunkEndFrame: 74, // 2.0s across 1.0s clip starting at 0.5s
    scriptureStartFrame: 0,
    outroStartFrame: 120,
    hasPrecedingFadeIn: false,
    width: 1920,
    height: 1080,
    fps: 30,
    mode: 'single-loop',
    sequences: seqLoop,
    proxyMap: prep2.proxyMap,
    clipToCacheKey: prep2.clipToCacheKey,
    overlayOpacity: 0.45,
    vignetteIntensity: 0.85,
  });
  const firstInputIdx = bgSpecMidOffset.inputArgs.indexOf('-i');
  const secondInputIdx = bgSpecMidOffset.inputArgs.indexOf('-i', firstInputIdx + 1);
  const firstInputChunk = bgSpecMidOffset.inputArgs.slice(0, firstInputIdx);
  const secondInputChunk =
    secondInputIdx > -1 ? bgSpecMidOffset.inputArgs.slice(firstInputIdx + 2, secondInputIdx) : [];
  assert(
    !(firstInputChunk.includes('-stream_loop') && firstInputChunk.includes('-ss')) &&
      !(secondInputChunk.includes('-stream_loop') && secondInputChunk.includes('-ss')),
    'Looping background spec never combines -stream_loop with pre-input -ss on the same input'
  );
  assert(
    firstInputChunk.includes('-ss') &&
      secondInputChunk.includes('-stream_loop') &&
      bgSpecMidOffset.filterPrefix.includes('concat=n=2:v=1:a=0') &&
      !bgSpecMidOffset.filterPrefix.includes('trim=start=') &&
      bgSpecMidOffset.foregroundInputIndex === 2 &&
      bgSpecMidOffset.useYuv420Overlay === true,
    'Mid-clip loop wrap uses zero-waste -ss tail + -stream_loop head concat with direct BT.709 YUV420 overlay'
  );

  // Concat the 2 VAAPI chunks losslessly
  const concatList = path.join(testCacheDir, 'concat.txt');
  const mergedLoop = path.join(testCacheDir, 'merged_loop.mp4');
  fs.writeFileSync(concatList, `file '${chunk0Path}'\nfile '${chunk1Path}'\n`, 'utf8');
  execSync(
    `"${hwInfo.ffmpegPath}" -hide_banner -loglevel error -y -f concat -safe 0 -i "${concatList}" -c:v copy -movflags +faststart "${mergedLoop}"`
  );
  const probeMerged = ffprobeJson(mergedLoop);
  assert(
    Number(probeMerged.streams[0].nb_frames) === 120 && Math.abs(Number(probeMerged.format.duration) - 4.0) < 0.05,
    `Lossless concat of 2 VAAPI chunks yields 120 frames / 4.00s (got ${probeMerged.streams[0].nb_frames} frames, ${probeMerged.format.duration}s)`
  );

  // ==========================================
  // Test Group 5: Multi-Clip Crossfade Transition Chunk on AMD VAAPI
  // ==========================================
  console.log('\n--- Test Group 5: Multi-Clip Crossfade Transition Chunk on AMD VAAPI ---');
  const multiCrossConfig = {
    ...mockConfigMultiRepeated,
    backgroundClips: [
      {
        id: 'mc1',
        type: 'video',
        source: sampleVideoA,
        name: 'Clip A',
        percentage: 50,
        durationRatio: 0.5,
        speed: 1,
        autoFitSpeed: false,
        loopVideo: true,
        sourceDurationSeconds: 1.0,
        trimStartSeconds: 0,
        transition: 'cut',
        transitionDurationFrames: 0,
      },
      {
        id: 'mc2',
        type: 'video',
        source: sampleVideoB,
        name: 'Clip B',
        percentage: 50,
        durationRatio: 0.5,
        speed: 1,
        autoFitSpeed: false,
        loopVideo: true,
        sourceDurationSeconds: 1.0,
        trimStartSeconds: 0,
        transition: 'crossfade',
        transitionDurationFrames: 12,
      },
    ],
  };

  const seqMulti = backgroundMediaOptimizer.computeClipSequences(multiCrossConfig.backgroundClips, 60, 30);
  const prepMulti = await backgroundMediaOptimizer.prepareDeduplicatedProxies({
    sequences: seqMulti,
    config: multiCrossConfig,
    hwInfo,
    cleanMediaFilePath: (p) => p || '',
  });
  const bgSpecCross = backgroundMediaOptimizer.buildChunkBackgroundSpec({
    chunkStartFrame: 0,
    chunkEndFrame: 59,
    scriptureStartFrame: 0,
    outroStartFrame: 60,
    hasPrecedingFadeIn: false,
    width: 1920,
    height: 1080,
    fps: 30,
    mode: 'multi-clip',
    sequences: seqMulti,
    proxyMap: prepMulti.proxyMap,
    clipToCacheKey: prepMulti.clipToCacheKey,
    overlayOpacity: 0.45,
    vignetteIntensity: 0.85,
  });

  const crossChunkPath = path.join(testCacheDir, 'multi_crossfade_chunk.mp4');
  await pipePngFramesToFfmpeg({
    ffmpegPath: hwInfo.ffmpegPath,
    preInputArgs: encVaapi.preInputArgs,
    bgSpec: bgSpecCross,
    enc: encVaapi,
    fps: 30,
    frameCount: 60,
    pngBytes,
    outputPath: crossChunkPath,
  });
  const probeCross = ffprobeJson(crossChunkPath);
  assert(
    Number(probeCross.streams[0].nb_frames) === 60 && Math.abs(Number(probeCross.format.duration) - 2.0) < 0.05,
    `Multi-clip crossfade chunk valid 60 frames / 2.00s (got ${probeCross.streams[0].nb_frames} frames, ${probeCross.format.duration}s)`
  );

  // ==========================================
  // Test Group 6: Foreground Frame Deduplication (Waveform OFF)
  // ==========================================
  console.log('\n--- Test Group 6: Foreground Frame Deduplication & VAAPI Replay ---');
  const dedupConfigBase = {
    ...singleLoopConfig,
    showWaveform: false,
    showBranding: false,
    enableIntroVideo: false,
    enableSurahTitleCard: false,
    enableOutroVideo: false,
    animationIn: 'float-up',
    animationOut: 'fade',
    animationDurationFrames: 12,
    staggerSubtitles: true,
    arabicHighlightTransitionMs: 110,
    arabicPauseBridgeMs: 650,
    enableAyahChunking: false,
  };

  assert(
    checkForegroundDedupEligibility({ ...dedupConfigBase, showWaveform: true }, true).eligible === false,
    'Dedup disabled when showWaveform is true'
  );
  assert(
    checkForegroundDedupEligibility(dedupConfigBase, true).eligible === true,
    'Dedup enabled when showWaveform is false & hybrid video active'
  );

  // 10s (300 frames @ 30fps): 3.5s Ayah 1 + 3.0s Interstitial + 3.5s Ayah 2
  const sampleAyahs = [
    {
      surah: 1,
      ayah: 1,
      surahNameArabic: 'الفاتحة',
      surahNameTransliterated: 'Al-Fatihah',
      words: [
        { id: 1, location: '1:1:1', surah: 1, ayah: 1, word: 1, text: 'بِسْمِ' },
        { id: 2, location: '1:1:2', surah: 1, ayah: 1, word: 2, text: 'اللَّهِ' },
        { id: 3, location: '1:1:3', surah: 1, ayah: 1, word: 3, text: 'الرَّحْمَٰنِ' },
        { id: 4, location: '1:1:4', surah: 1, ayah: 1, word: 4, text: 'الرَّحِيمِ' },
      ],
      audioUrl: '',
      durationInFrames: 105, // 3.5s
      segments: [
        { wordIndex: 1, startMs: 0, endMs: 800 },
        { wordIndex: 2, startMs: 850, endMs: 1700 },
        { wordIndex: 3, startMs: 1750, endMs: 2600 },
        { wordIndex: 4, startMs: 2650, endMs: 3500 },
      ],
    },
    {
      surah: 1,
      ayah: 0,
      surahNameArabic: 'الفاتحة',
      surahNameTransliterated: 'Al-Fatihah',
      words: [],
      audioUrl: '',
      durationInFrames: 90, // 3.0s interstitial
      segments: [],
      isInterstitial: true,
      interstitialTitle: 'First Rakah',
    },
    {
      surah: 1,
      ayah: 2,
      surahNameArabic: 'الفاتحة',
      surahNameTransliterated: 'Al-Fatihah',
      words: [
        { id: 5, location: '1:2:1', surah: 1, ayah: 2, word: 1, text: 'الْحَمْدُ' },
        { id: 6, location: '1:2:2', surah: 1, ayah: 2, word: 2, text: 'لِلَّهِ' },
        { id: 7, location: '1:2:3', surah: 1, ayah: 2, word: 3, text: 'رَبِّ' },
        { id: 8, location: '1:2:4', surah: 1, ayah: 2, word: 4, text: 'الْعَالَمِينَ' },
      ],
      audioUrl: '',
      durationInFrames: 105, // 3.5s
      segments: [
        { wordIndex: 1, startMs: 0, endMs: 800 },
        { wordIndex: 2, startMs: 850, endMs: 1700 },
        { wordIndex: 3, startMs: 1750, endMs: 2600 },
        { wordIndex: 4, startMs: 2650, endMs: 3500 },
      ],
    },
  ];

  const dedupPlan = planChunkForegroundFrames({
    config: dedupConfigBase,
    ayahs: sampleAyahs,
    totalDurationInFrames: 300,
    chunkStartFrame: 0,
    chunkEndFrame: 299,
    isHybridVideoBackground: true,
  });

  const timelineSummary = estimateTimelineDedupSummary({
    config: dedupConfigBase,
    ayahs: sampleAyahs,
    totalDurationInFrames: 300,
    isHybridVideoBackground: true,
  });

  console.log(
    `  📉 Foreground Dedup Plan: rendering ${dedupPlan.uniqueFrames.length}/${dedupPlan.totalFrames} frames (${dedupPlan.savingsPercent}% browser frames skipped)`
  );

  assert(
    dedupPlan.savingsPercent >= 50 && dedupPlan.uniqueFrames.length === timelineSummary.renderedFrames,
    `Dedup skips >= 50% of frames on realistic recitation (${dedupPlan.savingsPercent}% skipped)`
  );

  let strictlyAscending = true;
  for (let i = 1; i < dedupPlan.uniqueFrames.length; i++) {
    if (dedupPlan.uniqueFrames[i] <= dedupPlan.uniqueFrames[i - 1]) {
      strictlyAscending = false;
      break;
    }
  }
  assert(strictlyAscending, 'uniqueFrames are strictly ascending and duplicate-free');

  let runSum = 0;
  for (const cnt of dedupPlan.runLengths.values()) runSum += cnt;
  assert(runSum === 300, `Sum of runLengths equals total 300 frames (got ${runSum})`);

  let mappingValid = true;
  for (let i = 0; i < 300; i++) {
    if (dedupPlan.frameToSource[i] > i || dedupPlan.frameToSource[i] < 0) {
      mappingValid = false;
      break;
    }
  }
  assert(mappingValid, 'Every frameToSource[i] points backward/to self within [0, i]');

  // Entrance (0..16), exit (93..104) of Ayah 1 and interstitial fade (105..119) must all be preserved
  const uniqueSet = new Set(dedupPlan.uniqueFrames);
  const animPreserved =
    uniqueSet.has(0) &&
    uniqueSet.has(12) &&
    uniqueSet.has(16) &&
    uniqueSet.has(93) &&
    uniqueSet.has(104) &&
    uniqueSet.has(105) &&
    uniqueSet.has(119);
  assert(animPreserved, 'All entrance, exit, and interstitial fade frames preserved verbatim');

  // Replay deduplicated buffers into a 300-frame 1080p30 VAAPI loop encode
  const seq300 = backgroundMediaOptimizer.computeClipSequences(singleLoopConfig.backgroundClips, 300, 30);
  const bgSpec300 = backgroundMediaOptimizer.buildChunkBackgroundSpec({
    chunkStartFrame: 0,
    chunkEndFrame: 299,
    scriptureStartFrame: 0,
    outroStartFrame: 300,
    hasPrecedingFadeIn: false,
    width: 1920,
    height: 1080,
    fps: 30,
    mode: 'single-loop',
    sequences: seq300,
    proxyMap: prep2.proxyMap,
    clipToCacheKey: prep2.clipToCacheKey,
    overlayOpacity: 0.45,
    vignetteIntensity: 0.85,
  });

  const dedupOutPath = path.join(testCacheDir, 'dedup_300f_vaapi.mp4');
  const tDedupStart = Date.now();
  await new Promise((resolve, reject) => {
    const args = [
      '-hide_banner',
      '-loglevel',
      'error',
      '-y',
      ...encVaapi.preInputArgs,
      ...bgSpec300.inputArgs,
      '-framerate',
      '30',
      '-f',
      'image2pipe',
      '-vcodec',
      'png',
      '-i',
      'pipe:0',
      '-filter_complex',
      `${bgSpec300.filterPrefix};[${bgSpec300.bgOutputLabel}][${bgSpec300.foregroundInputIndex}:v]overlay=0:0:shortest=1:format=rgb,${encVaapi.vfSuffix}[outv]`,
      '-map',
      '[outv]',
      '-an',
      '-frames:v',
      '300',
      ...encVaapi.codecArgs,
      dedupOutPath,
    ];
    const proc = spawn(hwInfo.ffmpegPath, args, { stdio: ['pipe', 'pipe', 'pipe'] });
    let stderr = '';
    proc.stderr.on('data', (d) => (stderr += d.toString()));
    proc.stdin.on('error', () => {});
    proc.on('close', (code) => (code === 0 ? resolve() : reject(new Error(stderr))));

    (async () => {
      const cache = new Map();
      for (const f of dedupPlan.uniqueFrames) {
        cache.set(f, pngBytes);
      }
      for (let i = 0; i < 300; i++) {
        const buf = cache.get(dedupPlan.frameToSource[i]);
        if (!proc.stdin.write(buf)) {
          await new Promise((r) => proc.stdin.once('drain', r));
        }
      }
      proc.stdin.end();
    })().catch(reject);
  });
  const dtDedup = (Date.now() - tDedupStart) / 1000;
  const probeDedup = ffprobeJson(dedupOutPath);
  console.log(`  ⚡ 300-frame (10s) VAAPI Dedup Replay Pipe: ${(300 / dtDedup).toFixed(1)} fps (${dtDedup.toFixed(2)}s)`);
  assert(
    Number(probeDedup.streams[0].nb_frames) === 300 && Math.abs(Number(probeDedup.format.duration) - 10.0) < 0.05,
    `Dedup replayed VAAPI output has exact 300 frames / 10.00s (got ${probeDedup.streams[0].nb_frames} frames, ${probeDedup.format.duration}s)`
  );

  // ==========================================
  // Test Group 7: Dignified Video, Typography & Audio Mastering Effects
  // ==========================================
  console.log('\n--- Test Group 7: Dignified Video, Typography & Audio Mastering Effects ---');
  assert(COLOR_GRADE_PRESETS.length === 6, `All 6 color grade presets present (got ${COLOR_GRADE_PRESETS.length})`);
  assert(
    COLOR_GRADE_PRESETS.every((p) => p.cssFilter && p.ffmpegFilter),
    'All color grade presets define both CSS and FFmpeg filters'
  );

  const gradingWithFx = backgroundMediaOptimizer.buildGradingFilter(
    1920,
    1080,
    30,
    0.45,
    0.85,
    'madinah-gold',
    4,
    4
  );
  assert(
    gradingWithFx.includes('format=gbrp') &&
      gradingWithFx.includes('colorchannelmixer=') &&
      gradingWithFx.includes('lutrgb=') &&
      gradingWithFx.includes('gblur=') &&
      gradingWithFx.includes('noise='),
    'buildGradingFilter includes format=gbrp, colorchannelmixer, lutrgb, gblur, and noise when effects enabled'
  );

  // Verify RGB color parity (no YUV drawbox gray-green desaturation & accurate BT.709 output)
  const skinColorSrc = path.join(testCacheDir, 'skin_bt709.mp4');
  execSync(
    `"${hwInfo.ffmpegPath}" -hide_banner -loglevel error -y -f lavfi -i color=c=0xd29b75:s=1280x720:r=30:d=0.2 -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv" -c:v libx264 -preset ultrafast "${skinColorSrc}"`
  );
  const skinColorInfo = await backgroundMediaOptimizer.probeSourceColorInfo(hwInfo.ffmpegPath, skinColorSrc);
  const skinSpec = backgroundMediaOptimizer.buildChunkBackgroundSpec({
    chunkStartFrame: 0,
    chunkEndFrame: 2,
    scriptureStartFrame: 0,
    outroStartFrame: 10,
    hasPrecedingFadeIn: false,
    width: 1280,
    height: 720,
    fps: 30,
    mode: 'recitation-video',
    recitationVideoPath: skinColorSrc,
    recitationStartFromFrame: 0,
    sequences: [],
    proxyMap: new Map(),
    clipToCacheKey: new Map(),
    overlayOpacity: 0.45,
    vignetteIntensity: 0.85,
    colorGrade: 'natural',
    sourceColorInfo: skinColorInfo,
    supportsTonemap: false,
  });
  const skinOutPath = path.join(testCacheDir, 'skin_graded_out.mp4');
  await pipePngFramesToFfmpeg({
    ffmpegPath: hwInfo.ffmpegPath,
    preInputArgs: encVaapi.preInputArgs,
    bgSpec: skinSpec,
    enc: encVaapi,
    fps: 30,
    frameCount: 3,
    pngBytes,
    outputPath: skinOutPath,
  });
  const skinRaw = execSync(
    `"${hwInfo.ffmpegPath}" -hide_banner -loglevel error -i "${skinOutPath}" -vf "format=rgb24" -frames:v 1 -f rawvideo -`,
    { maxBuffer: 10 * 1024 * 1024 }
  );
  const centerIdx = (360 * 1280 + 640) * 3;
  const rC = skinRaw[centerIdx];
  const gC = skinRaw[centerIdx + 1];
  const bC = skinRaw[centerIdx + 2];
  // CSS natural (brightness 0.9, contrast 1.05, saturate 0.92) + 0.45 overlay on (210,155,117) => ~(104, 77, 59)
  assert(
    rC >= 95 && rC <= 112 && gC >= 68 && gC <= 85 && bC >= 50 && bC <= 67 && rC - bC >= 35,
    `Natural grade + 45% overlay preserves warm skin hue without YUV drawbox shift (got RGB ${rC},${gC},${bC})`
  );

  const gradedLoopConfig = {
    ...singleLoopConfig,
    backgroundColorGrade: 'madinah-gold',
    backgroundBlur: 4,
    backgroundFilmGrain: 4,
  };
  const seqGraded = backgroundMediaOptimizer.computeClipSequences(gradedLoopConfig.backgroundClips, 60, 30);
  const prepGraded = await backgroundMediaOptimizer.prepareDeduplicatedProxies({
    sequences: seqGraded,
    config: gradedLoopConfig,
    hwInfo,
    cleanMediaFilePath: (p) => p || '',
  });
  const gradedKey = prepGraded.clipToCacheKey.get(0);
  const baseKey = prep2.clipToCacheKey.get(0);
  assert(
    gradedKey !== baseKey && prepGraded.stats.newlyEncoded === 1,
    'Changing color grade/blur/grain invalidates cache key and encodes VAAPI proxy cleanly'
  );

  // RTL Ink Reveal + 3-State Recited Word Trail dedup check
  const rtlTrailConfig = {
    ...dedupConfigBase,
    animationIn: 'rtl-ink-reveal',
    arabicHighlightStyle: 'gold-leaf',
    enableRecitedWordTrail: true,
    mushafFrameStyle: 'illuminated-arch',
    enableLetterbox: true,
    geometricWatermarkOpacity: 0.06,
  };
  const rtlPlan = planChunkForegroundFrames({
    config: rtlTrailConfig,
    ayahs: sampleAyahs,
    totalDurationInFrames: 300,
    chunkStartFrame: 0,
    chunkEndFrame: 299,
    isHybridVideoBackground: true,
  });
  const rtlUnique = new Set(rtlPlan.uniqueFrames);
  assert(
    rtlUnique.has(0) && rtlUnique.has(12) && rtlUnique.has(16) && rtlPlan.savingsPercent >= 50,
    `RTL ink reveal + 3-state trail preserves entrance frames while still skipping >= 50% (${rtlPlan.savingsPercent}% skipped)`
  );

  // Audio mastering filter generation & live FFmpeg execution
  const masteringSys = buildAudioMasteringFilters(
    {
      audioVoiceWarmth: true,
      audioReverbPreset: 'masjid-gentle',
      audioLoudnessNorm: true,
      audioFadeOutSeconds: 1.0,
    },
    2.0,
    true
  );
  assert(
    masteringSys.some((f) => f.startsWith('highpass=')) &&
      masteringSys.some((f) => f.startsWith('equalizer=')) &&
      masteringSys.some((f) => f.startsWith('aecho=')) &&
      masteringSys.some((f) => f.startsWith('alimiter=')) &&
      masteringSys.some((f) => f.startsWith('loudnorm=')) &&
      masteringSys.some((f) => f.startsWith('afade=')),
    'System FFmpeg audio mastering builds full warmth, masjid reverb, limiter, loudnorm, and afade chain'
  );

  const masteringBundled = buildAudioMasteringFilters(
    {
      audioVoiceWarmth: true,
      audioReverbPreset: 'masjid-gentle',
      audioLoudnessNorm: true,
      audioFadeOutSeconds: 1.0,
    },
    2.0,
    false
  );
  assert(
    masteringBundled.length === 1 && masteringBundled[0].startsWith('loudnorm='),
    'Bundled FFmpeg audio mastering safely limits to loudnorm'
  );

  const masteredAudioPath = path.join(testCacheDir, 'mastered_test.m4a');
  execSync(
    `"${hwInfo.ffmpegPath}" -hide_banner -loglevel error -y -f lavfi -i "sine=frequency=220:duration=2" -af "${masteringSys.join(',')}" -f mp4 -t 2.0 -c:a aac -b:a 192k "${masteredAudioPath}"`
  );
  assert(
    fs.existsSync(masteredAudioPath) && fs.statSync(masteredAudioPath).size > 1024,
    'System FFmpeg rendered valid mastered .m4a audio track'
  );

  // ==========================================
  // Test Group 8: 4-Video Shared Reuse, In-Flight Dedup, Protected LRU & Vignette Cache
  // ==========================================
  console.log('\n--- Test Group 8: Multi-Video Shared Background Reuse & Safety ---');
  const sharedClipC = path.join(testCacheDir, 'shared_bg_c.mp4');
  execSync(
    `ffmpeg -hide_banner -loglevel error -y -f lavfi -i testsrc=duration=1:size=1920x1080:rate=30 -c:v libx264 -preset ultrafast -pix_fmt yuv420p "${sharedClipC}"`
  );

  const fourVideoConfig = {
    ...singleLoopConfig,
    backgroundClips: [
      {
        id: 'shared-1',
        type: 'video',
        source: sharedClipC,
        name: 'Shared Background C',
        percentage: 100,
        durationRatio: 1,
        speed: 1,
        autoFitSpeed: false,
        loopVideo: true,
        sourceDurationSeconds: 1.0,
        trimStartSeconds: 0,
        transition: 'cut',
        transitionDurationFrames: 0,
      },
    ],
  };

  // Concurrent calls coalesce to 1 in-flight encode without corrupting the proxy
  const seqC = backgroundMediaOptimizer.computeClipSequences(fourVideoConfig.backgroundClips, 300, 30);
  const [race1, race2] = await Promise.all([
    backgroundMediaOptimizer.prepareDeduplicatedProxies({
      sequences: seqC,
      config: fourVideoConfig,
      hwInfo,
      cleanMediaFilePath: (p) => p || '',
    }),
    backgroundMediaOptimizer.prepareDeduplicatedProxies({
      sequences: seqC,
      config: fourVideoConfig,
      hwInfo,
      cleanMediaFilePath: (p) => p || '',
    }),
  ]);
  const sharedKey = race1.clipToCacheKey.get(0);
  assert(
    race1.stats.newlyEncoded + race2.stats.newlyEncoded === 1 &&
      race1.stats.cacheHits + race2.stats.cacheHits === 1 &&
      race1.proxyMap.get(sharedKey).proxyPath === race2.proxyMap.get(sharedKey).proxyPath,
    'Concurrent proxy requests coalesce to a single atomic encode with zero race corruption'
  );

  // Videos #3 and #4 reuse the exact same proxy from disk with 0 re-encodes
  let multiVideoHits = 0;
  let multiVideoEncodes = 0;
  for (const durFrames of [180, 600]) {
    const seqN = backgroundMediaOptimizer.computeClipSequences(fourVideoConfig.backgroundClips, durFrames, 30);
    const resN = await backgroundMediaOptimizer.prepareDeduplicatedProxies({
      sequences: seqN,
      config: fourVideoConfig,
      hwInfo,
      cleanMediaFilePath: (p) => p || '',
    });
    multiVideoHits += resN.stats.cacheHits;
    multiVideoEncodes += resN.stats.newlyEncoded;
  }
  assert(
    multiVideoHits === 2 && multiVideoEncodes === 0,
    'Videos #3 and #4 sharing the same looping video hit cache 100% (0 re-encodes)'
  );

  // Protected LRU eviction must keep active keys even under aggressive cap
  backgroundMediaOptimizer.pruneCacheIfNeeded(1, new Set([sharedKey]));
  assert(
    fs.existsSync(race1.proxyMap.get(sharedKey).proxyPath),
    'Protected LRU pruning never evicts active background proxies during reuse'
  );

  // Vignette mask cache generates once and reuses across subsequent calls
  const vig1 = await backgroundMediaOptimizer.getOrCreateVignetteMaskPath(hwInfo.ffmpegPath, 1920, 1080, 0.85);
  const vig2 = await backgroundMediaOptimizer.getOrCreateVignetteMaskPath(hwInfo.ffmpegPath, 1920, 1080, 0.85);
  assert(
    Boolean(vig1) && vig1 === vig2 && fs.existsSync(vig1) && fs.statSync(vig1).size > 256,
    'Vignette mask PNG cached and reused without recomputing geq across chunks/videos'
  );

  // Clean up test directory (and proxies created during test in .cache/render_cache)
  fs.rmSync(testCacheDir, { recursive: true, force: true });
  const testProxyCacheDir = path.join(__dirname, '..', '.cache', 'render_cache');
  if (fs.existsSync(testProxyCacheDir)) {
    fs.rmSync(testProxyCacheDir, { recursive: true, force: true });
  }

  console.log(`\n🎉 Test Suite Completed: ${passed}/${total} assertions passed!`);
})();
