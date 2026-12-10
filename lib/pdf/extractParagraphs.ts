export interface PdfTextBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type PdfColumnKind = 'full' | 'left' | 'right';

export interface PdfParagraph {
  id: string;
  pageNumber: number;
  text: string;
  box: PdfTextBox;
  column: PdfColumnKind;
  fontSize: number;
}

interface RawTextLine {
  text: string;
  left: number;
  right: number;
  top: number;
  bottom: number;
  fontSize: number;
}

interface TextContentItemLike {
  str?: string;
  transform?: number[];
  width?: number;
  height?: number;
}

interface TextContentLike {
  items: ReadonlyArray<object>;
}

function isTextItemLike(item: unknown): item is TextContentItemLike {
  return Boolean(item) && typeof item === 'object' && 'str' in (item as object);
}

function appendSpanText(existing: string, addition: string, gap: number, fontSize: number): string {
  const cleanAdd = addition.trim();
  if (!cleanAdd) {
    return existing;
  }

  if (!existing) {
    return cleanAdd;
  }

  // CJK characters don't need spaces between glyph runs
  const endsWithCjk = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]$/.test(existing);
  const startsWithCjk = /^[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(cleanAdd);
  if (endsWithCjk && startsWithCjk && gap < fontSize * 0.6) {
    return `${existing}${cleanAdd}`;
  }

  if (existing.endsWith('-') || existing.endsWith('(') || /^[,.;:!?%)\]]/.test(cleanAdd)) {
    return `${existing}${cleanAdd}`;
  }

  return gap > fontSize * 0.12 ? `${existing} ${cleanAdd}` : `${existing}${cleanAdd}`;
}

function mergeParagraphLines(lines: RawTextLine[]): string {
  let result = '';
  for (const line of lines) {
    const trimmed = line.text.trim();
    if (!trimmed) {
      continue;
    }

    if (!result) {
      result = trimmed;
      continue;
    }

    // Rejoin hyphenated English line breaks (e.g. "morpho-" + "logical" -> "morphological")
    if (/[a-zA-Z]-$/.test(result) && /^[a-zA-Z]/.test(trimmed)) {
      result = `${result.slice(0, -1)}${trimmed}`;
      continue;
    }

    const endsWithCjk = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]$/.test(result);
    const startsWithCjk = /^[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(trimmed);
    result = endsWithCjk && startsWithCjk ? `${result}${trimmed}` : `${result} ${trimmed}`;
  }

  return result.replace(/\s+/g, ' ').trim();
}

function detectTwoColumnSplit(lines: RawTextLine[], pageWidth: number): boolean {
  const midX = pageWidth * 0.5;
  const bandMin = pageWidth * 0.45;
  const bandMax = pageWidth * 0.55;

  let leftSide = 0;
  let rightSide = 0;
  let crossingBand = 0;

  for (const line of lines) {
    if (line.text.trim().length < 8) {
      continue;
    }

    const overlapsCenter = line.left < bandMin && line.right > bandMax;
    if (overlapsCenter) {
      crossingBand++;
    } else if (line.right <= midX + pageWidth * 0.04) {
      leftSide++;
    } else if (line.left >= midX - pageWidth * 0.04) {
      rightSide++;
    }
  }

  return leftSide >= 5 && rightSide >= 5 && crossingBand <= Math.max(4, (leftSide + rightSide) * 0.25);
}

function classifyColumn(line: RawTextLine, pageWidth: number, isTwoColumn: boolean): PdfColumnKind {
  if (!isTwoColumn) {
    return 'full';
  }

  const midX = pageWidth * 0.5;
  if (line.left < midX - pageWidth * 0.05 && line.right > midX + pageWidth * 0.05) {
    return 'full';
  }

  return (line.left + line.right) / 2 < midX ? 'left' : 'right';
}

function isTranslatableParagraph(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) {
    return false;
  }

  // Skip pure emails / handles / URLs so author email lines stay clean
  if (/^[\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}$/.test(trimmed) || /^https?:\/\/\S+$/i.test(trimmed)) {
    return false;
  }

  // Must contain actual letters or CJK characters (not just pure numbers/punctuation/page numbers)
  return /[a-zA-Z\u00C0-\u024F\u0400-\u04FF\u0600-\u06FF\u0E00-\u0E7F\u3040-\u30FF\u3400-\u9FFF\uAC00-\uD7AF]/.test(
    trimmed
  );
}

function boxesHorizontallyOverlap(a: PdfTextBox, b: PdfTextBox): boolean {
  const margin = 0.005;
  return a.x < b.x + b.width - margin && b.x < a.x + a.width - margin;
}

function resolveBoxOverlaps(paragraphs: PdfParagraph[]): PdfParagraph[] {
  const sorted = [...paragraphs].sort((a, b) => a.box.y - b.box.y || a.box.x - b.box.x);

  for (let i = 0; i < sorted.length; i++) {
    const upper = sorted[i];
    for (let j = i + 1; j < sorted.length; j++) {
      const lower = sorted[j];
      if (lower.box.y >= upper.box.y + upper.box.height) {
        break;
      }
      if (!boxesHorizontallyOverlap(upper.box, lower.box)) {
        continue;
      }

      const maxAllowedBottom = lower.box.y - 0.002;
      if (maxAllowedBottom > upper.box.y + 0.01) {
        upper.box.height = maxAllowedBottom - upper.box.y;
      } else {
        upper.box.height = Math.max(0.012, lower.box.y - upper.box.y);
      }
    }
  }

  return paragraphs;
}

function groupLinesIntoParagraphs(
  lines: RawTextLine[],
  column: PdfColumnKind,
  pageNumber: number,
  pageWidth: number,
  pageHeight: number,
  startIndex: number
): PdfParagraph[] {
  if (lines.length === 0) {
    return [];
  }

  const paragraphs: PdfParagraph[] = [];
  let bucket: RawTextLine[] = [lines[0]];

  const flush = () => {
    const text = mergeParagraphLines(bucket);
    if (!text || !isTranslatableParagraph(text)) {
      bucket = [];
      return;
    }

    // Filter tiny standalone page numbers / single punctuation noise unless heading-sized
    const avgFont = bucket.reduce((sum, item) => sum + item.fontSize, 0) / bucket.length;
    if (text.length <= 1 && avgFont < 14) {
      bucket = [];
      return;
    }

    const minLeft = Math.min(...bucket.map((item) => item.left));
    const maxRight = Math.max(...bucket.map((item) => item.right));
    const minTop = Math.min(...bucket.map((item) => item.top));
    const maxBottom = Math.max(...bucket.map((item) => item.bottom));

    paragraphs.push({
      id: `p${pageNumber}-${startIndex + paragraphs.length}`,
      pageNumber,
      text,
      column,
      fontSize: avgFont,
      box: {
        x: Math.max(0, minLeft / pageWidth),
        y: Math.max(0, minTop / pageHeight),
        width: Math.min(1, Math.max(0.05, (maxRight - minLeft) / pageWidth)),
        height: Math.min(1, Math.max(0.015, (maxBottom - minTop) / pageHeight)),
      },
    });
    bucket = [];
  };

  for (let i = 1; i < lines.length; i++) {
    const prev = lines[i - 1];
    const curr = lines[i];
    const baseFont = Math.max(prev.fontSize, curr.fontSize, 8);
    const verticalGap = curr.top - prev.bottom;
    const fontChanged = Math.abs(prev.fontSize - curr.fontSize) > Math.max(2.2, baseFont * 0.22);

    const prevCenter = (prev.left + prev.right) / 2;
    const currCenter = (curr.left + curr.right) / 2;
    const isCentered = Math.abs(currCenter - prevCenter) <= baseFont * 2.5;
    const horizontalOverlap =
      Math.min(prev.right, curr.right) > Math.max(prev.left, curr.left) - baseFont * 0.5;
    const leftChangedSignificantly = !isCentered && curr.left - prev.left > baseFont * 3.5;

    const shouldSplit =
      !horizontalOverlap ||
      verticalGap > baseFont * 0.72 ||
      verticalGap < -baseFont * 0.5 ||
      fontChanged ||
      leftChangedSignificantly;

    if (shouldSplit) {
      flush();
    }

    bucket.push(curr);
  }

  flush();
  return paragraphs;
}

export function extractPageParagraphs(
  textContent: TextContentLike,
  pageWidth: number,
  pageHeight: number,
  pageNumber: number
): PdfParagraph[] {
  if (!pageWidth || !pageHeight || !Array.isArray(textContent?.items)) {
    return [];
  }

  interface SpanRun {
    text: string;
    left: number;
    right: number;
    top: number;
    bottom: number;
    baselineY: number;
    fontSize: number;
  }

  const spans: SpanRun[] = [];

  for (const item of textContent.items) {
    if (!isTextItemLike(item) || typeof item.str !== 'string' || !item.str.trim() || !Array.isArray(item.transform)) {
      continue;
    }

    const transform = item.transform;
    const scaleX = Math.abs(transform[0] ?? 0);
    const skewY = Math.abs(transform[1] ?? 0);
    const skewX = Math.abs(transform[2] ?? 0);
    const scaleY = Math.abs(transform[3] ?? 0);

    // Skip rotated vertical margin watermarks (e.g., sideways arXiv stamp on left edge)
    if (skewY > scaleX * 0.5 || skewX > scaleY * 0.5) {
      continue;
    }

    const x = transform[4] ?? 0;
    const pdfY = transform[5] ?? 0;
    const rawHeight =
      typeof item.height === 'number' && item.height > 0
        ? item.height
        : Math.hypot(transform[2] ?? 0, transform[3] ?? 0) || Math.hypot(transform[0] ?? 0, transform[1] ?? 0) || 11;
    const width = Math.max(typeof item.width === 'number' ? item.width : 0, 1);

    // PDF coordinates originate at bottom-left; convert to top-left CSS coordinates.
    const baselineY = pageHeight - pdfY;
    const top = Math.max(0, baselineY - rawHeight);
    const bottom = Math.min(pageHeight, baselineY + rawHeight * 0.2);

    spans.push({
      text: item.str,
      left: Math.max(0, x),
      right: Math.min(pageWidth, x + width),
      top,
      bottom,
      baselineY,
      fontSize: rawHeight,
    });
  }

  if (spans.length === 0) {
    return [];
  }

  // Group spans on the same horizontal visual line (keep left/right columns separate if huge gap exists).
  spans.sort((a, b) => a.baselineY - b.baselineY || a.left - b.left);

  const lines: RawTextLine[] = [];
  for (const span of spans) {
    const lastLine = lines[lines.length - 1];
    const sameBaseline =
      lastLine &&
      Math.abs(((lastLine.top + lastLine.bottom) / 2) - ((span.top + span.bottom) / 2)) <=
        Math.max(lastLine.fontSize, span.fontSize) * 0.45;
    const horizontalGap = lastLine ? span.left - lastLine.right : 0;
    const maxInlineGap = Math.max(span.fontSize, 10) * 2.6;

    if (sameBaseline && horizontalGap >= -span.fontSize && horizontalGap <= maxInlineGap) {
      lastLine.text = appendSpanText(lastLine.text, span.text, Math.max(0, horizontalGap), span.fontSize);
      lastLine.right = Math.max(lastLine.right, span.right);
      lastLine.top = Math.min(lastLine.top, span.top);
      lastLine.bottom = Math.max(lastLine.bottom, span.bottom);
      lastLine.fontSize = (lastLine.fontSize + span.fontSize) / 2;
    } else {
      lines.push({
        text: span.text.trim(),
        left: span.left,
        right: span.right,
        top: span.top,
        bottom: span.bottom,
        fontSize: span.fontSize,
      });
    }
  }

  const isTwoColumn = detectTwoColumnSplit(lines, pageWidth);
  if (!isTwoColumn) {
    return resolveBoxOverlaps(
      groupLinesIntoParagraphs(lines, 'full', pageNumber, pageWidth, pageHeight, 0)
    );
  }

  // Segment lines vertically around full-width bands (e.g., paper title/abstract at top,
  // or full-width tables/banners in the middle) so left & right columns read top-to-bottom within each zone.
  const tagged = lines.map((line) => ({
    line,
    col: classifyColumn(line, pageWidth, true),
  }));

  const paragraphs: PdfParagraph[] = [];
  let pendingLeft: RawTextLine[] = [];
  let pendingRight: RawTextLine[] = [];

  const flushColumns = () => {
    if (pendingLeft.length > 0) {
      paragraphs.push(
        ...groupLinesIntoParagraphs(
          pendingLeft.sort((a, b) => a.top - b.top),
          'left',
          pageNumber,
          pageWidth,
          pageHeight,
          paragraphs.length
        )
      );
      pendingLeft = [];
    }
    if (pendingRight.length > 0) {
      paragraphs.push(
        ...groupLinesIntoParagraphs(
          pendingRight.sort((a, b) => a.top - b.top),
          'right',
          pageNumber,
          pageWidth,
          pageHeight,
          paragraphs.length
        )
      );
      pendingRight = [];
    }
  };

  let i = 0;
  while (i < tagged.length) {
    if (tagged[i].col === 'full') {
      flushColumns();
      const fullRun: RawTextLine[] = [];
      while (i < tagged.length && tagged[i].col === 'full') {
        fullRun.push(tagged[i].line);
        i++;
      }
      paragraphs.push(
        ...groupLinesIntoParagraphs(
          fullRun.sort((a, b) => a.top - b.top),
          'full',
          pageNumber,
          pageWidth,
          pageHeight,
          paragraphs.length
        )
      );
      continue;
    }

    if (tagged[i].col === 'left') {
      pendingLeft.push(tagged[i].line);
    } else {
      pendingRight.push(tagged[i].line);
    }
    i++;
  }

  flushColumns();
  return resolveBoxOverlaps(paragraphs);
}
