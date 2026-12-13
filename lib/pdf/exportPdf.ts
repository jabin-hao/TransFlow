import type { PdfParagraph } from './extractParagraphs';

export interface ExportPdfOptions {
  docTitle: string;
  numPages: number;
  paragraphsByPage: Record<number, PdfParagraph[]>;
  translationsByPage: Record<number, Record<string, string>>;
  showOriginal: boolean;
  fontSize: number;
  pageLabel: (page: number) => string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderAuthorBlockHtml(paragraph: PdfParagraph): string {
  if (paragraph.authorRows && paragraph.authorRows.length > 0) {
    const rowsHtml = paragraph.authorRows
      .map(
        (row) =>
          `<div class="author-row">${row
            .map(
              (entry) =>
                `<div class="author-card"><div class="author-name">${escapeHtml(
                  entry.name
                )}</div>${entry.meta
                  .map((line) => `<div class="author-meta">${escapeHtml(line)}</div>`)
                  .join('')}</div>`
            )
            .join('')}</div>`
      )
      .join('');
    return `<div class="authors">${rowsHtml}</div>`;
  }

  const linesHtml = paragraph.text
    .split('\n')
    .map((line) => `<div class="author-line">${escapeHtml(line)}</div>`)
    .join('');
  return `<div class="authors">${linesHtml}</div>`;
}

function renderBlockHtml(
  paragraph: PdfParagraph,
  translated: string | undefined,
  showOriginal: boolean,
  isFirstFootnote: boolean
): string {
  if (paragraph.kind === 'authors') {
    return renderAuthorBlockHtml(paragraph);
  }

  if (paragraph.kind === 'figure' || paragraph.kind === 'table') {
    return paragraph.imageDataUrl
      ? `<div class="visual-block"><img src="${paragraph.imageDataUrl}" alt="" /></div>`
      : '';
  }

  if (paragraph.kind === 'formula') {
    return paragraph.imageDataUrl
      ? `<div class="formula-visual"><img src="${paragraph.imageDataUrl}" alt="" /></div>`
      : `<div class="formula">${escapeHtml(paragraph.text)}</div>`;
  }

  const output = translated?.trim();
  if (!output) {
    return '';
  }

  const originalHtml = showOriginal
    ? `<div class="original${paragraph.centered ? ' centered' : ''}">${escapeHtml(
        paragraph.text
      )}</div>`
    : '';

  switch (paragraph.kind) {
    case 'title':
      return `<div class="block-title">${
        showOriginal ? `<div class="original centered">${escapeHtml(paragraph.text)}</div>` : ''
      }<h1 class="paper-title">${escapeHtml(output)}</h1></div>`;
    case 'heading':
      return `<div class="block-heading">${originalHtml}<h2 class="paper-heading${
        paragraph.centered ? ' centered' : ''
      }">${escapeHtml(output)}</h2></div>`;
    case 'subheading':
      return `<div class="block-subheading">${originalHtml}<h3 class="paper-subheading">${escapeHtml(
        output
      )}</h3></div>`;
    case 'caption':
      return `<div class="caption">${originalHtml}<div class="caption-text">${escapeHtml(
        output
      )}</div></div>`;
    case 'footnote':
      return `<div class="footnote">${
        isFirstFootnote ? '<div class="footnote-divider"></div>' : ''
      }${originalHtml}<div>${escapeHtml(output)}</div></div>`;
    case 'reference':
      return `<div class="reference">${originalHtml}<div>${escapeHtml(output)}</div></div>`;
    default:
      return `<div class="body-block">${originalHtml}<p class="paper-body">${escapeHtml(
        output
      )}</p></div>`;
  }
}

export function buildAcademicPrintHtml(options: ExportPdfOptions): {
  html: string;
  exportedPages: number;
} {
  const {
    docTitle,
    numPages,
    paragraphsByPage,
    translationsByPage,
    showOriginal,
    fontSize,
    pageLabel,
  } = options;

  const pageSections: string[] = [];

  for (let pageNumber = 1; pageNumber <= numPages; pageNumber++) {
    const paragraphs = paragraphsByPage[pageNumber] || [];
    if (paragraphs.length === 0) {
      continue;
    }

    const pageTrans = translationsByPage[pageNumber] || {};
    const hasTranslatable = paragraphs.some((p) => !p.skipTranslate);
    const hasTranslations = Object.keys(pageTrans).length > 0;
    if (hasTranslatable && !hasTranslations) {
      continue;
    }

    let seenFootnote = false;
    const blocksHtml = paragraphs
      .map((paragraph) => {
        const isFirstFootnote = paragraph.kind === 'footnote' && !seenFootnote;
        if (paragraph.kind === 'footnote') {
          seenFootnote = true;
        }
        return renderBlockHtml(paragraph, pageTrans[paragraph.id], showOriginal, isFirstFootnote);
      })
      .filter(Boolean)
      .join('');

    if (!blocksHtml) {
      continue;
    }

    const headerBanner =
      pageNumber > 1 ? `<div class="page-marker">${escapeHtml(pageLabel(pageNumber))}</div>` : '';
    pageSections.push(`<section class="paper-page">${headerBanner}${blocksHtml}</section>`);
  }

  const baseFont = Math.min(16, Math.max(10.5, Math.round(fontSize * 0.78 * 10) / 10));
  const cleanTitle = docTitle.replace(/\.pdf$/i, '') || 'Document';

  const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(cleanTitle)}</title>
<style>
  @page {
    size: A4;
    margin: 16mm 18mm 18mm 18mm;
  }
  * {
    box-sizing: border-box;
  }
  html, body {
    margin: 0;
    padding: 0;
    background: #ffffff;
    color: #111827;
    font-family: "Noto Serif SC", "Source Han Serif SC", "Songti SC", "Microsoft YaHei", "PingFang SC", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    font-size: ${baseFont}pt;
    line-height: 1.7;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .paper-doc {
    max-width: 100%;
  }
  .paper-page + .paper-page {
    margin-top: 14pt;
    padding-top: 10pt;
    border-top: 0.5pt dashed #d1d5db;
  }
  .page-marker {
    font-size: 8.5pt;
    color: #6b7280;
    text-align: right;
    margin-bottom: 6pt;
    break-after: avoid;
  }
  .original {
    font-size: ${Math.max(8.5, baseFont - 1.5)}pt;
    line-height: 1.45;
    color: #4b5563;
    padding-left: 8pt;
    border-left: 1.5pt solid #cbd5e1;
    margin-bottom: 3pt;
  }
  .original.centered {
    padding-left: 0;
    border-left: none;
    text-align: center;
  }
  .block-title {
    margin-bottom: 8pt;
    break-after: avoid;
  }
  .paper-title {
    margin: 0;
    text-align: center;
    font-size: ${Math.min(20, Math.round(baseFont * 1.48 * 10) / 10)}pt;
    font-weight: 700;
    line-height: 1.35;
    color: #0f172a;
  }
  .authors {
    margin: 6pt 0 12pt;
    padding: 8pt 12pt;
    border-radius: 5pt;
    background: #f8fafc;
    border: 0.75pt solid #e2e8f0;
    break-inside: avoid;
  }
  .author-row {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    align-items: flex-start;
    gap: 8pt 18pt;
  }
  .author-row + .author-row {
    margin-top: 7pt;
  }
  .author-card {
    text-align: center;
    min-width: 90pt;
  }
  .author-name {
    font-size: ${Math.max(9, baseFont - 1)}pt;
    font-weight: 600;
    color: #0f172a;
    line-height: 1.35;
  }
  .author-meta, .author-line {
    font-size: ${Math.max(8, baseFont - 2)}pt;
    color: #475569;
    line-height: 1.35;
    text-align: center;
  }
  .block-heading {
    margin-top: 12pt;
    margin-bottom: 5pt;
    break-after: avoid;
  }
  .paper-heading {
    margin: 0;
    padding-bottom: 3pt;
    border-bottom: 0.75pt solid #cbd5e1;
    font-size: ${Math.round(baseFont * 1.18 * 10) / 10}pt;
    font-weight: 700;
    line-height: 1.38;
    color: #0f172a;
  }
  .paper-heading.centered {
    text-align: center;
  }
  .block-subheading {
    margin-top: 8pt;
    margin-bottom: 4pt;
    break-after: avoid;
  }
  .paper-subheading {
    margin: 0;
    font-size: ${Math.round(baseFont * 1.06 * 10) / 10}pt;
    font-weight: 700;
    line-height: 1.4;
    color: #1e293b;
  }
  .body-block {
    margin-bottom: 7pt;
  }
  .paper-body {
    margin: 0;
    text-align: justify;
    line-height: 1.72;
    color: #111827;
  }
  .caption {
    margin: 7pt 0;
    padding: 7pt 10pt;
    background: #f8fafc;
    border: 0.75pt solid #e2e8f0;
    border-left: 2.5pt solid #2563eb;
    border-radius: 3pt;
    break-inside: avoid;
  }
  .caption-text {
    font-size: ${Math.max(9, baseFont - 0.8)}pt;
    line-height: 1.55;
    color: #1e293b;
  }
  .formula {
    margin: 7pt 0;
    padding: 7pt 10pt;
    background: #f8fafc;
    border: 0.75pt solid #e2e8f0;
    border-radius: 3pt;
    font-family: "Cambria Math", "Latin Modern Math", ui-monospace, Menlo, Consolas, monospace;
    font-size: ${Math.max(9, baseFont - 0.5)}pt;
    line-height: 1.45;
    text-align: center;
    color: #0f172a;
    break-inside: avoid;
  }
  .visual-block, .formula-visual {
    margin: 7pt 0;
    padding: 6pt;
    background: #ffffff;
    border: 0.75pt solid #e2e8f0;
    border-radius: 4pt;
    text-align: center;
    break-inside: avoid;
  }
  .visual-block img, .formula-visual img {
    display: inline-block;
    max-width: 100%;
    height: auto;
  }
  .formula-visual img {
    max-height: 110pt;
  }
  .footnote {
    margin-top: 4pt;
    font-size: ${Math.max(8, baseFont - 2)}pt;
    line-height: 1.48;
    color: #4b5563;
    break-inside: avoid;
  }
  .footnote-divider {
    width: 35%;
    height: 0.75pt;
    background: #9ca3af;
    margin: 10pt 0 6pt;
  }
  .reference {
    margin-bottom: 4pt;
    padding-left: 14pt;
    text-indent: -14pt;
    font-size: ${Math.max(8.5, baseFont - 1.2)}pt;
    line-height: 1.52;
    color: #1f2937;
  }
</style>
</head>
<body>
<main class="paper-doc">${pageSections.join('')}</main>
</body>
</html>`;

  return { html, exportedPages: pageSections.length };
}

export function exportTranslatedPdf(options: ExportPdfOptions): boolean {
  const { html, exportedPages } = buildAcademicPrintHtml(options);
  if (exportedPages === 0) {
    return false;
  }

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.style.visibility = 'hidden';

  const prevTitle = document.title;
  const exportFileName = `${options.docTitle.replace(/\.pdf$/i, '') || 'document'}-translated`;

  let cleaned = false;
  let fallbackTimer: number | null = null;
  const cleanup = () => {
    if (cleaned) {
      return;
    }
    cleaned = true;
    document.title = prevTitle;
    window.removeEventListener('afterprint', cleanup);
    try {
      iframe.contentWindow?.removeEventListener('afterprint', cleanup);
    } catch {
      // Ignore cross-frame teardown errors.
    }
    if (fallbackTimer !== null) {
      window.clearTimeout(fallbackTimer);
      fallbackTimer = null;
    }
    iframe.remove();
  };

  iframe.onload = () => {
    const win = iframe.contentWindow;
    if (!win) {
      cleanup();
      return;
    }

    document.title = exportFileName;
    win.addEventListener('afterprint', cleanup);
    window.addEventListener('afterprint', cleanup);
    fallbackTimer = window.setTimeout(cleanup, 60000);

    win.focus();
    win.print();
  };

  iframe.srcdoc = html;
  document.body.appendChild(iframe);
  return true;
}
