const PDF_PATH_REGEX = /\.pdf(?:$|[?#])/i;

export function buildPdfViewerUrl(src?: string): string {
  const baseUrl = chrome.runtime.getURL('tabs/pdf-viewer.html');
  if (!src) {
    return baseUrl;
  }

  return `${baseUrl}?src=${encodeURIComponent(src)}`;
}

export function isPdfTabUrl(url?: string): boolean {
  if (!url) {
    return false;
  }

  if (url.includes('tabs/pdf-viewer.html')) {
    return false;
  }

  try {
    const parsed = new URL(url);
    if (!['http:', 'https:', 'file:'].includes(parsed.protocol)) {
      return false;
    }

    const pathname = parsed.pathname.toLowerCase();
    if (PDF_PATH_REGEX.test(pathname) || PDF_PATH_REGEX.test(url.toLowerCase())) {
      return true;
    }

    if (pathname.includes('/pdf/')) {
      return true;
    }

    const host = parsed.hostname.toLowerCase();
    if (host === 'arxiv.org' && pathname.startsWith('/pdf/')) {
      return true;
    }

    if (host.endsWith('ieee.org') && pathname.includes('/stamp/stamp.jsp')) {
      return true;
    }

    if (host === 'openreview.net' && pathname === '/pdf') {
      return true;
    }

    const formatParam = parsed.searchParams.get('format')?.toLowerCase();
    if (formatParam === 'pdf') {
      return true;
    }

    return parsed.search.toLowerCase().includes('stamppdf');
  } catch {
    return PDF_PATH_REGEX.test(url);
  }
}

export function extractPdfDisplayName(src?: string, fallbackName = 'Document.pdf'): string {
  if (!src) {
    return fallbackName;
  }

  try {
    const parsed = new URL(src);
    const segments = parsed.pathname.split('/').filter(Boolean);
    const last = segments[segments.length - 1];
    if (last) {
      return decodeURIComponent(last);
    }
    return parsed.hostname || fallbackName;
  } catch {
    return fallbackName;
  }
}
