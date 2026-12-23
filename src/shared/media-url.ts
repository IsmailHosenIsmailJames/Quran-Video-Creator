function safeDecodeSegment(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/**
 * Normalizes a local filesystem path or remote URL into a valid loadable URL for Electron/Chromium.
 * When running in Electron with the local streaming server, uses http://127.0.0.1:<port>/media?path=...
 * with full HTTP 206 Byte-Range streaming.
 */
export function getMediaUrl(filePath?: string | null): string {
  if (!filePath) return '';
  if (
    filePath.startsWith('http://') ||
    filePath.startsWith('https://') ||
    filePath.startsWith('data:') ||
    filePath.startsWith('blob:')
  ) {
    return filePath;
  }

  let cleanPath = filePath;
  if (cleanPath.startsWith('app-media://local/')) {
    cleanPath = safeDecodeSegment(cleanPath.slice('app-media://local'.length));
  } else if (cleanPath.startsWith('app-media://local')) {
    cleanPath = safeDecodeSegment(cleanPath.slice('app-media://local'.length));
  } else if (cleanPath.startsWith('app-media://')) {
    cleanPath = safeDecodeSegment(cleanPath.replace(/^app-media:\/\/(\/)?/, '/'));
  }

  // On Windows, if path begins with /C:, remove the leading slash.
  // On Unix (macOS/Linux), ensure it begins with a slash.
  if (/^\/[a-zA-Z]:/.test(cleanPath)) {
    cleanPath = cleanPath.slice(1);
  } else if (!/^[a-zA-Z]:/.test(cleanPath) && !cleanPath.startsWith('/')) {
    cleanPath = '/' + cleanPath;
  }

  // If local media server port is available, use direct HTTP streaming!
  const port = typeof window !== 'undefined' ? (window as any).__MEDIA_SERVER_PORT__ : 0;
  if (port && port > 0) {
    return `http://127.0.0.1:${port}/media?path=${encodeURIComponent(cleanPath)}`;
  }

  const normalized = cleanPath.replace(/\\/g, '/');
  const pathWithSlash = normalized.startsWith('/') ? normalized : `/${normalized}`;
  return `app-media://local${encodeURI(pathWithSlash).replace(/#/g, '%23').replace(/\?/g, '%3F')}`;
}
