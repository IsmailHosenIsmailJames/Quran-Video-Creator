export interface RenderEtaChunkPlan {
  index: number;
  startFrame: number;
  endFrame: number;
  outputFrames: number;
  uniqueFrames: number;
  completed: boolean;
}

export interface RenderEtaEstimatorOptions {
  chunks: RenderEtaChunkPlan[];
  totalFrames: number;
  fps: number;
  concurrency: number;
  isDedupActive: boolean;
}

export interface ChunkProgressSample {
  nowMs: number;
  uniqueRendered: number;
  outputFramesDone: number;
  backpressureWallMs?: number;
  isBrowserActive?: boolean;
}

export interface ChunkCompletionSample {
  chunkIndex: number;
  nowMs: number;
  uniqueRendered: number;
  outputFrames: number;
  startupMs?: number;
  chromiumActiveMs?: number;
  ffmpegDrainMs?: number;
  backpressureWallMs?: number;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[mid];
  return (sorted[mid - 1] + sorted[mid]) / 2;
}

function updateEwma(
  prev: number | null,
  sample: number,
  sampleCount: number,
  initialAlpha = 0.45,
  steadyAlpha = 0.25
): number {
  if (prev === null || !Number.isFinite(prev) || prev <= 0) {
    return sample;
  }
  // Gently clamp extreme single-chunk spikes so one transient hiccup cannot derail ETA
  const clamped = clamp(sample, prev * 0.35, prev * 3.0);
  const alpha = sampleCount <= 3 ? initialAlpha : steadyAlpha;
  return prev * (1 - alpha) + clamped * alpha;
}

/**
 * Work-aware, cross-chunk ETA estimator for chunked hybrid Remotion + FFmpeg renders.
 *
 * Key design properties:
 * 1. Separates per-chunk startup overhead (tab creation, font loading, FFmpeg seek)
 *    from steady-state active rendering time so early frames never inflate ETA to hours.
 * 2. Models the pipelined two-resource bottleneck independently:
 *      activeMs(chunk) ≈ max(msPerUniqueFrame * U_chunk, msPerOutputFrame * F_chunk) * scale
 *    where U_chunk is exact unique Chromium frames (dedup-aware) and F_chunk is output frames.
 * 3. Persists calibrated rates across chunk boundaries instead of resetting on every 30s chunk,
 *    preventing ETA whiplash on intro/title/preamble vs deduplicated recitation body chunks.
 * 4. Applies a gentle self-calibrating residual multiplier when CPU contention causes both
 *    Chromium and FFmpeg to slow each other down.
 */
export class RenderEtaEstimator {
  private readonly chunks: RenderEtaChunkPlan[];
  private readonly totalFrames: number;
  private readonly fps: number;
  private readonly concurrency: number;
  private readonly isDedupActive: boolean;

  // Cross-chunk calibrated model parameters
  private msPerUniqueFrame: number | null = null;
  private uniqueRateSamples = 0;

  private msPerOutputFrame: number | null = null;
  private outputRateSamples = 0;

  private scaleEma = 1.0;
  private scaleSamples = 0;

  private warmStartupSamples: number[] = [];
  private coldStartupMs: number | null = null;
  private completedCount = 0;

  // Active chunk tracking
  private activeChunkIndex = -1;
  private chunkStartTimeMs = 0;
  private firstFrameAtMs: number | null = null;
  private warmupAnchorAtMs: number | null = null;
  private warmupAnchorUnique = 0;
  private warmupAnchorOutput = 0;
  private lastUniqueRendered = 0;
  private lastOutputFramesDone = 0;
  private lastBackpressureWallMs = 0;

  // Display smoothing
  private lastReturnedEtaMs: number | null = null;
  private lastReturnedAtMs = 0;

  constructor(options: RenderEtaEstimatorOptions) {
    this.chunks = options.chunks.map((c) => ({ ...c }));
    this.totalFrames = Math.max(1, options.totalFrames);
    this.fps = Math.max(1, options.fps || 30);
    this.concurrency = Math.max(1, options.concurrency || 1);
    this.isDedupActive = options.isDedupActive;
  }

  public getEstimatedConcatMs(): number {
    const durationSeconds = this.totalFrames / this.fps;
    // Local stream-copy concat + faststart moov relocation: roughly 10ms per second of video
    return Math.round(clamp(durationSeconds * 10, 2000, 60000));
  }

  public setChunkUniqueFrames(chunkIndex: number, uniqueFrames: number): void {
    const chunk = this.chunks[chunkIndex];
    if (!chunk) return;
    chunk.uniqueFrames = clamp(Math.round(uniqueFrames), 1, chunk.outputFrames);
  }

  public beginChunk(chunkIndex: number, nowMs: number): void {
    this.activeChunkIndex = chunkIndex;
    this.chunkStartTimeMs = nowMs;
    this.firstFrameAtMs = null;
    this.warmupAnchorAtMs = null;
    this.warmupAnchorUnique = 0;
    this.warmupAnchorOutput = 0;
    this.lastUniqueRendered = 0;
    this.lastOutputFramesDone = 0;
    this.lastBackpressureWallMs = 0;
  }

  private getWarmupTarget(chunk: RenderEtaChunkPlan): number {
    // Wait for first worker wave to settle so cold browser tab / font load is excluded
    const desired = Math.min(Math.max(4, this.concurrency), 12);
    const maxFromChunk = Math.max(2, Math.floor(chunk.uniqueFrames * 0.25));
    return Math.min(desired, maxFromChunk);
  }

  private getStartupEstimateMs(): number {
    const med = median(this.warmStartupSamples);
    if (med !== null) {
      return clamp(med, 100, 20000);
    }
    if (this.coldStartupMs !== null) {
      // sharedBrowser stays alive across chunks, so warm chunk setup is much faster than cold chunk 0
      return clamp(this.coldStartupMs * 0.15, 400, 2000);
    }
    return this.completedCount === 0 ? 1500 : 1000;
  }

  private predictChunkActiveMs(
    chunk: RenderEtaChunkPlan,
    uniqueRate: number | null,
    outputRate: number | null,
    scale: number
  ): number {
    const uniqueCost = uniqueRate !== null ? uniqueRate * chunk.uniqueFrames : 0;
    const outputCost = outputRate !== null ? outputRate * chunk.outputFrames : 0;
    const raw = Math.max(uniqueCost, outputCost);
    return raw * scale;
  }

  private computeLiveSlopeRates(
    chunk: RenderEtaChunkPlan,
    nowMs: number,
    uniqueRendered: number,
    outputFramesDone: number,
    backpressureWallMs: number
  ): { liveUniqueRate: number | null; liveOutputRate: number | null } {
    if (this.warmupAnchorAtMs === null) {
      return { liveUniqueRate: null, liveOutputRate: null };
    }

    const activeElapsed = nowMs - this.warmupAnchorAtMs;
    const deltaUnique = uniqueRendered - this.warmupAnchorUnique;
    const deltaOutput = outputFramesDone - this.warmupAnchorOutput;

    if (activeElapsed < 800) {
      return { liveUniqueRate: null, liveOutputRate: null };
    }

    let liveUniqueRate: number | null = null;
    if (deltaUnique >= 4) {
      const netBrowserMs = Math.max(100, activeElapsed - Math.min(activeElapsed * 0.95, backpressureWallMs));
      liveUniqueRate = clamp(netBrowserMs / deltaUnique, 1, 15000);
    }

    // Only infer FFmpeg output rate from live slope when FFmpeg is actually pacing the pipe
    let liveOutputRate: number | null = null;
    if (
      this.isDedupActive &&
      deltaOutput >= 30 &&
      backpressureWallMs >= 500 &&
      backpressureWallMs / activeElapsed >= 0.2
    ) {
      liveOutputRate = clamp(activeElapsed / deltaOutput, 0.5, 5000);
    } else if (!this.isDedupActive && deltaOutput >= 4) {
      liveOutputRate = clamp(activeElapsed / deltaOutput, 1, 15000);
    }

    // Guard against sparse-chunk tiny denominator noise
    if (chunk.uniqueFrames < 10 && deltaUnique < chunk.uniqueFrames * 0.5) {
      liveUniqueRate = null;
    }

    return { liveUniqueRate, liveOutputRate };
  }

  public recordChunkProgress(sample: ChunkProgressSample): number | undefined {
    const chunk = this.chunks[this.activeChunkIndex];
    if (!chunk) return undefined;

    const nowMs = sample.nowMs;
    const uniqueRendered = clamp(sample.uniqueRendered, 0, chunk.uniqueFrames);
    const outputFramesDone = clamp(sample.outputFramesDone, 0, chunk.outputFrames);
    const backpressureWallMs = Math.max(0, sample.backpressureWallMs ?? 0);

    if (this.firstFrameAtMs === null && (uniqueRendered > 0 || outputFramesDone > 0)) {
      this.firstFrameAtMs = nowMs;
    }

    this.lastUniqueRendered = Math.max(this.lastUniqueRendered, uniqueRendered);
    this.lastOutputFramesDone = Math.max(this.lastOutputFramesDone, outputFramesDone);
    this.lastBackpressureWallMs = Math.max(this.lastBackpressureWallMs, backpressureWallMs);

    const warmupTarget = this.getWarmupTarget(chunk);
    const timeSinceFirst = this.firstFrameAtMs !== null ? nowMs - this.firstFrameAtMs : 0;
    if (
      this.warmupAnchorAtMs === null &&
      this.firstFrameAtMs !== null &&
      ((this.isDedupActive ? uniqueRendered : Math.max(uniqueRendered, outputFramesDone)) >= warmupTarget ||
        (timeSinceFirst >= 2500 && Math.max(uniqueRendered, outputFramesDone) >= 2))
    ) {
      this.warmupAnchorAtMs = nowMs;
      this.warmupAnchorUnique = this.lastUniqueRendered;
      this.warmupAnchorOutput = this.lastOutputFramesDone;
    }

    return this.estimateRemainingMs(nowMs, false);
  }

  public completeChunk(sample: ChunkCompletionSample): number | undefined {
    const chunk = this.chunks[sample.chunkIndex];
    if (!chunk) return undefined;

    chunk.completed = true;
    const totalChunkMs = Math.max(1, sample.nowMs - this.chunkStartTimeMs);
    const rawStartupMs =
      sample.startupMs !== undefined
        ? sample.startupMs
        : this.firstFrameAtMs !== null
        ? this.firstFrameAtMs - this.chunkStartTimeMs
        : Math.min(1500, totalChunkMs * 0.2);
    const startupMs = clamp(rawStartupMs, 0, totalChunkMs * 0.9);
    const activeChunkMs = Math.max(1, totalChunkMs - startupMs);

    if (this.completedCount === 0) {
      this.coldStartupMs = startupMs;
    } else {
      this.warmStartupSamples.push(startupMs);
      if (this.warmStartupSamples.length > 15) {
        this.warmStartupSamples.shift();
      }
    }

    const uniqueCount = Math.max(1, Math.min(chunk.outputFrames, sample.uniqueRendered || chunk.uniqueFrames));
    chunk.uniqueFrames = uniqueCount;
    const outputCount = Math.max(1, sample.outputFrames || chunk.outputFrames);
    const bpMs = Math.max(0, sample.backpressureWallMs ?? this.lastBackpressureWallMs);
    const drainMs = Math.max(0, sample.ffmpegDrainMs ?? 0);

    // Compute pre-update prediction for residual self-calibration (when both regimes are meaningful)
    const prevUnique = this.msPerUniqueFrame;
    const prevOutput = this.msPerOutputFrame;
    if (this.completedCount >= 1 && (prevUnique !== null || prevOutput !== null)) {
      const predUnscaled = this.predictChunkActiveMs(chunk, prevUnique, prevOutput, 1.0);
      if (predUnscaled >= 1000 && activeChunkMs >= 1000) {
        const ratio = clamp(activeChunkMs / predUnscaled, 0.5, 2.0);
        // Only adapt residual scale significantly when chunk regime matches calibrated terms
        if (this.isDedupActive && prevUnique !== null && prevOutput !== null) {
          this.scaleSamples++;
          this.scaleEma = updateEwma(this.scaleEma, ratio, this.scaleSamples, 0.3, 0.15);
        }
      }
    }

    if (this.isDedupActive) {
      // Chromium unique frame rate (excluding backpressure wait and trailing FFmpeg drain)
      const grossBrowserMs =
        sample.chromiumActiveMs !== undefined
          ? Math.max(0, sample.chromiumActiveMs)
          : Math.max(0, activeChunkMs - drainMs);
      const netBrowserMs = Math.max(0, grossBrowserMs - Math.min(grossBrowserMs, bpMs));

      // Ignore tiny chunks (< 8 unique frames) unless we have no unique rate yet
      if (netBrowserMs >= 100 && (uniqueCount >= 8 || this.msPerUniqueFrame === null)) {
        const denom = Math.max(1, this.firstFrameAtMs !== null ? uniqueCount - 1 : uniqueCount);
        const sampleUniqueRate = clamp(netBrowserMs / denom, 1, 15000);
        this.uniqueRateSamples++;
        this.msPerUniqueFrame = updateEwma(
          this.msPerUniqueFrame,
          sampleUniqueRate,
          this.uniqueRateSamples
        );
      }

      // FFmpeg output rate: update only when FFmpeg actually saturated (backpressure or tail drain)
      const ffWaitTotal = bpMs + drainMs;
      const isFfmpegSaturated =
        ffWaitTotal >= 500 && ffWaitTotal / activeChunkMs >= 0.15;

      if (isFfmpegSaturated && outputCount >= 30) {
        const sampleOutputRate = clamp(activeChunkMs / outputCount, 0.5, 5000);
        this.outputRateSamples++;
        this.msPerOutputFrame = updateEwma(
          this.msPerOutputFrame,
          sampleOutputRate,
          this.outputRateSamples
        );
      } else if (this.msPerOutputFrame === null && activeChunkMs > 0 && outputCount >= 30) {
        // Record nothing yet so a Chromium-bound intro chunk cannot poison FFmpeg output rate.
        // Note: if FFmpeg is never saturated, uniqueRate * U_chunk remains the exact runtime.
      }

      // Safety fallback: if a dedup chunk took significantly longer than netBrowserMs predicted
      // without clear bp/drain instrumentation (e.g., bundled path), treat activeMs/U_chunk as lower floor
      if (this.msPerUniqueFrame === null) {
        const fallbackRate = clamp(activeChunkMs / uniqueCount, 1, 15000);
        this.uniqueRateSamples++;
        this.msPerUniqueFrame = fallbackRate;
      }
    } else {
      // Non-dedup: every frame goes through both Chromium and FFmpeg (U == F)
      const denom = Math.max(1, this.firstFrameAtMs !== null && outputCount > 4 ? outputCount - 1 : outputCount);
      const sampleRate = clamp(activeChunkMs / denom, 1, 15000);
      this.uniqueRateSamples++;
      this.outputRateSamples++;
      this.msPerUniqueFrame = updateEwma(this.msPerUniqueFrame, sampleRate, this.uniqueRateSamples);
      this.msPerOutputFrame = updateEwma(this.msPerOutputFrame, sampleRate, this.outputRateSamples);
    }

    this.completedCount++;
    this.activeChunkIndex = -1;
    // Allow immediate refresh at chunk boundary without stale holdback
    this.lastReturnedAtMs = 0;
    return this.estimateRemainingMs(sample.nowMs, true);
  }

  public getCurrentEstimateMs(nowMs: number): number | undefined {
    return this.estimateRemainingMs(nowMs, false);
  }

  private estimateRemainingMs(nowMs: number, atChunkBoundary: boolean): number | undefined {
    const remainingChunks = this.chunks.filter((c) => !c.completed);
    if (remainingChunks.length === 0) {
      return this.getEstimatedConcatMs();
    }

    const activeChunk =
      this.activeChunkIndex >= 0 && !this.chunks[this.activeChunkIndex]?.completed
        ? this.chunks[this.activeChunkIndex]
        : null;

    let effectiveUniqueRate = this.msPerUniqueFrame;
    let effectiveOutputRate = this.msPerOutputFrame;
    const effectiveScale = this.isDedupActive && this.msPerOutputFrame !== null ? this.scaleEma : 1.0;

    if (activeChunk) {
      const { liveUniqueRate, liveOutputRate } = this.computeLiveSlopeRates(
        activeChunk,
        nowMs,
        this.lastUniqueRendered,
        this.lastOutputFramesDone,
        this.lastBackpressureWallMs
      );

      if (effectiveUniqueRate === null) {
        effectiveUniqueRate = liveUniqueRate;
      } else if (liveUniqueRate !== null && this.completedCount <= 2) {
        // Blend lightly while still early so fast body transitions adapt promptly
        effectiveUniqueRate = effectiveUniqueRate * 0.7 + liveUniqueRate * 0.3;
      }

      if (effectiveOutputRate === null) {
        effectiveOutputRate = liveOutputRate;
      } else if (liveOutputRate !== null && this.completedCount <= 2) {
        effectiveOutputRate = effectiveOutputRate * 0.7 + liveOutputRate * 0.3;
      }
    }

    // Wait until warmup finishes on chunk 0 rather than fabricating wild hour-long numbers
    if (effectiveUniqueRate === null && effectiveOutputRate === null) {
      return undefined;
    }

    const startupPerChunkMs = this.getStartupEstimateMs();
    let totalRemainingMs = 0;

    for (const chunk of remainingChunks) {
      if (activeChunk && chunk.index === activeChunk.index && !atChunkBoundary) {
        const elapsedChunkMs = Math.max(0, nowMs - this.chunkStartTimeMs);
        const predictedFullChunkMs =
          (this.firstFrameAtMs !== null
            ? clamp(this.firstFrameAtMs - this.chunkStartTimeMs, 0, 20000)
            : startupPerChunkMs) +
          this.predictChunkActiveMs(chunk, effectiveUniqueRate, effectiveOutputRate, effectiveScale);

        let chunkRemainingMs = predictedFullChunkMs - elapsedChunkMs;
        if (chunkRemainingMs < 500) {
          // If current chunk runs past prior estimate, project remaining work inside this chunk honestly
          const remUnique = Math.max(0, chunk.uniqueFrames - this.lastUniqueRendered);
          const remOutput = Math.max(0, chunk.outputFrames - this.lastOutputFramesDone);
          const fallbackRem = Math.max(
            effectiveUniqueRate !== null ? remUnique * effectiveUniqueRate : 0,
            effectiveOutputRate !== null ? remOutput * effectiveOutputRate : 0
          );
          chunkRemainingMs = Math.max(500, fallbackRem);
        }
        totalRemainingMs += chunkRemainingMs;
      } else {
        totalRemainingMs +=
          startupPerChunkMs +
          this.predictChunkActiveMs(chunk, effectiveUniqueRate, effectiveOutputRate, effectiveScale);
      }
    }

    totalRemainingMs += this.getEstimatedConcatMs();
    const rawEtaMs = Math.max(1000, Math.round(totalRemainingMs));

    // Smooth rapid jitter during steady-state intra-chunk updates
    if (
      !atChunkBoundary &&
      this.lastReturnedEtaMs !== null &&
      this.lastReturnedAtMs > 0 &&
      nowMs - this.lastReturnedAtMs < 5000
    ) {
      const elapsedSinceLast = Math.max(0, nowMs - this.lastReturnedAtMs);
      const expectedNow = Math.max(1000, this.lastReturnedEtaMs - elapsedSinceLast);
      const smoothed = Math.round(expectedNow * 0.7 + rawEtaMs * 0.3);
      this.lastReturnedEtaMs = smoothed;
      this.lastReturnedAtMs = nowMs;
      return smoothed;
    }

    this.lastReturnedEtaMs = rawEtaMs;
    this.lastReturnedAtMs = nowMs;
    return rawEtaMs;
  }

  public getDiagnostics() {
    return {
      msPerUniqueFrame: this.msPerUniqueFrame,
      msPerOutputFrame: this.msPerOutputFrame,
      startupEstimateMs: this.getStartupEstimateMs(),
      scaleEma: this.scaleEma,
      completedCount: this.completedCount,
    };
  }
}

/**
 * Estimates remaining time during final lossless stream-copy concat + faststart muxing.
 */
export function estimateConcatRemainingMs({
  elapsedMs,
  outTimeSeconds,
  totalDurationSeconds,
}: {
  elapsedMs: number;
  outTimeSeconds: number;
  totalDurationSeconds: number;
}): number | undefined {
  if (
    !Number.isFinite(elapsedMs) ||
    !Number.isFinite(outTimeSeconds) ||
    !Number.isFinite(totalDurationSeconds) ||
    totalDurationSeconds <= 0 ||
    elapsedMs < 1000 ||
    outTimeSeconds <= 2
  ) {
    return undefined;
  }
  const fraction = clamp(outTimeSeconds / totalDurationSeconds, 0.01, 0.99);
  const projectedStreamCopyMs = elapsedMs / fraction;
  const remainingCopyMs = Math.max(0, projectedStreamCopyMs - elapsedMs);
  // Add small allowance for -movflags +faststart moov atom relocation
  const faststartAllowanceMs = clamp(totalDurationSeconds * 4, 1500, 20000);
  return Math.max(1000, Math.round(remainingCopyMs + faststartAllowanceMs));
}
