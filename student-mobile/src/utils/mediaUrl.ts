const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1']);

function extractGoogleDriveFileId(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase();
    if (!host.includes('drive.google.com')) return null;

    const pathMatch = parsed.pathname.match(/\/file\/d\/([^/]+)/);
    if (pathMatch?.[1]) return pathMatch[1];

    const queryId = parsed.searchParams.get('id');
    if (queryId) return queryId;

    return null;
  } catch {
    return null;
  }
}

function isPrivateOrLocalHostname(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (LOCAL_HOSTS.has(host)) return true;
  if (host.endsWith('.local')) return true;
  if (/^10\./.test(host)) return true;
  if (/^192\.168\./.test(host)) return true;
  if (/^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(host)) return true;
  return false;
}

export function normalizeRemoteImageUrl(rawUrl?: string, apiBaseUrl?: string): string {
  return normalizeRemoteImageUrlWithBase(rawUrl, apiBaseUrl);
}

export function normalizeRemoteImageUrlWithBase(rawUrl?: string, apiBaseUrl?: string): string {
  const input = String(rawUrl || '').trim();
  if (!input) return '';

  const withScheme = input.startsWith('//') ? `https:${input}` : input;

  if (withScheme.startsWith('/')) {
    try {
      if (apiBaseUrl) {
        const base = new URL(apiBaseUrl);
        return new URL(withScheme, base.origin).toString();
      }
    } catch {
      return withScheme;
    }
  }

  const tryParse = (value: string): URL | null => {
    try {
      return new URL(value);
    } catch {
      return null;
    }
  };

  let parsed = tryParse(withScheme);
  if (!parsed && !/^https?:\/\//i.test(withScheme)) {
    parsed = tryParse(`https://${withScheme}`);
  }

  if (!parsed) return withScheme;

  if (parsed.hostname.includes('google.') && parsed.pathname.includes('/imgres')) {
    const imgUrl = parsed.searchParams.get('imgurl');
    if (imgUrl) {
      return normalizeRemoteImageUrlWithBase(decodeURIComponent(imgUrl), apiBaseUrl);
    }
  }

  const driveId = extractGoogleDriveFileId(parsed.toString());
  if (driveId) {
    return `https://drive.google.com/uc?export=view&id=${driveId}`;
  }

  if (parsed.protocol === 'http:' && !isPrivateOrLocalHostname(parsed.hostname)) {
    parsed.protocol = 'https:';
  }

  if (isPrivateOrLocalHostname(parsed.hostname) && apiBaseUrl) {
    try {
      const base = new URL(apiBaseUrl);
      return new URL(parsed.pathname + parsed.search + parsed.hash, base.origin).toString();
    } catch {
      return parsed.toString();
    }
  }

  return parsed.toString();
}
