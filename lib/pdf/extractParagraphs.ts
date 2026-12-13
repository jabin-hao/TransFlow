export interface PdfTextBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type PdfColumnKind = 'full' | 'left' | 'right';

export type PdfBlockKind =
  | 'title'
  | 'authors'
  | 'heading'
  | 'subheading'
  | 'body'
  | 'caption'
  | 'figure'
  | 'table'
  | 'formula'
  | 'footnote'
  | 'reference';

export interface PdfAuthorEntry {
  name: string;
  meta: string[];
}

export interface PdfParagraph {
  id: string;
  pageNumber: number;
  text: string;
  box: PdfTextBox;
  column: PdfColumnKind;
  fontSize: number;
  kind: PdfBlockKind;
  centered?: boolean;
  skipTranslate?: boolean;
  authorRows?: PdfAuthorEntry[][];
  imageDataUrl?: string;
}

export interface TextStyleLike {
  fontFamily?: string;
}

export interface TextContentItemLike {
  str?: string;
  transform?: number[];
  width?: number;
  height?: number;
  fontName?: string;
}

export interface TextContentLike {
  items: ReadonlyArray<object>;
  styles?: Record<string, TextStyleLike>;
}

export interface SpanRun {
  text: string;
  left: number;
  right: number;
  top: number;
  bottom: number;
  baselineY: number;
  fontSize: number;
  isBold: boolean;
  isMathFont: boolean;
}

export interface RawTextLine {
  text: string;
  left: number;
  right: number;
  top: number;
  bottom: number;
  fontSize: number;
  boldChars: number;
  totalChars: number;
  mathChars: number;
  spans: SpanRun[];
}

export interface DraftBlock {
  pageNumber: number;
  text: string;
  box: PdfTextBox;
  column: PdfColumnKind;
  fontSize: number;
  isBold: boolean;
  mathCharRatio: number;
  centered: boolean;
  rawLines: RawTextLine[];
}

const MAX_XY_CUT_DEPTH = 6;
const CJK_CHAR_REGEX = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/;
const MATH_FONT_REGEX = /(?:cmmi|cmsy|cmex|msam|msbm|eufr|eufm|esint|stmary|math|symbol)/i;
const BOLD_FONT_REGEX =
  /(?:bold|black|heavy|demi|semibold|cmbx|nimbus.*medi|times-bold|arial-bold|helvetica-bold)/i;
const MATH_UNICODE_REGEX = /[=∑∏∫∂∇√∞≈≠≤≥±×÷∈∉⊂⊆∪∩∀∃⇒⇔→←↔∧∨¬α-ωΑ-Ω⟨⟩‖]/g;

const RUNNING_HEADER_REGEX =
  /^(?:cvpr|iccv|eccv|neurips|iclr|icml|aaai|acl|emnlp|naacl|ieee|acm|proceedings of|published (?:in|as)|under review|preprint|submitted to|anonymous|conference on|transactions on)/i;
const CAPTION_REGEX =
  /^(?:(?:fig(?:ure)?\.?|table|tab\.?|algorithm|alg\.?|listing)\s*[a-zA-Z0-9]+(?:\.\d+)?\s*[.:：—–-]|(?:图|表|算法)\s*[a-zA-Z0-9]+(?:\.\d+)?[\s.:：—–-])/i;
const FIGURE_CAPTION_REGEX = /^(?:fig(?:ure)?\.?|图)\s*[a-zA-Z0-9]+/i;
const TABLE_CAPTION_REGEX = /^(?:table|tab\.?|表)\s*[a-zA-Z0-9]+/i;
export const FOOTNOTE_PREFIX_REGEX =
  /^(?:[*†‡§#]|\d{1,2}\s*[a-zA-Z\u4e00-\u9fff]|received\b|revised\b|accepted\b|date of\b|correspond|this work was supported|digital object identifier|equal contribution|preprint|copyright|©|github:|code:|project\s+(?:page|url)|基金项目|收稿日期|通讯作者)/i;
export const STANDALONE_SECTION_REGEX =
  /^(?:abstract|index\s+terms|keywords|key\s+words|introduction|related\s+work|background|preliminaries|preliminary|methodology|methods|method|approach|proposed\s+method|framework|architecture|experiments?|experimental\s+(?:setup|results)|evaluation|results?(?:\s+and\s+discussion)?|ablation(?:\s+study|\s+studies)?|discussion|limitations?|conclusions?(?:\s+and\s+future\s+work)?|future\s+work|acknowledg?ments?|references|bibliography|appendix|broader\s+impact|ethics\s+statement|reproducibility\s+statement|摘要|关键词|引言|绪论|相关工作|本文方法|方法|实验|实验结果|讨论|局限性|结论|总结与展望|参考文献|致谢|附录)[\s.:：]*$/i;
export const NUMBERED_SECTION_REGEX =
  /^(?:(?:\d{1,2}(?:\.\d{1,2}){0,2}\.?)|(?:[IVX]{1,5}\.)|(?:[A-Z]\.)|(?:第?[一二三四五六七八九十]+[、.．]))\s+[A-Za-z0-9\u3400-\u9fff]/;
export const SUBSECTION_NUMBER_REGEX = /^(?:\d{1,2}\.\d{1,2}(?:\.\d{1,2})?\.?|[A-Z]\.)\s+/;
export const REFERENCE_ITEM_REGEX = /^\[\d+\]\s+/;
export const AUTHOR_HINT_REGEX =
  /(?:@|\buniversity\b|\binstitute\b|\bgoogle\b|\bmeta\b|\bmicrosoft\b|\bdeepmind\b|\bopenai\b|\bresearch\b|\blab(?:oratory)?\b|\bdepartment\b|\bschool\b|\bcollege\b|\bacademy\b|\bcorp\b|\binc\b|\bmit\b|\bstanford\b|\bberkeley\b|\bcarnegie\b|\beth\b|\bepfl\b|\btsinghua\b|\bpeking\b|\bmember,\s*ieee\b|\bfellow,\s*ieee\b|\bsenior\s+member\b|github\.com|huggingface\.co|\*?equal\s+contribution|大学|学院|研究所|实验室|研究院)/i;

function isTextItemLike(item: unknown): item is TextContentItemLike {
  return Boolean(item) && typeof item === 'object' && 'str' in (item as object);
}

function getFontFlags(
  fontName: string | undefined,
  styles: Record<string, TextStyleLike> | undefined
): { isBold: boolean; isMathFont: boolean } {
  const family = fontName ? styles?.[fontName]?.fontFamily || '' : '';
  const combined = `${fontName || ''} ${family}`;
  return {
    isBold: BOLD_FONT_REGEX.test(combined),
    isMathFont: MATH_FONT_REGEX.test(combined),
  };
}

function countMathChars(text: string, isMathFont: boolean): number {
  const trimmed = text.replace(/\s+/g, '');
  if (!trimmed) {
    return 0;
  }
  if (isMathFont) {
    return trimmed.length;
  }
  const matches = trimmed.match(MATH_UNICODE_REGEX);
  return matches ? matches.length : 0;
}

export function computeBodyFontSize(spans: SpanRun[]): number {
  const weights = new Map<number, number>();
  for (const span of spans) {
    const cleanLen = span.text.trim().length;
    if (!cleanLen || span.fontSize < 6 || span.fontSize > 28) {
      continue;
    }
    const bucket = Math.round(span.fontSize * 2) / 2;
    weights.set(bucket, (weights.get(bucket) || 0) + cleanLen);
  }

  let bestSize = 10;
  let bestWeight = -1;
  for (const [size, weight] of weights.entries()) {
    if (weight > bestWeight) {
      bestWeight = weight;
      bestSize = size;
    }
  }
  return bestSize;
}

function isMarginLineNumber(span: SpanRun, pageWidth: number): boolean {
  const trimmed = span.text.trim();
  if (!/^\d{1,4}$/.test(trimmed)) {
    return false;
  }
  const widthRatio = (span.right - span.left) / pageWidth;
  if (widthRatio > 0.06) {
    return false;
  }
  return span.left / pageWidth < 0.085 || span.right / pageWidth > 0.915;
}

function appendSpanText(existing: string, addition: string, gap: number, fontSize: number): string {
  const cleanAdd = addition.trim();
  if (!cleanAdd) {
    return existing;
  }
  if (!existing) {
    return cleanAdd;
  }

  const endsWithCjk = new RegExp(`${CJK_CHAR_REGEX.source}$`).test(existing);
  const startsWithCjk = new RegExp(`^${CJK_CHAR_REGEX.source}`).test(cleanAdd);
  if (endsWithCjk && startsWithCjk && gap < fontSize * 0.6) {
    return `${existing}${cleanAdd}`;
  }

  if (existing.endsWith('-') || existing.endsWith('(') || /^[,.;:!?%)\]]/.test(cleanAdd)) {
    return `${existing}${cleanAdd}`;
  }

  return gap > fontSize * 0.12 ? `${existing} ${cleanAdd}` : `${existing}${cleanAdd}`;
}

function buildLineFromSpans(spans: SpanRun[], mainFontSize?: number): RawTextLine {
  const ordered = [...spans].sort((a, b) => a.left - b.left || a.baselineY - b.baselineY);
  let text = '';
  let prevRight = ordered[0].left;
  let totalChars = 0;
  let boldChars = 0;
  let mathChars = 0;

  for (let i = 0; i < ordered.length; i++) {
    const span = ordered[i];
    const cleanLen = span.text.replace(/\s+/g, '').length;
    totalChars += cleanLen;
    if (span.isBold) {
      boldChars += cleanLen;
    }
    mathChars += countMathChars(span.text, span.isMathFont);

    if (i === 0) {
      text = span.text.trim();
      prevRight = span.right;
      continue;
    }

    const gap = Math.max(0, span.left - prevRight);
    text = appendSpanText(text, span.text, gap, mainFontSize ?? span.fontSize);
    prevRight = Math.max(prevRight, span.right);
  }

  const primarySpans = ordered.filter((s) => s.fontSize >= (mainFontSize ?? 0) * 0.78);
  const fontSample = primarySpans.length > 0 ? primarySpans : ordered;
  const avgFont = fontSample.reduce((sum, s) => sum + s.fontSize, 0) / fontSample.length;

  return {
    text,
    left: Math.min(...ordered.map((s) => s.left)),
    right: Math.max(...ordered.map((s) => s.right)),
    top: Math.min(...ordered.map((s) => s.top)),
    bottom: Math.max(...ordered.map((s) => s.bottom)),
    fontSize: avgFont,
    boldChars,
    totalChars,
    mathChars,
    spans: ordered,
  };
}

function appendSpansAsLines(target: RawTextLine[], inputSpans: SpanRun[]) {
  const sorted = [...inputSpans].sort((a, b) => a.baselineY - b.baselineY || a.left - b.left);
  for (const span of sorted) {
    const cleanLen = span.text.replace(/\s+/g, '').length;
    const mathChars = countMathChars(span.text, span.isMathFont);
    const boldChars = span.isBold ? cleanLen : 0;

    const lastLine = target[target.length - 1];
    const sameBaseline =
      lastLine &&
      Math.abs((lastLine.top + lastLine.bottom) / 2 - (span.top + span.bottom) / 2) <=
        Math.max(lastLine.fontSize, span.fontSize) * 0.42;
    const horizontalGap = lastLine ? span.left - lastLine.right : 0;
    const maxInlineGap = Math.max(span.fontSize * 1.45, 12);

    if (sameBaseline && horizontalGap >= -span.fontSize * 0.8 && horizontalGap <= maxInlineGap) {
      lastLine.text = appendSpanText(
        lastLine.text,
        span.text,
        Math.max(0, horizontalGap),
        span.fontSize
      );
      lastLine.right = Math.max(lastLine.right, span.right);
      lastLine.top = Math.min(lastLine.top, span.top);
      lastLine.bottom = Math.max(lastLine.bottom, span.bottom);
      lastLine.fontSize = (lastLine.fontSize + span.fontSize) / 2;
      lastLine.totalChars += cleanLen;
      lastLine.boldChars += boldChars;
      lastLine.mathChars += mathChars;
      lastLine.spans.push(span);
    } else {
      target.push({
        text: span.text.trim(),
        left: span.left,
        right: span.right,
        top: span.top,
        bottom: span.bottom,
        fontSize: span.fontSize,
        totalChars: cleanLen,
        boldChars,
        mathChars,
        spans: [span],
      });
    }
  }
}

/**
 * Two-pass visual line assembly:
 * Pass 1 groups normal-sized spans so sub/superscripts never pull lines out of order;
 * Pass 2 attaches inline sub/superscripts (e.g. `I_1`, `R^{H×W×D}`) back onto their host line.
 */
export function assembleLinesWithScripts(spans: SpanRun[], bodyFontSize: number): RawTextLine[] {
  const scriptThreshold = bodyFontSize * 0.78;
  const mainSpans: SpanRun[] = [];
  const scriptSpans: SpanRun[] = [];

  for (const span of spans) {
    if (span.fontSize < scriptThreshold && span.text.trim().length <= 24) {
      scriptSpans.push(span);
    } else {
      mainSpans.push(span);
    }
  }

  const lines: RawTextLine[] = [];
  appendSpansAsLines(lines, mainSpans);

  const attachedTargets = new Map<RawTextLine, SpanRun[]>();
  const unattachedScripts: SpanRun[] = [];

  for (const script of scriptSpans) {
    const scriptMidY = (script.top + script.bottom) / 2;
    let bestLine: RawTextLine | null = null;
    let bestScore = Number.POSITIVE_INFINITY;

    for (const line of lines) {
      const verticallyNear =
        scriptMidY >= line.top - bodyFontSize * 0.45 &&
        scriptMidY <= line.bottom + bodyFontSize * 0.45;
      const horizontallyNear =
        script.right >= line.left - bodyFontSize * 0.9 &&
        script.left <= line.right + bodyFontSize * 1.3;

      if (!verticallyNear || !horizontallyNear) {
        continue;
      }

      const lineMidY = (line.top + line.bottom) / 2;
      const score = Math.abs(scriptMidY - lineMidY);
      if (score < bestScore) {
        bestScore = score;
        bestLine = line;
      }
    }

    if (bestLine) {
      const bucket = attachedTargets.get(bestLine) || [];
      bucket.push(script);
      attachedTargets.set(bestLine, bucket);
    } else {
      unattachedScripts.push(script);
    }
  }

  for (let i = 0; i < lines.length; i++) {
    const extra = attachedTargets.get(lines[i]);
    if (extra && extra.length > 0) {
      const rebuilt = buildLineFromSpans([...lines[i].spans, ...extra], lines[i].fontSize);
      lines[i] = rebuilt;
    }
  }

  if (unattachedScripts.length > 0) {
    appendSpansAsLines(lines, unattachedScripts);
  }

  // Heal same-baseline lines that were split before subscripts bridged the gap.
  const byBaseline = [...lines].sort(
    (a, b) => (a.top + a.bottom) / 2 - (b.top + b.bottom) / 2 || a.left - b.left
  );
  const clusters: RawTextLine[][] = [];
  for (const line of byBaseline) {
    const midY = (line.top + line.bottom) / 2;
    const prevCluster = clusters[clusters.length - 1];
    if (prevCluster) {
      const anchor = prevCluster[0];
      const anchorMidY = (anchor.top + anchor.bottom) / 2;
      if (Math.abs(midY - anchorMidY) <= Math.max(anchor.fontSize, line.fontSize) * 0.42) {
        prevCluster.push(line);
        continue;
      }
    }
    clusters.push([line]);
  }

  const healedLines: RawTextLine[] = [];
  for (const cluster of clusters) {
    cluster.sort((a, b) => a.left - b.left || a.top - b.top);
    let current = cluster[0];
    for (let k = 1; k < cluster.length; k++) {
      const next = cluster[k];
      const gap = next.left - current.right;
      if (gap >= -bodyFontSize * 0.8 && gap <= Math.max(bodyFontSize * 1.45, 13)) {
        current = buildLineFromSpans(
          [...current.spans, ...next.spans],
          Math.max(current.fontSize, next.fontSize)
        );
      } else {
        healedLines.push(current);
        current = next;
      }
    }
    healedLines.push(current);
  }

  return healedLines;
}

function mergeDropCapsIntoLines(spans: SpanRun[], lines: RawTextLine[], bodyFontSize: number): void {
  const consumed = new Set<SpanRun>();
  for (const span of spans) {
    const letter = span.text.trim();
    if (!/^[A-Z]$/.test(letter) || span.fontSize < bodyFontSize * 1.75) {
      continue;
    }

    let bestTarget: RawTextLine | null = null;
    let bestScore = Number.POSITIVE_INFINITY;
    for (const line of lines) {
      if (line.fontSize >= bodyFontSize * 1.45) {
        continue;
      }
      const gapX = line.left - span.right;
      const diffY = Math.abs(line.top - span.top);
      if (gapX >= -span.fontSize * 0.35 && gapX <= span.fontSize * 0.85 && diffY <= bodyFontSize * 0.7) {
        const score = diffY + Math.max(0, gapX);
        if (score < bestScore) {
          bestScore = score;
          bestTarget = line;
        }
      }
    }

    if (bestTarget && bestTarget.text && !bestTarget.text.startsWith(letter)) {
      bestTarget.text = `${letter}${bestTarget.text}`;
      bestTarget.left = Math.min(bestTarget.left, span.left);
      bestTarget.top = Math.min(bestTarget.top, span.top);
      bestTarget.bottom = Math.max(bestTarget.bottom, span.bottom);
      consumed.add(span);
    }
  }

  if (consumed.size > 0) {
    for (let i = lines.length - 1; i >= 0; i--) {
      const line = lines[i];
      if (line.text.length === 1 && line.fontSize >= bodyFontSize * 1.75) {
        const matchingSpan = spans.find(
          (s) => consumed.has(s) && s.text.trim() === line.text && Math.abs(s.left - line.left) < 2
        );
        if (matchingSpan) {
          lines.splice(i, 1);
        }
      }
    }
  }
}

function isRunningHeaderOrPageNumber(
  line: RawTextLine,
  pageHeight: number,
  bodyFontSize: number
): boolean {
  const trimmed = line.text.trim();
  const yNorm = line.top / pageHeight;
  const bottomNorm = line.bottom / pageHeight;

  if (
    /^(?:[-–—\s]*\d{1,4}[-–—\s]*|page\s+\d+(?:\s+of\s+\d+)?)$/i.test(trimmed) &&
    (yNorm < 0.085 || bottomNorm > 0.87)
  ) {
    return true;
  }

  if (
    !/abstract|introduction|摘要|引言/i.test(trimmed) &&
    ((yNorm < 0.12 &&
      line.fontSize <= bodyFontSize * 1.05 &&
      RUNNING_HEADER_REGEX.test(trimmed)) ||
      (yNorm < 0.068 && line.fontSize <= bodyFontSize * 0.98 && trimmed.length <= 95))
  ) {
    return true;
  }

  return false;
}

function splitByHorizontalWhitespace(lines: RawTextLine[], minGap: number): RawTextLine[][] {
  if (lines.length < 2) {
    return [lines];
  }
  const sorted = [...lines].sort((a, b) => a.top - b.top || a.left - b.left);
  const groups: RawTextLine[][] = [[sorted[0]]];
  let runningBottom = sorted[0].bottom;

  for (let i = 1; i < sorted.length; i++) {
    const curr = sorted[i];
    if (curr.top - runningBottom >= minGap) {
      groups.push([curr]);
      runningBottom = curr.bottom;
    } else {
      groups[groups.length - 1].push(curr);
      runningBottom = Math.max(runningBottom, curr.bottom);
    }
  }

  return groups;
}

function splitByVerticalWhitespace(lines: RawTextLine[], minGap: number): RawTextLine[][] {
  if (lines.length < 2) {
    return [lines];
  }
  const sorted = [...lines].sort((a, b) => a.left - b.left || a.top - b.top);
  const groups: RawTextLine[][] = [[sorted[0]]];
  let runningRight = sorted[0].right;

  for (let i = 1; i < sorted.length; i++) {
    const curr = sorted[i];
    if (curr.left - runningRight >= minGap) {
      groups.push([curr]);
      runningRight = curr.right;
    } else {
      groups[groups.length - 1].push(curr);
      runningRight = Math.max(runningRight, curr.right);
    }
  }

  return groups;
}

function xyCutLines(lines: RawTextLine[], bodyFontSize: number, depth = 0): RawTextLine[][] {
  if (lines.length <= 1 || depth >= MAX_XY_CUT_DEPTH) {
    return lines.length > 0 ? [lines] : [];
  }

  const minYGap = Math.max(bodyFontSize * 1.12, 10.5);
  const yBands = splitByHorizontalWhitespace(lines, minYGap);
  if (yBands.length > 1) {
    return yBands.flatMap((band) => xyCutLines(band, bodyFontSize, depth + 1));
  }

  const minXGap = Math.max(bodyFontSize * 1.4, 13);
  const xCols = splitByVerticalWhitespace(lines, minXGap);
  if (xCols.length > 1) {
    return xCols.flatMap((col) => xyCutLines(col, bodyFontSize, depth + 1));
  }

  return [lines];
}

function detectTwoColumnLayout(lines: RawTextLine[], pageWidth: number): boolean {
  const midX = pageWidth * 0.5;
  const bandMin = midX - pageWidth * 0.025;
  const bandMax = midX + pageWidth * 0.025;

  let leftSide = 0;
  let rightSide = 0;
  let crossing = 0;

  for (const line of lines) {
    if (line.text.trim().length < 8) {
      continue;
    }
    if (line.left < bandMin && line.right > bandMax) {
      crossing++;
    } else if ((line.left + line.right) / 2 < midX) {
      leftSide++;
    } else {
      rightSide++;
    }
  }

  return leftSide >= 4 && rightSide >= 4 && crossing <= Math.max(10, (leftSide + rightSide) * 0.45);
}

function classifyLineColumn(line: RawTextLine, pageWidth: number): PdfColumnKind {
  const midX = pageWidth * 0.5;
  const bandMin = midX - pageWidth * 0.025;
  const bandMax = midX + pageWidth * 0.025;
  if (line.left < bandMin && line.right > bandMax) {
    return 'full';
  }
  return (line.left + line.right) / 2 < midX ? 'left' : 'right';
}

function segmentPageLines(lines: RawTextLine[], pageWidth: number, bodyFontSize: number): RawTextLine[][] {
  if (!detectTwoColumnLayout(lines, pageWidth)) {
    return xyCutLines(lines, bodyFontSize);
  }

  const sorted = [...lines].sort((a, b) => a.top - b.top || a.left - b.left);
  const regions: RawTextLine[][] = [];
  let pendingLeft: RawTextLine[] = [];
  let pendingRight: RawTextLine[] = [];

  const flushColumns = () => {
    if (pendingLeft.length > 0) {
      regions.push(...xyCutLines(pendingLeft, bodyFontSize));
      pendingLeft = [];
    }
    if (pendingRight.length > 0) {
      regions.push(...xyCutLines(pendingRight, bodyFontSize));
      pendingRight = [];
    }
  };

  let i = 0;
  while (i < sorted.length) {
    const col = classifyLineColumn(sorted[i], pageWidth);
    if (col === 'full') {
      flushColumns();
      const fullRun: RawTextLine[] = [];
      while (i < sorted.length && classifyLineColumn(sorted[i], pageWidth) === 'full') {
        fullRun.push(sorted[i]);
        i++;
      }
      regions.push(...xyCutLines(fullRun, bodyFontSize));
      continue;
    }

    if (col === 'left') {
      pendingLeft.push(sorted[i]);
    } else {
      pendingRight.push(sorted[i]);
    }
    i++;
  }

  flushColumns();
  return regions;
}

export function mergeParagraphLines(lines: RawTextLine[]): string {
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

    if (/[a-zA-Z]-$/.test(result) && /^[a-zA-Z]/.test(trimmed)) {
      result = `${result.slice(0, -1)}${trimmed}`;
      continue;
    }

    const endsWithCjk = new RegExp(`${CJK_CHAR_REGEX.source}$`).test(result);
    const startsWithCjk = new RegExp(`^${CJK_CHAR_REGEX.source}`).test(trimmed);
    result = endsWithCjk && startsWithCjk ? `${result}${trimmed}` : `${result} ${trimmed}`;
  }

  return result.replace(/\s+/g, ' ').trim();
}

function isTranslatableText(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed) {
    return false;
  }

  return /[a-zA-Z\u00C0-\u024F\u0400-\u04FF\u0600-\u06FF\u0E00-\u0E7F\u3040-\u30FF\u3400-\u9FFF\uAC00-\uD7AF0-9]/.test(
    trimmed
  );
}

export function inferColumnKind(minLeft: number, maxRight: number, pageWidth: number): PdfColumnKind {
  const midX = pageWidth * 0.5;
  if (minLeft < midX - pageWidth * 0.03 && maxRight > midX + pageWidth * 0.03) {
    return 'full';
  }
  return (minLeft + maxRight) / 2 < midX ? 'left' : 'right';
}

function groupRegionLines(
  regionLines: RawTextLine[],
  pageNumber: number,
  pageWidth: number,
  pageHeight: number,
  bodyFontSize: number
): DraftBlock[] {
  const lines = [...regionLines].sort((a, b) => a.top - b.top || a.left - b.left);
  if (lines.length === 0) {
    return [];
  }

  const blocks: DraftBlock[] = [];
  let bucket: RawTextLine[] = [lines[0]];

  const flush = () => {
    const text = mergeParagraphLines(bucket);
    if (!text || !isTranslatableText(text)) {
      bucket = [];
      return;
    }

    const avgFont = bucket.reduce((sum, item) => sum + item.fontSize, 0) / bucket.length;
    if (text.length <= 1 && avgFont < bodyFontSize * 1.4) {
      bucket = [];
      return;
    }

    const totalChars = bucket.reduce((sum, item) => sum + Math.max(1, item.totalChars), 0);
    const boldChars = bucket.reduce((sum, item) => sum + item.boldChars, 0);
    const mathChars = bucket.reduce((sum, item) => sum + item.mathChars, 0);

    const minLeft = Math.min(...bucket.map((item) => item.left));
    const maxRight = Math.max(...bucket.map((item) => item.right));
    const minTop = Math.min(...bucket.map((item) => item.top));
    const maxBottom = Math.max(...bucket.map((item) => item.bottom));

    const box: PdfTextBox = {
      x: Math.max(0, minLeft / pageWidth),
      y: Math.max(0, minTop / pageHeight),
      width: Math.min(1, Math.max(0.03, (maxRight - minLeft) / pageWidth)),
      height: Math.min(1, Math.max(0.014, (maxBottom - minTop) / pageHeight)),
    };

    const centered = Math.abs(box.x + box.width / 2 - 0.5) < 0.08 && box.width < 0.84;

    blocks.push({
      pageNumber,
      text,
      box,
      column: inferColumnKind(minLeft, maxRight, pageWidth),
      fontSize: avgFont,
      isBold: boldChars / totalChars >= 0.6,
      mathCharRatio: mathChars / totalChars,
      centered,
      rawLines: [...bucket],
    });
    bucket = [];
  };

  for (let i = 1; i < lines.length; i++) {
    const prev = lines[i - 1];
    const curr = lines[i];
    const baseFont = Math.max(prev.fontSize, curr.fontSize, 8);
    const verticalGap = curr.top - prev.bottom;
    const fontChanged = Math.abs(prev.fontSize - curr.fontSize) > Math.max(2.0, baseFont * 0.2);

    const prevIsBoldLine = prev.totalChars > 0 && prev.boldChars / prev.totalChars >= 0.7;
    const currIsBoldLine = curr.totalChars > 0 && curr.boldChars / curr.totalChars >= 0.7;
    const headingTransition =
      prevIsBoldLine !== currIsBoldLine &&
      (prev.text.length <= 72 || curr.text.length <= 72) &&
      (STANDALONE_SECTION_REGEX.test(prev.text) ||
        NUMBERED_SECTION_REGEX.test(prev.text) ||
        STANDALONE_SECTION_REGEX.test(curr.text) ||
        NUMBERED_SECTION_REGEX.test(curr.text) ||
        CAPTION_REGEX.test(curr.text));

    const prevLeftMin = Math.min(...bucket.map((item) => item.left));
    const regionMinLeft = Math.min(...lines.map((item) => item.left));
    const hasFirstLineIndent =
      curr.left - prevLeftMin > baseFont * 1.1 &&
      Math.abs(prev.left - regionMinLeft) < baseFont * 0.6 &&
      prev.text.length >= 24 &&
      /[.!?。！？]$/.test(prev.text.trim());

    const horizontalOverlap =
      Math.min(prev.right, curr.right) > Math.max(prev.left, curr.left) - baseFont * 0.6;

    const startsNewRefOrCaption =
      REFERENCE_ITEM_REGEX.test(curr.text.trim()) || CAPTION_REGEX.test(curr.text.trim());

    const shouldSplit =
      !horizontalOverlap ||
      verticalGap > baseFont * 0.72 ||
      verticalGap < -baseFont * 0.5 ||
      fontChanged ||
      headingTransition ||
      hasFirstLineIndent ||
      startsNewRefOrCaption;

    if (shouldSplit) {
      flush();
    }

    bucket.push(curr);
  }

  flush();
  return blocks;
}

function isLikelyFormula(block: DraftBlock, bodyFontSize: number): boolean {
  const text = block.text.trim();
  if (!text || text.length > 260) {
    return false;
  }
  if (CAPTION_REGEX.test(text) || REFERENCE_ITEM_REGEX.test(text)) {
    return false;
  }

  const plainWords = text.match(/[A-Za-z]{3,}/g) || [];
  if (block.mathCharRatio >= 0.34 && plainWords.length <= 10) {
    return true;
  }

  if (/\(\d+(?:\.\d+)?\)\s*$/.test(text) && /[=∑∏∫∈→←≤≥≈]/.test(text) && plainWords.length <= 14) {
    return true;
  }

  if (block.mathCharRatio >= 0.22 && block.fontSize <= bodyFontSize * 1.15 && plainWords.length <= 5) {
    return true;
  }

  return false;
}

function isLikelyAuthorBlock(block: DraftBlock, bodyFontSize: number): boolean {
  const text = block.text.trim();
  if (!text) {
    return false;
  }
  if (
    STANDALONE_SECTION_REGEX.test(text) ||
    NUMBERED_SECTION_REGEX.test(text) ||
    CAPTION_REGEX.test(text)
  ) {
    return false;
  }
  if (/^abstract\b/i.test(text) || /^index\s+terms\b/i.test(text) || /^摘要\b/.test(text)) {
    return false;
  }
  if (text.length >= 160 && !text.includes('@')) {
    return false;
  }
  if (AUTHOR_HINT_REGEX.test(text)) {
    return true;
  }
  if (
    block.box.y < 0.48 &&
    text.length <= 95 &&
    !/[.。]$/.test(text) &&
    block.fontSize <= bodyFontSize * 1.25
  ) {
    return true;
  }
  return false;
}

function mergeSameBaselineAuthorLines(columnLines: RawTextLine[], bodyFontSize: number): string[] {
  const sorted = [...columnLines].sort((a, b) => a.top - b.top || a.left - b.left);
  const visualRows: RawTextLine[][] = [];

  for (const line of sorted) {
    const trimmed = line.text.trim();
    if (!trimmed) {
      continue;
    }
    const midY = (line.top + line.bottom) / 2;
    const prevRow = visualRows[visualRows.length - 1];
    if (prevRow) {
      const prevMidY = (prevRow[0].top + prevRow[0].bottom) / 2;
      if (Math.abs(midY - prevMidY) <= Math.max(bodyFontSize, prevRow[0].fontSize) * 0.45) {
        prevRow.push(line);
        continue;
      }
    }
    visualRows.push([line]);
  }

  return visualRows
    .map((row) =>
      [...row]
        .sort((a, b) => a.left - b.left)
        .map((item) => item.text.trim())
        .filter(Boolean)
        .join('  ')
    )
    .filter(Boolean);
}

export function buildAuthorRows(blocks: DraftBlock[], bodyFontSize: number): PdfAuthorEntry[][] {
  const allLines = blocks.flatMap((block) => block.rawLines);
  if (allLines.length === 0) {
    return [];
  }

  const rowGap = Math.max(bodyFontSize * 0.85, 8);
  const colGap = Math.max(bodyFontSize * 0.55, 5);
  const rowBands = splitByHorizontalWhitespace(allLines, rowGap);

  const authorRows: PdfAuthorEntry[][] = [];
  for (const band of rowBands) {
    const cols = splitByVerticalWhitespace(band, colGap);
    const entries: PdfAuthorEntry[] = [];
    for (const col of cols) {
      const lines = mergeSameBaselineAuthorLines(col, bodyFontSize);
      if (lines.length === 0) {
        continue;
      }
      entries.push({
        name: lines[0],
        meta: lines.slice(1),
      });
    }
    if (entries.length > 0) {
      authorRows.push(entries);
    }
  }

  return authorRows;
}

function mergeDraftBlockGroup(
  blocks: DraftBlock[],
  kind: PdfBlockKind,
  bodyFontSize: number
): PdfParagraph {
  const minX = Math.min(...blocks.map((b) => b.box.x));
  const minY = Math.min(...blocks.map((b) => b.box.y));
  const maxRight = Math.max(...blocks.map((b) => b.box.x + b.box.width));
  const maxBottom = Math.max(...blocks.map((b) => b.box.y + b.box.height));
  const avgFont = blocks.reduce((sum, b) => sum + b.fontSize, 0) / blocks.length;

  const authorRows = kind === 'authors' ? buildAuthorRows(blocks, bodyFontSize) : undefined;
  const text =
    authorRows && authorRows.length > 0
      ? authorRows
          .map((row) => row.map((entry) => [entry.name, ...entry.meta].join(' · ')).join('  |  '))
          .join('\n')
      : blocks.map((b) => b.text.trim()).join('\n');

  return {
    id: `p${blocks[0].pageNumber}-tmp`,
    pageNumber: blocks[0].pageNumber,
    text,
    box: {
      x: minX,
      y: minY,
      width: Math.max(0.05, maxRight - minX),
      height: Math.max(0.015, maxBottom - minY),
    },
    column: 'full',
    fontSize: avgFont,
    kind,
    centered: true,
    skipTranslate: true,
    authorRows,
  };
}

function classifyBlock(
  block: DraftBlock,
  bodyFontSize: number,
  pageNumber: number,
  inReferencesZone: boolean
): PdfBlockKind {
  const text = block.text.trim();

  if (
    pageNumber === 1 &&
    block.box.y < 0.45 &&
    block.fontSize >= bodyFontSize * 1.3 &&
    text.length <= 240 &&
    !CAPTION_REGEX.test(text)
  ) {
    return 'title';
  }

  if (
    block.box.y > 0.76 &&
    block.fontSize <= bodyFontSize * 0.94 &&
    FOOTNOTE_PREFIX_REGEX.test(text)
  ) {
    return 'footnote';
  }

  if (CAPTION_REGEX.test(text)) {
    return 'caption';
  }

  if (isLikelyFormula(block, bodyFontSize)) {
    return 'formula';
  }

  if (inReferencesZone || REFERENCE_ITEM_REGEX.test(text)) {
    return 'reference';
  }

  if (text.length <= 130) {
    if (STANDALONE_SECTION_REGEX.test(text)) {
      return 'heading';
    }
    if (SUBSECTION_NUMBER_REGEX.test(text) && !/[.;,。；，]$/.test(text)) {
      return 'subheading';
    }
    if (NUMBERED_SECTION_REGEX.test(text) && !/[.;,。；，]$/.test(text)) {
      return 'heading';
    }
    if (block.fontSize >= bodyFontSize * 1.12 && text.length <= 100 && !/[.;,。；，]$/.test(text)) {
      return 'heading';
    }
    if (block.isBold && text.length <= 85 && !/[.;,。；，]$/.test(text)) {
      return 'subheading';
    }
  }

  return 'body';
}

export function unionBoxes(boxes: PdfTextBox[], padX = 0.01, padY = 0.008): PdfTextBox {
  const minX = Math.max(0, Math.min(...boxes.map((b) => b.x)) - padX);
  const minY = Math.max(0, Math.min(...boxes.map((b) => b.y)) - padY);
  const maxR = Math.min(1, Math.max(...boxes.map((b) => b.x + b.width)) + padX);
  const maxB = Math.min(1, Math.max(...boxes.map((b) => b.y + b.height)) + padY);
  return {
    x: minX,
    y: minY,
    width: Math.max(0.03, maxR - minX),
    height: Math.max(0.015, maxB - minY),
  };
}

function boxesHorizontallyOverlap(a: PdfTextBox, b: PdfTextBox): boolean {
  const margin = 0.005;
  return a.x < b.x + b.width - margin && b.x < a.x + a.width - margin;
}

function mergeStackedFormulas(paragraphs: PdfParagraph[]): PdfParagraph[] {
  const isMathCompanion = (item: PdfParagraph) => {
    if (item.kind === 'formula') {
      return true;
    }
    if (
      item.kind === 'title' ||
      item.kind === 'authors' ||
      item.kind === 'heading' ||
      item.kind === 'subheading' ||
      item.kind === 'caption'
    ) {
      return false;
    }
    const plainWords = item.text.match(/[A-Za-z]{4,}/g) || [];
    return item.text.trim().length <= 45 && plainWords.length <= 2;
  };

  const merged: PdfParagraph[] = [];
  let i = 0;
  while (i < paragraphs.length) {
    const curr = paragraphs[i];
    if (curr.kind !== 'formula' && !/\(\d+(?:\.\d+)?\)\s*$/.test(curr.text)) {
      merged.push(curr);
      i++;
      continue;
    }

    const group: PdfParagraph[] = [curr];
    let j = i + 1;
    while (j < paragraphs.length) {
      const next = paragraphs[j];
      const prev = group[group.length - 1];
      const gap = next.box.y - (prev.box.y + prev.box.height);
      if (
        prev.column === next.column &&
        gap >= -0.02 &&
        gap <= 0.025 &&
        boxesHorizontallyOverlap(prev.box, next.box) &&
        isMathCompanion(next)
      ) {
        group.push(next);
        j++;
      } else {
        break;
      }
    }

    // Also absorb an immediately preceding fraction numerator if already pushed as a short stub
    while (merged.length > 0) {
      const prev = merged[merged.length - 1];
      const anchor = group[0];
      const gap = anchor.box.y - (prev.box.y + prev.box.height);
      if (
        prev.column === anchor.column &&
        gap >= -0.02 &&
        gap <= 0.025 &&
        boxesHorizontallyOverlap(prev.box, anchor.box) &&
        isMathCompanion(prev)
      ) {
        group.unshift(merged.pop()!);
      } else {
        break;
      }
    }

    if (group.some((item) => item.kind === 'formula')) {
      merged.push({
        ...group[0],
        kind: 'formula',
        skipTranslate: true,
        text: group.map((item) => item.text).join(' '),
        box: unionBoxes(
          group.map((item) => item.box),
          0.014,
          0.01
        ),
      });
    } else {
      merged.push(...group);
    }

    i = j;
  }

  return merged.map((item) =>
    item.kind === 'formula'
      ? {
          ...item,
          box: unionBoxes([item.box], 0.014, 0.01),
        }
      : item
  );
}

function isTabularRowBlock(block: PdfParagraph): boolean {
  if (
    block.kind === 'title' ||
    block.kind === 'authors' ||
    block.kind === 'heading' ||
    block.kind === 'subheading' ||
    block.kind === 'caption' ||
    block.kind === 'footnote' ||
    block.kind === 'reference'
  ) {
    return false;
  }

  const trimmed = block.text.trim();
  if (!trimmed) {
    return false;
  }

  const digits = (trimmed.match(/\d/g) || []).length;
  const digitRatio = digits / Math.max(1, trimmed.length);
  const longWords = (trimmed.match(/[a-z]{4,}/g) || []).length;

  // Reject genuine multi-sentence prose blocks, while allowing wide numeric table rows of any length.
  if (digitRatio < 0.12 && longWords >= 10 && /[.!?。]$/.test(trimmed)) {
    return false;
  }
  if (trimmed.length >= 160 && digitRatio < 0.08) {
    return false;
  }

  return true;
}

function areBoxesVisualDuplicates(a: PdfTextBox, b: PdfTextBox): boolean {
  const x1 = Math.max(a.x, b.x);
  const y1 = Math.max(a.y, b.y);
  const x2 = Math.min(a.x + a.width, b.x + b.width);
  const y2 = Math.min(a.y + a.height, b.y + b.height);
  const inter = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
  if (inter <= 0) {
    return false;
  }
  const areaA = Math.max(1e-6, a.width * a.height);
  const areaB = Math.max(1e-6, b.width * b.height);
  const iou = inter / Math.max(1e-6, areaA + areaB - inter);
  const minCover = inter / Math.min(areaA, areaB);
  return iou > 0.35 || minCover > 0.6;
}

function extractVisualFigureAndTableRegions(
  paragraphs: PdfParagraph[],
  bodyFontSize: number
): PdfParagraph[] {
  const absorbedIndices = new Set<number>();
  const figureBeforeCaption = new Map<number, PdfParagraph>();
  const tableAfterCaption = new Map<number, PdfParagraph>();

  const isAnchorBlock = (item: PdfParagraph) => {
    const trimmed = item.text.trim();
    if (
      item.kind === 'title' ||
      item.kind === 'authors' ||
      item.kind === 'caption' ||
      item.kind === 'reference'
    ) {
      return true;
    }
    if (item.kind === 'heading') {
      return (
        STANDALONE_SECTION_REGEX.test(trimmed) ||
        NUMBERED_SECTION_REGEX.test(trimmed) ||
        item.fontSize >= bodyFontSize * 1.15
      );
    }
    if (item.kind === 'subheading') {
      return (
        SUBSECTION_NUMBER_REGEX.test(trimmed) ||
        NUMBERED_SECTION_REGEX.test(trimmed) ||
        STANDALONE_SECTION_REGEX.test(trimmed)
      );
    }
    return item.kind === 'body' && trimmed.length >= 110;
  };

  const isInFigureHorizontalBand = (itemBox: PdfTextBox, cap: PdfParagraph) => {
    if (cap.column === 'full' || cap.box.width >= 0.48) {
      return true;
    }
    const leftBound =
      cap.column === 'right' ? Math.max(0.5, cap.box.x - 0.04) : Math.max(0, cap.box.x - 0.04);
    const rightBound =
      cap.column === 'left'
        ? Math.min(0.5, cap.box.x + cap.box.width + 0.04)
        : Math.min(1, cap.box.x + cap.box.width + 0.04);
    const expandedCapBox: PdfTextBox = {
      x: leftBound,
      y: cap.box.y,
      width: Math.max(0.02, rightBound - leftBound),
      height: cap.box.height,
    };
    return boxesHorizontallyOverlap(itemBox, expandedCapBox);
  };

  // 1. Detect Figure regions directly above "Figure N." / "Fig. N." captions
  for (let i = 0; i < paragraphs.length; i++) {
    const cap = paragraphs[i];
    if (cap.kind !== 'caption' || !FIGURE_CAPTION_REGEX.test(cap.text)) {
      continue;
    }

    let topAnchorBottom = 0.05;
    for (let k = 0; k < paragraphs.length; k++) {
      if (k === i) {
        continue;
      }
      const candidate = paragraphs[k];
      if (
        !isAnchorBlock(candidate) ||
        (cap.column !== 'full' && candidate.column !== 'full' && candidate.column !== cap.column) ||
        !isInFigureHorizontalBand(candidate.box, cap)
      ) {
        continue;
      }
      const candidateBottom = candidate.box.y + candidate.box.height;
      if (candidateBottom < cap.box.y - 0.01) {
        topAnchorBottom = Math.max(topAnchorBottom, candidateBottom + 0.006);
      }
    }

    const bottomBound = cap.box.y - 0.004;
    if (bottomBound - topAnchorBottom < 0.06) {
      continue;
    }

    const absorbedBoxes: PdfTextBox[] = [];
    for (let k = 0; k < paragraphs.length; k++) {
      if (k === i || absorbedIndices.has(k)) {
        continue;
      }
      const item = paragraphs[k];
      if (isAnchorBlock(item) || item.kind === 'footnote' || item.text.trim().length >= 110) {
        continue;
      }
      const midY = item.box.y + item.box.height / 2;
      if (
        midY >= topAnchorBottom - 0.015 &&
        midY <= cap.box.y &&
        isInFigureHorizontalBand(item.box, cap)
      ) {
        absorbedIndices.add(k);
        absorbedBoxes.push(item.box);
      }
    }

    const minX = Math.max(
      0.02,
      Math.min(cap.box.x, ...(absorbedBoxes.length > 0 ? absorbedBoxes.map((b) => b.x) : [cap.box.x])) -
        0.012
    );
    const maxR = Math.min(
      0.98,
      Math.max(
        cap.box.x + cap.box.width,
        ...(absorbedBoxes.length > 0 ? absorbedBoxes.map((b) => b.x + b.width) : [cap.box.x + cap.box.width])
      ) + 0.012
    );
    const topY = Math.max(0.02, topAnchorBottom);

    figureBeforeCaption.set(i, {
      id: `p${cap.pageNumber}-fig-${i}`,
      pageNumber: cap.pageNumber,
      text: '',
      kind: 'figure',
      column: cap.column,
      fontSize: cap.fontSize,
      skipTranslate: true,
      box: {
        x: minX,
        y: topY,
        width: Math.max(0.08, maxR - minX),
        height: Math.max(0.06, bottomBound - topY),
      },
    });
  }

  // 2. Detect Table regions directly below "Table N." captions
  for (let i = 0; i < paragraphs.length; i++) {
    const cap = paragraphs[i];
    if (cap.kind !== 'caption' || !TABLE_CAPTION_REGEX.test(cap.text)) {
      continue;
    }

    const capBottom = cap.box.y + cap.box.height;
    const cellIndices: number[] = [];
    let prevBottom = capBottom;
    for (let k = i + 1; k < paragraphs.length; k++) {
      if (absorbedIndices.has(k)) {
        continue;
      }
      const item = paragraphs[k];
      if (cap.column !== 'full' && item.column !== 'full' && item.column !== cap.column) {
        continue;
      }
      if (!isInFigureHorizontalBand(item.box, cap)) {
        continue;
      }
      if (item.box.y < capBottom - 0.004) {
        continue;
      }
      if (
        item.box.y - capBottom > 0.62 ||
        (cellIndices.length > 0 && item.box.y - prevBottom > 0.075) ||
        !isTabularRowBlock(item)
      ) {
        break;
      }
      cellIndices.push(k);
      prevBottom = Math.max(prevBottom, item.box.y + item.box.height);
    }

    if (cellIndices.length >= 2) {
      const cellBoxes = cellIndices.map((idx) => {
        absorbedIndices.add(idx);
        return paragraphs[idx].box;
      });
      const tblBox = unionBoxes(cellBoxes, 0.015, 0.012);
      const safeTop = capBottom + 0.002;
      if (tblBox.y < safeTop) {
        const bottom = tblBox.y + tblBox.height;
        tblBox.y = safeTop;
        tblBox.height = Math.max(0.02, bottom - safeTop);
      }
      tableAfterCaption.set(i, {
        id: `p${cap.pageNumber}-tbl-${i}`,
        pageNumber: cap.pageNumber,
        text: '',
        kind: 'table',
        column: cap.column,
        fontSize: cap.fontSize,
        skipTranslate: true,
        box: tblBox,
      });
    }
  }

  const output: PdfParagraph[] = [];
  const emittedVisualBoxes: PdfTextBox[] = [];
  const tryEmitVisual = (visual: PdfParagraph | undefined) => {
    if (!visual) {
      return;
    }
    if (emittedVisualBoxes.some((existing) => areBoxesVisualDuplicates(existing, visual.box))) {
      return;
    }
    emittedVisualBoxes.push(visual.box);
    output.push(visual);
  };

  for (let i = 0; i < paragraphs.length; i++) {
    tryEmitVisual(figureBeforeCaption.get(i));
    if (!absorbedIndices.has(i)) {
      output.push(paragraphs[i]);
    }
    tryEmitVisual(tableAfterCaption.get(i));
  }

  return output;
}

function resolveBoxOverlaps(paragraphs: PdfParagraph[]): PdfParagraph[] {
  const sorted = [...paragraphs].sort((a, b) => a.box.y - b.box.y || a.box.x - b.box.x);

  for (let i = 0; i < sorted.length; i++) {
    const upper = sorted[i];
    if (upper.kind === 'figure' || upper.kind === 'table' || upper.kind === 'formula') {
      continue;
    }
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

export function extractSpanRuns(
  textContent: TextContentLike,
  pageWidth: number,
  pageHeight: number
): SpanRun[] {
  if (!pageWidth || !pageHeight || !Array.isArray(textContent?.items)) {
    return [];
  }

  const styles = textContent.styles;
  const spans: SpanRun[] = [];

  for (const item of textContent.items) {
    if (
      !isTextItemLike(item) ||
      typeof item.str !== 'string' ||
      !item.str.trim() ||
      !Array.isArray(item.transform)
    ) {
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
        : Math.hypot(transform[2] ?? 0, transform[3] ?? 0) ||
          Math.hypot(transform[0] ?? 0, transform[1] ?? 0) ||
          11;
    const width = Math.max(typeof item.width === 'number' ? item.width : 0, 1);

    const baselineY = pageHeight - pdfY;
    const top = Math.max(0, baselineY - rawHeight);
    const bottom = Math.min(pageHeight, baselineY + rawHeight * 0.2);

    const { isBold, isMathFont } = getFontFlags(item.fontName, styles);

    const candidateSpan: SpanRun = {
      text: item.str,
      left: Math.max(0, x),
      right: Math.min(pageWidth, x + width),
      top,
      bottom,
      baselineY,
      fontSize: rawHeight,
      isBold,
      isMathFont,
    };

    if (isMarginLineNumber(candidateSpan, pageWidth)) {
      continue;
    }

    spans.push(candidateSpan);
  }

  return spans;
}

export function extractPageParagraphs(
  textContent: TextContentLike,
  pageWidth: number,
  pageHeight: number,
  pageNumber: number
): PdfParagraph[] {
  const spans = extractSpanRuns(textContent, pageWidth, pageHeight);
  if (spans.length === 0) {
    return [];
  }

  const bodyFontSize = computeBodyFontSize(spans);
  const lines = assembleLinesWithScripts(spans, bodyFontSize);
  mergeDropCapsIntoLines(spans, lines, bodyFontSize);

  const contentLines = lines.filter(
    (line) => !isRunningHeaderOrPageNumber(line, pageHeight, bodyFontSize)
  );
  if (contentLines.length === 0) {
    return [];
  }

  const regions = segmentPageLines(contentLines, pageWidth, bodyFontSize);
  const draftBlocks = regions.flatMap((region) =>
    groupRegionLines(region, pageNumber, pageWidth, pageHeight, bodyFontSize)
  );

  if (draftBlocks.length === 0) {
    return [];
  }

  const results: PdfParagraph[] = [];
  const footnotes: PdfParagraph[] = [];

  let titleIndex = -1;
  if (pageNumber === 1) {
    let bestFont = 0;
    for (let i = 0; i < draftBlocks.length; i++) {
      const b = draftBlocks[i];
      if (
        b.box.y < 0.45 &&
        b.fontSize >= bodyFontSize * 1.3 &&
        b.text.length <= 240 &&
        b.fontSize > bestFont
      ) {
        bestFont = b.fontSize;
        titleIndex = i;
      }
    }
  }

  let passedAuthorZone = false;
  let inReferencesZone = false;
  let i = 0;

  while (i < draftBlocks.length) {
    const block = draftBlocks[i];

    // Only attempt author grid consolidation once right after the paper title on page 1.
    if (!passedAuthorZone && pageNumber === 1 && titleIndex >= 0 && i > titleIndex) {
      const authorRun: DraftBlock[] = [];
      let j = i;
      while (j < draftBlocks.length && isLikelyAuthorBlock(draftBlocks[j], bodyFontSize)) {
        authorRun.push(draftBlocks[j]);
        j++;
      }

      const combinedAuthorText = authorRun.map((b) => b.text).join(' ');
      const hasStrongAuthorSignal =
        authorRun.length >= 2 ||
        (authorRun.length === 1 && AUTHOR_HINT_REGEX.test(combinedAuthorText));

      if (hasStrongAuthorSignal && authorRun.length > 0 && block.box.y < 0.55) {
        results.push(mergeDraftBlockGroup(authorRun, 'authors', bodyFontSize));
        passedAuthorZone = true;
        i = j;
        continue;
      }
    }

    const kind = classifyBlock(block, bodyFontSize, pageNumber, inReferencesZone);
    if (
      pageNumber === 1 &&
      titleIndex >= 0 &&
      i > titleIndex &&
      (kind === 'heading' || kind === 'body' || kind === 'caption')
    ) {
      passedAuthorZone = true;
    }

    if (
      kind === 'heading' &&
      /^(?:\d+\.?\s+|[IVX]+\.\s+)?(?:references|bibliography|参考文献)\b/i.test(block.text)
    ) {
      inReferencesZone = true;
    }

    if (
      /^[\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}$/.test(block.text) ||
      /^https?:\/\/\S+$/i.test(block.text)
    ) {
      i++;
      continue;
    }

    const paragraph: PdfParagraph = {
      id: `p${pageNumber}-tmp`,
      pageNumber,
      text: block.text,
      box: block.box,
      column: block.column,
      fontSize: block.fontSize,
      kind,
      centered: block.centered,
      skipTranslate: kind === 'authors' || kind === 'formula',
    };

    if (kind === 'footnote') {
      footnotes.push(paragraph);
    } else {
      results.push(paragraph);
    }
    i++;
  }

  const withFormulasMerged = mergeStackedFormulas(results);
  const withVisualRegions = extractVisualFigureAndTableRegions(withFormulasMerged, bodyFontSize);
  const ordered = [...withVisualRegions, ...footnotes].map((item, idx) => ({
    ...item,
    id: `p${pageNumber}-${idx}`,
  }));

  return resolveBoxOverlaps(ordered);
}
