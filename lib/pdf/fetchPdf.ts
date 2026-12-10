export interface FetchedPdfResult {
  bytes: Uint8Array;
  resolvedUrl: string;
  title?: string;
}

const MAX_HTML_REDIRECT_DEPTH = 2;

const PDF_IFRAME_SRC_REGEX = /getpdf|stamppdf|\.pdf(?:$|[?#])|\/pdf(?:$|[/?#])|format=pdf/i;
const GENERIC_PDF_PAGE_TITLE_REGEX = /^ieee xplore full-text pdf:?$/i;
const HTML_START_PREFIX_REGEX = /^(?:<!doctype|<html|<head|<body|<iframe|<frameset|<script)/i;
const META_REFRESH_URL_REGEX = /url\s*=\s*['"]?([^'";\s>]+)['"]?/i;
const INLINE_STAMP_PDF_REGEX = /(?:https?:\/\/[^"'\s<>]+)?\/?stampPDF\/getPDF\.jsp[^"'\s<>]*/i;
const INLINE_ABS_PDF_REGEX = /https?:\/\/[^"'\s<>]+\.pdf(?:\?[^"'\s<>]*)?/i;

function hasPdfMagicHeader(bytes: Uint8Array): boolean {
  const limit = Math.min(bytes.length, 1024);
  for (let i = 0; i <= limit - 5; i += 1) {
    if (
      bytes[i] === 0x25 && // %
      bytes[i + 1] === 0x50 && // P
      bytes[i + 2] === 0x44 && // D
      bytes[i + 3] === 0x46 && // F
      bytes[i + 4] === 0x2d // -
    ) {
      return true;
    }
  }
  return false;
}

function looksLikeHtml(contentType: string, bytes: Uint8Array): boolean {
  const normalizedType = contentType.toLowerCase();
  if (normalizedType.includes('text/html') || normalizedType.includes('application/xhtml')) {
    return true;
  }

  const prefixBytes = bytes.subarray(0, Math.min(bytes.length, 256));
  const prefixText = new TextDecoder('utf-8', { fatal: false }).decode(prefixBytes).trimStart();
  return HTML_START_PREFIX_REGEX.test(prefixText);
}

function decodeHtmlEntities(raw: string): string {
  return raw.replace(/&amp;/gi, '&').trim();
}

function resolveCandidateUrl(candidate: string | null | undefined, baseUrl: string): string | null {
  if (!candidate) {
    return null;
  }

  const normalized = decodeHtmlEntities(candidate);
  if (!normalized) {
    return null;
  }

  const lower = normalized.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('about:') ||
    lower.startsWith('data:') ||
    lower.startsWith('blob:')
  ) {
    return null;
  }

  try {
    const resolved = new URL(normalized, baseUrl).href;
    if (resolved === baseUrl) {
      return null;
    }
    return resolved;
  } catch {
    return null;
  }
}

function extractEmbeddedPdfFromHtml(
  html: string,
  baseUrl: string
): { pdfUrl: string | null; pageTitle?: string } {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const rawTitle = doc.title?.trim() || '';
  const pageTitle =
    rawTitle && !GENERIC_PDF_PAGE_TITLE_REGEX.test(rawTitle) ? rawTitle : undefined;

  const frames = doc.querySelectorAll('iframe[src], frame[src]');
  for (const frame of frames) {
    const src = frame.getAttribute('src');
    if (src && PDF_IFRAME_SRC_REGEX.test(src)) {
      const resolved = resolveCandidateUrl(src, baseUrl);
      if (resolved) {
        return { pdfUrl: resolved, pageTitle };
      }
    }
  }

  const embedCandidates = [
    doc.querySelector('embed[type="application/pdf" i][src]')?.getAttribute('src'),
    doc.querySelector('embed[src*=".pdf" i]')?.getAttribute('src'),
    doc.querySelector('object[type="application/pdf" i][data]')?.getAttribute('data'),
    doc.querySelector('object[data*=".pdf" i]')?.getAttribute('data'),
    doc.querySelector('meta[name="citation_pdf_url" i][content]')?.getAttribute('content'),
  ];

  for (const candidate of embedCandidates) {
    const resolved = resolveCandidateUrl(candidate, baseUrl);
    if (resolved) {
      return { pdfUrl: resolved, pageTitle };
    }
  }

  const metaRefresh = doc
    .querySelector('meta[http-equiv="refresh" i][content]')
    ?.getAttribute('content');
  if (metaRefresh) {
    const refreshMatch = META_REFRESH_URL_REGEX.exec(metaRefresh);
    const resolved = resolveCandidateUrl(refreshMatch?.[1], baseUrl);
    if (resolved) {
      return { pdfUrl: resolved, pageTitle };
    }
  }

  const stampMatch = INLINE_STAMP_PDF_REGEX.exec(html);
  const stampResolved = resolveCandidateUrl(stampMatch?.[0], baseUrl);
  if (stampResolved) {
    return { pdfUrl: stampResolved, pageTitle };
  }

  const absPdfMatch = INLINE_ABS_PDF_REGEX.exec(html);
  const absPdfResolved = resolveCandidateUrl(absPdfMatch?.[0], baseUrl);
  if (absPdfResolved) {
    return { pdfUrl: absPdfResolved, pageTitle };
  }

  return { pdfUrl: null, pageTitle };
}

export async function fetchPdfBytes(srcUrl: string, depth = 0): Promise<FetchedPdfResult> {
  const response = await fetch(srcUrl, { credentials: 'include', redirect: 'follow' });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const resolvedUrl = response.url || srcUrl;
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (hasPdfMagicHeader(bytes)) {
    return { bytes, resolvedUrl };
  }

  const contentType = response.headers.get('content-type') || '';
  if (depth < MAX_HTML_REDIRECT_DEPTH && looksLikeHtml(contentType, bytes)) {
    const html = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
    const { pdfUrl, pageTitle } = extractEmbeddedPdfFromHtml(html, resolvedUrl);
    if (pdfUrl) {
      const nested = await fetchPdfBytes(pdfUrl, depth + 1);
      return {
        ...nested,
        title: nested.title || pageTitle,
      };
    }
  }

  throw new Error('Response is not a valid PDF document');
}
