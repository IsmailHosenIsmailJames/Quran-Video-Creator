import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFile } from 'child_process';
import { HardwareEncoderInfo, ExportQualityPreset } from '../../shared/types';

export interface VideoEncodeArgsOptions {
  resolution: '720p' | '1080p' | '4k';
  exportQuality: ExportQualityPreset;
  useHardwareEncoder: boolean;
  fps: number;
  forceSoftware?: boolean;
}

export interface VideoEncodeArgsResult {
  preInputArgs: string[];
  vfSuffix: string;
  codecArgs: string[];
  encoderUsed: HardwareEncoderInfo['encoder'];
  isHardware: boolean;
}

interface DetectedGpuHardware {
  vendor: HardwareEncoderInfo['vendor'];
  vramMB: number | null;
  vaapiDevice?: string;
}

function execFileAsync(
  file: string,
  args: string[],
  timeoutMs = 5000
): Promise<{ ok: boolean; stdout: string; stderr: string }> {
  return new Promise((resolve) => {
    try {
      execFile(file, args, { timeout: timeoutMs, windowsHide: true }, (err, stdout, stderr) => {
        resolve({
          ok: !err,
          stdout: String(stdout || ''),
          stderr: String(stderr || ''),
        });
      });
    } catch {
      resolve({ ok: false, stdout: '', stderr: '' });
    }
  });
}

class HardwareAccelService {
  private cachedInfo: HardwareEncoderInfo | null = null;
  private detectPromise: Promise<HardwareEncoderInfo> | null = null;

  public async findSystemFfmpeg(): Promise<string | null> {
    const candidates: string[] = [];
    if (process.env.FFMPEG_PATH) {
      candidates.push(process.env.FFMPEG_PATH);
    }

    if (process.platform === 'win32') {
      const whereRes = await execFileAsync('where', ['ffmpeg'], 3000);
      if (whereRes.ok) {
        for (const line of whereRes.stdout.split(/\r?\n/)) {
          const trimmed = line.trim();
          if (trimmed) candidates.push(trimmed);
        }
      }
      candidates.push(
        'C:\\Program Files\\ffmpeg\\bin\\ffmpeg.exe',
        'C:\\ffmpeg\\bin\\ffmpeg.exe'
      );
    } else {
      const whichRes = await execFileAsync('which', ['ffmpeg'], 3000);
      if (whichRes.ok) {
        const trimmed = whichRes.stdout.trim();
        if (trimmed) candidates.push(trimmed);
      }
      candidates.push(
        '/usr/bin/ffmpeg',
        '/usr/local/bin/ffmpeg',
        '/opt/homebrew/bin/ffmpeg'
      );
    }

    const seen = new Set<string>();
    for (const candidate of candidates) {
      if (!candidate || seen.has(candidate)) continue;
      seen.add(candidate);
      if (path.isAbsolute(candidate) && !fs.existsSync(candidate)) continue;
      const ver = await execFileAsync(candidate, ['-hide_banner', '-version'], 4000);
      if (ver.ok && ver.stdout.toLowerCase().includes('ffmpeg version')) {
        return candidate;
      }
    }

    return null;
  }

  private detectGpuHardware(): DetectedGpuHardware {
    if (process.platform === 'darwin') {
      return { vendor: 'apple', vramMB: null };
    }

    if (process.platform !== 'linux') {
      return { vendor: 'cpu', vramMB: null };
    }

    let vendor: HardwareEncoderInfo['vendor'] = 'cpu';
    let vramMB: number | null = null;
    let vaapiDevice: string | undefined;

    try {
      const driDir = '/dev/dri';
      if (fs.existsSync(driDir)) {
        const renderNodes = fs
          .readdirSync(driDir)
          .filter((name) => /^renderD\d+$/.test(name))
          .sort();
        for (const node of renderNodes) {
          const fullPath = path.join(driDir, node);
          try {
            fs.accessSync(fullPath, fs.constants.R_OK | fs.constants.W_OK);
            vaapiDevice = fullPath;
            break;
          } catch {
            // Try next render node
          }
        }
      }
    } catch {
      // Ignore DRM read errors
    }

    try {
      const drmSys = '/sys/class/drm';
      if (fs.existsSync(drmSys)) {
        const cards = fs
          .readdirSync(drmSys)
          .filter((name) => /^card\d+$/.test(name))
          .sort();

        for (const card of cards) {
          const deviceDir = path.join(drmSys, card, 'device');
          const vendorPath = path.join(deviceDir, 'vendor');
          if (!fs.existsSync(vendorPath)) continue;

          const vendorHex = fs.readFileSync(vendorPath, 'utf8').trim().toLowerCase();
          let detectedVendor: HardwareEncoderInfo['vendor'] = 'cpu';
          if (vendorHex === '0x1002') detectedVendor = 'amd';
          else if (vendorHex === '0x10de') detectedVendor = 'nvidia';
          else if (vendorHex === '0x8086') detectedVendor = 'intel';

          if (detectedVendor === 'cpu') continue;

          // Prefer discrete NVIDIA/AMD card if multiple GPUs exist
          if (vendor === 'cpu' || detectedVendor === 'nvidia') {
            vendor = detectedVendor;
            const vramPath = path.join(deviceDir, 'mem_info_vram_total');
            if (fs.existsSync(vramPath)) {
              const bytes = Number(fs.readFileSync(vramPath, 'utf8').trim());
              if (Number.isFinite(bytes) && bytes > 0) {
                vramMB = Math.round(bytes / (1024 * 1024));
              }
            }
          }
        }
      }
    } catch {
      // Ignore sysfs errors
    }

    return { vendor, vramMB, vaapiDevice };
  }

  private async smokeTestEncoder(
    ffmpegPath: string,
    candidate: HardwareEncoderInfo['encoder'],
    vaapiDevice?: string
  ): Promise<boolean> {
    let args: string[] = [];

    if (candidate === 'h264_vaapi') {
      if (!vaapiDevice) return false;
      args = [
        '-hide_banner',
        '-loglevel',
        'error',
        '-y',
        '-vaapi_device',
        vaapiDevice,
        '-f',
        'lavfi',
        '-i',
        'color=c=black:s=256x256:d=0.05:r=30',
        '-vf',
        'format=nv12,hwupload',
        '-c:v',
        'h264_vaapi',
        '-frames:v',
        '1',
        '-f',
        'null',
        '-',
      ];
    } else if (candidate === 'h264_nvenc') {
      args = [
        '-hide_banner',
        '-loglevel',
        'error',
        '-y',
        '-f',
        'lavfi',
        '-i',
        'color=c=black:s=256x256:d=0.05:r=30',
        '-pix_fmt',
        'yuv420p',
        '-c:v',
        'h264_nvenc',
        '-frames:v',
        '1',
        '-f',
        'null',
        '-',
      ];
    } else if (candidate === 'h264_amf') {
      args = [
        '-hide_banner',
        '-loglevel',
        'error',
        '-y',
        '-f',
        'lavfi',
        '-i',
        'color=c=black:s=256x256:d=0.05:r=30',
        '-pix_fmt',
        'yuv420p',
        '-c:v',
        'h264_amf',
        '-frames:v',
        '1',
        '-f',
        'null',
        '-',
      ];
    } else if (candidate === 'h264_qsv') {
      args = [
        '-hide_banner',
        '-loglevel',
        'error',
        '-y',
        '-f',
        'lavfi',
        '-i',
        'color=c=black:s=256x256:d=0.05:r=30',
        '-pix_fmt',
        'nv12',
        '-c:v',
        'h264_qsv',
        '-frames:v',
        '1',
        '-f',
        'null',
        '-',
      ];
    } else if (candidate === 'h264_videotoolbox') {
      args = [
        '-hide_banner',
        '-loglevel',
        'error',
        '-y',
        '-f',
        'lavfi',
        '-i',
        'color=c=black:s=256x256:d=0.05:r=30',
        '-pix_fmt',
        'yuv420p',
        '-c:v',
        'h264_videotoolbox',
        '-frames:v',
        '1',
        '-f',
        'null',
        '-',
      ];
    } else {
      args = [
        '-hide_banner',
        '-loglevel',
        'error',
        '-y',
        '-f',
        'lavfi',
        '-i',
        'color=c=black:s=256x256:d=0.05:r=30',
        '-pix_fmt',
        'yuv420p',
        '-c:v',
        'libx264',
        '-preset',
        'ultrafast',
        '-frames:v',
        '1',
        '-f',
        'null',
        '-',
      ];
    }

    const res = await execFileAsync(ffmpegPath, args, 5000);
    return res.ok;
  }

  private getDisplayName(encoder: HardwareEncoderInfo['encoder']): string {
    switch (encoder) {
      case 'h264_vaapi':
        return 'AMD VAAPI (h264_vaapi)';
      case 'h264_nvenc':
        return 'NVIDIA NVENC (h264_nvenc)';
      case 'h264_amf':
        return 'AMD AMF (h264_amf)';
      case 'h264_qsv':
        return 'Intel QSV (h264_qsv)';
      case 'h264_videotoolbox':
        return 'Apple VideoToolbox';
      case 'libx264':
      default:
        return 'CPU x264';
    }
  }

  private computeConcurrencyTuning(
    vendor: HardwareEncoderInfo['vendor'],
    vramMB: number | null
  ): {
    recommendedConcurrency: number;
    recommended4kConcurrency: number;
    chromiumGl: 'angle' | null;
  } {
    const cpuCount = os.cpus().length || 4;
    const physicalCores = Math.max(2, Math.floor(cpuCount / 2));

    if (vramMB !== null && vramMB <= 1024) {
      return {
        recommendedConcurrency: Math.min(4, Math.max(2, physicalCores - 1)),
        recommended4kConcurrency: 2,
        chromiumGl: null,
      };
    }

    if (vendor === 'nvidia' || (vramMB !== null && vramMB >= 4096)) {
      return {
        recommendedConcurrency: Math.min(8, Math.max(3, cpuCount - 2)),
        recommended4kConcurrency: Math.min(4, Math.max(2, physicalCores)),
        chromiumGl: process.platform === 'darwin' ? 'angle' : null,
      };
    }

    return {
      recommendedConcurrency: Math.min(6, Math.max(2, physicalCores)),
      recommended4kConcurrency: Math.min(3, Math.max(2, Math.floor(physicalCores / 2))),
      chromiumGl: process.platform === 'darwin' ? 'angle' : null,
    };
  }

  public async detectHardwareEncoder(forceRefresh = false): Promise<HardwareEncoderInfo> {
    if (!forceRefresh && this.cachedInfo) {
      return this.cachedInfo;
    }
    if (!forceRefresh && this.detectPromise) {
      return this.detectPromise;
    }

    this.detectPromise = (async () => {
      const systemFfmpeg = await this.findSystemFfmpeg();
      const hw = this.detectGpuHardware();

      if (!systemFfmpeg) {
        const tuning = this.computeConcurrencyTuning(hw.vendor, hw.vramMB);
        const fallbackInfo: HardwareEncoderInfo = {
          ffmpegPath: 'ffmpeg',
          isSystemFfmpeg: false,
          encoder: process.platform === 'darwin' ? 'h264_videotoolbox' : 'libx264',
          displayName: process.platform === 'darwin' ? 'Apple VideoToolbox' : 'CPU x264',
          vendor: hw.vendor,
          isHardware: process.platform === 'darwin',
          vaapiDevice: hw.vaapiDevice,
          hwDecodeAccel: process.platform === 'darwin' ? 'videotoolbox' : null,
          vramMB: hw.vramMB,
          recommendedConcurrency: tuning.recommendedConcurrency,
          recommended4kConcurrency: tuning.recommended4kConcurrency,
          chromiumGl: tuning.chromiumGl,
          supportsHybridCompositor: false,
        };
        this.cachedInfo = fallbackInfo;
        return fallbackInfo;
      }

      const candidates: HardwareEncoderInfo['encoder'][] =
        process.platform === 'darwin'
          ? ['h264_videotoolbox', 'libx264']
          : process.platform === 'win32'
          ? ['h264_nvenc', 'h264_amf', 'h264_qsv', 'libx264']
          : ['h264_nvenc', 'h264_vaapi', 'h264_qsv', 'libx264'];

      let selectedEncoder: HardwareEncoderInfo['encoder'] = 'libx264';
      for (const candidate of candidates) {
        if (candidate === 'libx264') {
          selectedEncoder = 'libx264';
          break;
        }
        const ok = await this.smokeTestEncoder(systemFfmpeg, candidate, hw.vaapiDevice);
        if (ok) {
          selectedEncoder = candidate;
          break;
        }
      }

      let effectiveVendor = hw.vendor;
      if (effectiveVendor === 'cpu') {
        if (selectedEncoder === 'h264_nvenc') effectiveVendor = 'nvidia';
        else if (selectedEncoder === 'h264_amf' || selectedEncoder === 'h264_vaapi') effectiveVendor = 'amd';
        else if (selectedEncoder === 'h264_qsv') effectiveVendor = 'intel';
        else if (selectedEncoder === 'h264_videotoolbox') effectiveVendor = 'apple';
      }

      const hwDecodeAccel: HardwareEncoderInfo['hwDecodeAccel'] =
        selectedEncoder === 'h264_vaapi'
          ? 'vaapi'
          : selectedEncoder === 'h264_nvenc'
          ? 'cuda'
          : selectedEncoder === 'h264_amf'
          ? 'd3d11va'
          : selectedEncoder === 'h264_qsv'
          ? 'qsv'
          : selectedEncoder === 'h264_videotoolbox'
          ? 'videotoolbox'
          : null;

      const tuning = this.computeConcurrencyTuning(effectiveVendor, hw.vramMB);

      let displayName = this.getDisplayName(selectedEncoder);
      if (selectedEncoder === 'h264_vaapi' && effectiveVendor === 'intel') {
        displayName = 'Intel VAAPI (h264_vaapi)';
      }

      const info: HardwareEncoderInfo = {
        ffmpegPath: systemFfmpeg,
        isSystemFfmpeg: true,
        encoder: selectedEncoder,
        displayName,
        vendor: effectiveVendor,
        isHardware: selectedEncoder !== 'libx264',
        vaapiDevice: selectedEncoder === 'h264_vaapi' ? hw.vaapiDevice : undefined,
        hwDecodeAccel,
        vramMB: hw.vramMB,
        recommendedConcurrency: tuning.recommendedConcurrency,
        recommended4kConcurrency: tuning.recommended4kConcurrency,
        chromiumGl: tuning.chromiumGl,
        supportsHybridCompositor: true,
      };

      this.cachedInfo = info;
      return info;
    })();

    try {
      return await this.detectPromise;
    } finally {
      this.detectPromise = null;
    }
  }

  public buildVideoEncodeArgs(
    hwInfo: HardwareEncoderInfo,
    opts: VideoEncodeArgsOptions
  ): VideoEncodeArgsResult {
    const fps = opts.fps || 30;
    const gopSize = String(Math.max(15, Math.round(fps * 2)));
    const is4K = opts.resolution === '4k';
    const is720p = opts.resolution === '720p';
    const quality = opts.exportQuality || 'balanced';

    const shouldUseSoftware =
      Boolean(opts.forceSoftware) ||
      !opts.useHardwareEncoder ||
      quality === 'master' ||
      !hwInfo.isHardware;

    const targetEncoder: HardwareEncoderInfo['encoder'] = shouldUseSoftware
      ? 'libx264'
      : hwInfo.encoder;

    const commonH264Tail = [
      '-profile:v',
      'high',
      '-g',
      gopSize,
      '-video_track_timescale',
      '90000',
    ];

    if (targetEncoder === 'libx264') {
      const preset =
        quality === 'fast'
          ? 'ultrafast'
          : quality === 'master'
          ? 'medium'
          : 'veryfast';

      const crf = is4K
        ? quality === 'fast'
          ? 22
          : quality === 'master'
          ? 15
          : 18
        : is720p
        ? quality === 'fast'
          ? 26
          : quality === 'master'
          ? 19
          : 23
        : quality === 'fast'
        ? 25
        : quality === 'master'
        ? 18
        : 22;

      return {
        preInputArgs: [],
        vfSuffix: 'format=yuv420p',
        codecArgs: [
          '-c:v',
          'libx264',
          '-preset',
          preset,
          '-crf',
          String(crf),
          '-pix_fmt',
          'yuv420p',
          ...commonH264Tail,
        ],
        encoderUsed: 'libx264',
        isHardware: false,
      };
    }

    if (targetEncoder === 'h264_vaapi') {
      const qp = is4K
        ? quality === 'fast'
          ? 23
          : 19
        : is720p
        ? quality === 'fast'
          ? 26
          : 22
        : quality === 'fast'
        ? 25
        : 21;

      const device = hwInfo.vaapiDevice || '/dev/dri/renderD128';
      return {
        preInputArgs: ['-vaapi_device', device],
        vfSuffix: 'format=nv12,hwupload',
        codecArgs: [
          '-c:v',
          'h264_vaapi',
          '-qp',
          String(qp),
          '-bf',
          '0',
          ...commonH264Tail,
        ],
        encoderUsed: 'h264_vaapi',
        isHardware: true,
      };
    }

    if (targetEncoder === 'h264_nvenc') {
      const preset = quality === 'fast' ? 'p2' : 'p4';
      const cq = is4K ? (quality === 'fast' ? 23 : 19) : is720p ? (quality === 'fast' ? 26 : 22) : quality === 'fast' ? 25 : 21;
      const bitrate = is4K ? (quality === 'fast' ? '24M' : '36M') : is720p ? (quality === 'fast' ? '4.5M' : '6.5M') : quality === 'fast' ? '8M' : '13M';
      const maxrate = is4K ? '48M' : is720p ? '9M' : '18M';

      return {
        preInputArgs: [],
        vfSuffix: 'format=yuv420p',
        codecArgs: [
          '-c:v',
          'h264_nvenc',
          '-preset',
          preset,
          '-rc',
          'vbr',
          '-cq',
          String(cq),
          '-b:v',
          bitrate,
          '-maxrate',
          maxrate,
          '-pix_fmt',
          'yuv420p',
          ...commonH264Tail,
        ],
        encoderUsed: 'h264_nvenc',
        isHardware: true,
      };
    }

    if (targetEncoder === 'h264_amf') {
      const amfQuality = quality === 'fast' ? 'speed' : 'balanced';
      const qp = is4K ? (quality === 'fast' ? 23 : 19) : is720p ? (quality === 'fast' ? 26 : 22) : quality === 'fast' ? 25 : 21;

      return {
        preInputArgs: [],
        vfSuffix: 'format=yuv420p',
        codecArgs: [
          '-c:v',
          'h264_amf',
          '-quality',
          amfQuality,
          '-rc',
          'cqp',
          '-qp_i',
          String(qp),
          '-qp_p',
          String(qp),
          '-pix_fmt',
          'yuv420p',
          ...commonH264Tail,
        ],
        encoderUsed: 'h264_amf',
        isHardware: true,
      };
    }

    if (targetEncoder === 'h264_qsv') {
      const preset = quality === 'fast' ? 'veryfast' : 'fast';
      const globalQuality = is4K ? (quality === 'fast' ? 23 : 19) : is720p ? (quality === 'fast' ? 26 : 22) : quality === 'fast' ? 25 : 21;

      return {
        preInputArgs: [],
        vfSuffix: 'format=nv12',
        codecArgs: [
          '-c:v',
          'h264_qsv',
          '-preset',
          preset,
          '-global_quality',
          String(globalQuality),
          '-pix_fmt',
          'nv12',
          ...commonH264Tail,
        ],
        encoderUsed: 'h264_qsv',
        isHardware: true,
      };
    }

    // h264_videotoolbox
    const vtBitrate = is4K
      ? quality === 'fast'
        ? '24M'
        : '36M'
      : is720p
      ? quality === 'fast'
        ? '4.5M'
        : '6.5M'
      : quality === 'fast'
      ? '8M'
      : '13M';

    return {
      preInputArgs: [],
      vfSuffix: 'format=yuv420p',
      codecArgs: [
        '-c:v',
        'h264_videotoolbox',
        '-b:v',
        vtBitrate,
        '-allow_sw',
        '1',
        '-pix_fmt',
        'yuv420p',
        ...commonH264Tail,
      ],
      encoderUsed: 'h264_videotoolbox',
      isHardware: true,
    };
  }
}

export const hwAccelService = new HardwareAccelService();
