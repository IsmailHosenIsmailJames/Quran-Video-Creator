import http from 'http';
import fs from 'fs';
import path from 'path';
import { app } from 'electron';
import { recitationService } from './recitation-service';

class LocalMediaServer {
  private server: http.Server | null = null;
  private port: number = 0;

  public async start(): Promise<number> {
    if (this.server && this.port > 0) {
      return this.port;
    }

    return new Promise((resolve, reject) => {
      this.server = http.createServer(async (req, res) => {
        // Universal CORS headers
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', '*');

        if (req.method === 'OPTIONS') {
          res.writeHead(204);
          res.end();
          return;
        }

        try {
          const parsedUrl = new URL(req.url || '', `http://127.0.0.1:${this.port}`);
          let filePath = parsedUrl.searchParams.get('path');

          if (!filePath && parsedUrl.pathname.startsWith('/media/')) {
            const rawSeg = parsedUrl.pathname.slice('/media/'.length);
            try {
              filePath = decodeURIComponent(rawSeg);
            } catch {
              filePath = rawSeg;
            }
          }

          if (!filePath) {
            res.writeHead(400, { 'Content-Type': 'text/plain' });
            res.end('Missing media path parameter');
            return;
          }

          // Note: URL.searchParams.get() already URL-decodes once; do NOT decodeURIComponent again
          // or filenames containing literal '%' will throw URIError / HTTP 500.

          // If file does not exist yet or is incomplete, check if it's a known recitation audio path
          let fileExists = false;
          try {
            fileExists = fs.existsSync(filePath) && fs.statSync(filePath).size > 512;
          } catch {}

          if (!fileExists) {
            const remoteUrl = recitationService.getRemoteUrlForPath(filePath);
            if (remoteUrl) {
              await recitationService.ensureAudioCached(remoteUrl, filePath);
            }
          }

          if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
            const clean = filePath.replace(/^\/+/, '');
            const candidates = [
              path.join(process.resourcesPath, clean),
              path.join(process.resourcesPath, filePath),
              path.join(app.getAppPath(), 'dist', clean),
              path.join(app.getAppPath(), 'public', clean),
              path.join(app.getAppPath(), clean),
              path.join(__dirname, '../../dist', clean),
              path.join(process.cwd(), 'public', clean),
              path.join(process.cwd(), clean),
            ];
            for (const cand of candidates) {
              try {
                if (fs.existsSync(cand) && fs.statSync(cand).isFile()) {
                  filePath = cand;
                  break;
                }
              } catch {}
            }
          }

          if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
            res.writeHead(404, { 'Content-Type': 'text/plain' });
            res.end(`File not found: ${filePath}`);
            return;
          }

          const stat = fs.statSync(filePath);
          const fileSize = stat.size;
          const ext = path.extname(filePath).toLowerCase();

          // MIME resolution
          let contentType = 'application/octet-stream';
          if (ext === '.mp4') contentType = 'video/mp4';
          else if (ext === '.webm') contentType = 'video/webm';
          else if (ext === '.mov') contentType = 'video/quicktime';
          else if (ext === '.mp3') contentType = 'audio/mpeg';
          else if (ext === '.m4a') contentType = 'audio/mp4';
          else if (ext === '.wav') contentType = 'audio/wav';
          else if (ext === '.aac') contentType = 'audio/aac';
          else if (ext === '.ogg') contentType = 'audio/ogg';
          else if (ext === '.flac') contentType = 'audio/flac';
          else if (ext === '.png') contentType = 'image/png';
          else if (ext === '.jpg' || ext === '.jpeg') contentType = 'image/jpeg';
          else if (ext === '.webp') contentType = 'image/webp';
          else if (ext === '.svg') contentType = 'image/svg+xml';
          else if (ext === '.woff2') contentType = 'font/woff2';
          else if (ext === '.ttf') contentType = 'font/ttf';
          else if (ext === '.otf') contentType = 'font/otf';

          if (req.method === 'HEAD') {
            res.writeHead(200, {
              'Content-Length': fileSize,
              'Accept-Ranges': 'bytes',
              'Content-Type': contentType,
            });
            res.end();
            return;
          }

          // Handle HTTP 206 Partial Content for video seeking
          const range = req.headers.range;
          if (range && range.startsWith('bytes=')) {
            const rawRange = range.replace(/bytes=/, '').trim();
            const parts = rawRange.split('-');
            let start = 0;
            let end = fileSize - 1;

            if (parts[0] === '') {
              // Suffix range: bytes=-500 (last 500 bytes)
              start = Math.max(0, fileSize - (parseInt(parts[1], 10) || 0));
            } else {
              start = parseInt(parts[0], 10) || 0;
              if (parts[1]) {
                end = Math.min(fileSize - 1, parseInt(parts[1], 10));
              }
            }

            if (start >= fileSize || end >= fileSize || start > end) {
              res.writeHead(416, {
                'Content-Range': `bytes */${fileSize}`,
              });
              res.end();
              return;
            }

            const chunkSize = end - start + 1;
            const stream = fs.createReadStream(filePath, { start, end });
            res.writeHead(206, {
              'Content-Range': `bytes ${start}-${end}/${fileSize}`,
              'Accept-Ranges': 'bytes',
              'Content-Length': chunkSize,
              'Content-Type': contentType,
            });
            stream.pipe(res);

            const cleanup = () => {
              stream.destroy();
            };
            req.on('close', cleanup);
            res.on('close', cleanup);
          } else {
            res.writeHead(200, {
              'Content-Length': fileSize,
              'Accept-Ranges': 'bytes',
              'Content-Type': contentType,
            });
            const stream = fs.createReadStream(filePath);
            stream.pipe(res);

            const cleanup = () => {
              stream.destroy();
            };
            req.on('close', cleanup);
            res.on('close', cleanup);
          }
        } catch (err: any) {
          console.error('[LocalMediaServer] Error serving file:', err);
          res.writeHead(500, { 'Content-Type': 'text/plain' });
          res.end(err?.message || 'Internal server error');
        }
      });

      // Listen on localhost with OS-assigned free port (port 0)
      this.server.listen(0, '127.0.0.1', () => {
        const addr = this.server?.address();
        if (addr && typeof addr === 'object') {
          this.port = addr.port;
          console.log(`📡 Local media streaming server running at http://127.0.0.1:${this.port}`);
          resolve(this.port);
        } else {
          reject(new Error('Failed to obtain local media server port'));
        }
      });

      this.server.on('error', (err) => {
        reject(err);
      });
    });
  }

  public getMediaUrl(absoluteFilePath?: string | null): string {
    if (!absoluteFilePath) return '';
    if (
      absoluteFilePath.startsWith('http://') ||
      absoluteFilePath.startsWith('https://') ||
      absoluteFilePath.startsWith('data:') ||
      absoluteFilePath.startsWith('blob:')
    ) {
      return absoluteFilePath;
    }

    let cleanPath = absoluteFilePath;
    const decodeOnce = (v: string) => {
      try {
        return decodeURIComponent(v);
      } catch {
        return v;
      }
    };
    if (cleanPath.startsWith('app-media://local/')) {
      cleanPath = decodeOnce(cleanPath.slice('app-media://local'.length));
    } else if (cleanPath.startsWith('app-media://local')) {
      cleanPath = decodeOnce(cleanPath.slice('app-media://local'.length));
    } else if (cleanPath.startsWith('app-media://')) {
      cleanPath = decodeOnce(cleanPath.replace(/^app-media:\/\/(\/)?/, '/'));
    }

    // On Windows, if path begins with /C:, remove the leading slash.
    // On Unix (macOS/Linux), ensure it begins with a slash.
    if (/^\/[a-zA-Z]:/.test(cleanPath)) {
      cleanPath = cleanPath.slice(1);
    } else if (!/^[a-zA-Z]:/.test(cleanPath) && !cleanPath.startsWith('/')) {
      cleanPath = '/' + cleanPath;
    }

    return `http://127.0.0.1:${this.port}/media?path=${encodeURIComponent(cleanPath)}`;
  }

  public getPort(): number {
    return this.port;
  }

  public stop(): void {
    if (this.server) {
      this.server.close();
      this.server = null;
      this.port = 0;
    }
  }
}

export const localMediaServer = new LocalMediaServer();
