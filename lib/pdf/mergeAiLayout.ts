import type { AiLayoutBox } from './aiLayoutModel';
import {
  AUTHOR_HINT_REGEX,
  FOOTNOTE_PREFIX_REGEX,
  NUMBERED_SECTION_REGEX,
  REFERENCE_ITEM_REGEX,
  STANDALONE_SECTION_REGEX,
  SUBSECTION_NUMBER_REGEX,
  assembleLinesWithScripts,
  buildAuthorRows,
  computeBodyFontSize,
  extractSpanRuns,
  inferColumnKind,
  mergeParagraphLines,
  unionBoxes,
  type DraftBlock,
  type PdfBlockKind,
  type PdfParagraph,
  type PdfTextBox,
  type SpanRun,
  type TextContentLike,
} from './extractParagraphs';

function isPointInsideBox(cx: number, cy: number, box: PdfTextBox, tolX = 0.005, tolY = 0.004): boolean {
  return (
    cx >= box.x - tolX &&
    cx <= box.x + box.width + tolX &&
    cy >= box.y - tolY &&
    cy <= box.y + box.height + tolY
  );
}

function verticalOverlapRatio(a: PdfTextBox, b: PdfTextBox): number {
  const top = Math.max(a.y, b.y);
  const bottom = Math.min(a.y + a.height, b.y + b.height);
  const overlap = Math.max(0, bottom - top);
  return overlap / Math.max(1e-5, Math.min(a.height, b.height));
}

function mergeFormulaCaptions(boxes: AiLayoutBox[]): AiLayoutBox[] {
  const formulas = boxes
    .filter((b) => b.label === 'isolate_formula')
    .map((b) => ({ ...b, box: { ...b.box } }));
  const captions = boxes.filter((b) => b.label === 'formula_caption');
  const others = boxes.filter((b) => b.label !== 'isolate_formula' && b.label !== 'formula_caption');

  for (const cap of captions) {
    let bestFormula: AiLayoutBox | null = null;
    let bestDist = Number.POSITIVE_INFINITY;
    for (const formula of formulas) {
      if (verticalOverlapRatio(formula.box, cap.box) < 0.25) {
        continue;
      }
      const dist = Math.abs(
        cap.box.x - (formula.box.x + formula.box.width)
      );
      if (dist < bestDist) {
        bestDist = dist;
        bestFormula = formula;
      }
    }

    if (bestFormula && bestDist <= 0.35) {
      bestFormula.box = unionBoxes([bestFormula.box, cap.box], 0.004, 0.004);
    }
  }

  return [...others, ...formulas];
}

function axisGap(aStart: number, aSize: number, bStart: number, bSize: number): number {
  const aEnd = aStart + aSize;
  const bEnd = bStart + bSize;
  if (aEnd < bStart) {
    return bStart - aEnd;
  }
  if (bEnd < aStart) {
    return aStart - bEnd;
  }
  return 0;
}

function mergeMultiPanelFigures(boxes: AiLayoutBox[]): AiLayoutBox[] {
  const figures = boxes
    .filter((b) => b.label === 'figure')
    .map((b) => ({ ...b, box: { ...b.box } }));
  if (figures.length <= 1) {
    return boxes;
  }

  const guards = boxes.filter(
    (b) =>
      b.label === 'figure_caption' ||
      b.label === 'table_caption' ||
      b.label === 'title' ||
      (b.label === 'plain text' && b.box.height >= 0.03)
  );
  const nonFigures = boxes.filter((b) => b.label !== 'figure');

  const isGuarded = (mergedBox: PdfTextBox, boxA: PdfTextBox, boxB: PdfTextBox) =>
    guards.some((g) => {
      const cx = g.box.x + g.box.width / 2;
      const cy = g.box.y + g.box.height / 2;
      if (!isPointInsideBox(cx, cy, mergedBox, 0.002, 0.002)) {
        return false;
      }
      return (
        !isPointInsideBox(cx, cy, boxA, 0.004, 0.004) &&
        !isPointInsideBox(cx, cy, boxB, 0.004, 0.004)
      );
    });

  let mergedAny = true;
  while (mergedAny && figures.length > 1) {
    mergedAny = false;
    for (let i = 0; i < figures.length; i++) {
      for (let j = i + 1; j < figures.length; j++) {
        const a = figures[i];
        const b = figures[j];
        const gapX = axisGap(a.box.x, a.box.width, b.box.x, b.box.width);
        const gapY = axisGap(a.box.y, a.box.height, b.box.y, b.box.height);
        if (gapX > 0.05 || gapY > 0.05) {
          continue;
        }
        const unionBox = unionBoxes([a.box, b.box], 0, 0);
        if (isGuarded(unionBox, a.box, b.box)) {
          continue;
        }
        a.box = unionBox;
        a.confidence = Math.max(a.confidence, b.confidence);
        figures.splice(j, 1);
        mergedAny = true;
        break;
      }
      if (mergedAny) {
        break;
      }
    }
  }

  return [...nonFigures, ...figures];
}

function sortReadingOrder(items: PdfParagraph[]): PdfParagraph[] {
  const leftCount = items.filter((item) => item.column === 'left').length;
  const rightCount = items.filter((item) => item.column === 'right').length;
  const byVertical = [...items].sort((a, b) => a.box.y - b.box.y || a.box.x - b.box.x);

  if (leftCount < 2 || rightCount < 2) {
    return byVertical;
  }

  const ordered: PdfParagraph[] = [];
  let pendingLeft: PdfParagraph[] = [];
  let pendingRight: PdfParagraph[] = [];

  const flush = () => {
    if (pendingLeft.length > 0) {
      ordered.push(...pendingLeft.sort((a, b) => a.box.y - b.box.y || a.box.x - b.box.x));
      pendingLeft = [];
    }
    if (pendingRight.length > 0) {
      ordered.push(...pendingRight.sort((a, b) => a.box.y - b.box.y || a.box.x - b.box.x));
      pendingRight = [];
    }
  };

  for (const item of byVertical) {
    if (item.column === 'full') {
      flush();
      ordered.push(item);
    } else if (item.column === 'left') {
      pendingLeft.push(item);
    } else {
      pendingRight.push(item);
    }
  }

  flush();
  return ordered;
}

export function buildParagraphsFromAiLayout(
  textContent: TextContentLike,
  aiBoxes: AiLayoutBox[],
  pageWidth: number,
  pageHeight: number,
  pageNumber: number
): PdfParagraph[] {
  if (!pageWidth || !pageHeight || aiBoxes.length === 0) {
    return [];
  }

  const spans = extractSpanRuns(textContent, pageWidth, pageHeight);
  const bodyFontSize = spans.length > 0 ? computeBodyFontSize(spans) : 10;
  const normalizedBoxes = mergeMultiPanelFigures(
    mergeFormulaCaptions(aiBoxes).filter((b) => b.label !== 'abandon')
  );

  const consumedSpanIndices = new Set<number>();

  // Mark all spans inside abandon / figure / table / isolate_formula boxes as consumed
  // so internal diagram labels, table cells, and formula tokens are never extracted as prose.
  const suppressBoxes = [
    ...aiBoxes.filter((b) => b.label === 'abandon').map((b) => b.box),
    ...normalizedBoxes
      .filter((b) => b.label === 'figure' || b.label === 'table' || b.label === 'isolate_formula')
      .map((b) => b.box),
  ];

  for (let idx = 0; idx < spans.length; idx++) {
    const span = spans[idx];
    const cx = (span.left + span.right) / 2 / pageWidth;
    const cy = (span.top + span.bottom) / 2 / pageHeight;
    if (suppressBoxes.some((box) => isPointInsideBox(cx, cy, box, 0.014, 0.01))) {
      consumedSpanIndices.add(idx);
    }
  }

  const nonFootnotes: PdfParagraph[] = [];
  const footnotes: PdfParagraph[] = [];

  // 1. Visual regions (cropped straight from PDF canvas)
  for (const item of normalizedBoxes) {
    if (item.label === 'figure' || item.label === 'table' || item.label === 'isolate_formula') {
      const paddedBox = unionBoxes([item.box], 0.006, 0.005);
      const kind: PdfBlockKind =
        item.label === 'isolate_formula' ? 'formula' : item.label === 'table' ? 'table' : 'figure';
      nonFootnotes.push({
        id: `p${pageNumber}-ai-tmp`,
        pageNumber,
        text: '',
        box: paddedBox,
        column: inferColumnKind(
          paddedBox.x * pageWidth,
          (paddedBox.x + paddedBox.width) * pageWidth,
          pageWidth
        ),
        fontSize: bodyFontSize,
        kind,
        centered: item.label === 'isolate_formula',
        skipTranslate: true,
      });
    }
  }

  // 2. Text regions matched to unconsumed spans
  interface MatchedTextBox {
    aiLabel: AiLayoutBox['label'];
    draft: DraftBlock;
  }

  const textMatches: MatchedTextBox[] = [];
  const textBoxes = normalizedBoxes
    .filter(
      (b) =>
        b.label === 'title' ||
        b.label === 'plain text' ||
        b.label === 'figure_caption' ||
        b.label === 'table_caption' ||
        b.label === 'table_footnote'
    )
    .sort((a, b) => a.box.y - b.box.y || a.box.x - b.box.x);

  for (const item of textBoxes) {
    const boxSpans: SpanRun[] = [];
    for (let idx = 0; idx < spans.length; idx++) {
      if (consumedSpanIndices.has(idx)) {
        continue;
      }
      const span = spans[idx];
      const cx = (span.left + span.right) / 2 / pageWidth;
      const cy = (span.top + span.bottom) / 2 / pageHeight;
      if (isPointInsideBox(cx, cy, item.box, 0.006, 0.005)) {
        boxSpans.push(span);
        consumedSpanIndices.add(idx);
      }
    }

    if (boxSpans.length === 0) {
      continue;
    }

    const lines = assembleLinesWithScripts(boxSpans, bodyFontSize);
    const text = mergeParagraphLines(lines);
    if (!text) {
      continue;
    }

    const totalChars = lines.reduce((sum, l) => sum + Math.max(1, l.totalChars), 0);
    const boldChars = lines.reduce((sum, l) => sum + l.boldChars, 0);
    const mathChars = lines.reduce((sum, l) => sum + l.mathChars, 0);
    const avgFont = lines.reduce((sum, l) => sum + l.fontSize, 0) / lines.length;

    textMatches.push({
      aiLabel: item.label,
      draft: {
        pageNumber,
        text,
        box: item.box,
        column: inferColumnKind(
          item.box.x * pageWidth,
          (item.box.x + item.box.width) * pageWidth,
          pageWidth
        ),
        fontSize: avgFont,
        isBold: boldChars / totalChars >= 0.6,
        mathCharRatio: mathChars / totalChars,
        centered: Math.abs(item.box.x + item.box.width / 2 - 0.5) < 0.08 && item.box.width < 0.84,
        rawLines: lines,
      },
    });
  }

  // Detect Page-1 paper title and consolidate following author metadata blocks
  let mainTitleIndex = -1;
  if (pageNumber === 1) {
    let bestFont = 0;
    for (let i = 0; i < textMatches.length; i++) {
      const m = textMatches[i];
      if (
        m.aiLabel === 'title' &&
        m.draft.box.y < 0.42 &&
        m.draft.fontSize >= bodyFontSize * 1.25 &&
        m.draft.fontSize > bestFont
      ) {
        bestFont = m.draft.fontSize;
        mainTitleIndex = i;
      }
    }
  }

  let passedAuthorZone = false;
  let inReferencesZone = false;
  let i = 0;

  while (i < textMatches.length) {
    const { aiLabel, draft } = textMatches[i];

    if (!passedAuthorZone && pageNumber === 1 && mainTitleIndex >= 0 && i > mainTitleIndex) {
      const authorDrafts: DraftBlock[] = [];
      let j = i;
      while (j < textMatches.length) {
        const cand = textMatches[j];
        if (cand.aiLabel !== 'plain text' || cand.draft.box.y >= 0.54) {
          break;
        }
        const t = cand.draft.text.trim();
        if (
          STANDALONE_SECTION_REGEX.test(t) ||
          NUMBERED_SECTION_REGEX.test(t) ||
          /^abstract\b/i.test(t) ||
          /^摘要\b/.test(t) ||
          (t.length >= 170 && !t.includes('@'))
        ) {
          break;
        }
        if (AUTHOR_HINT_REGEX.test(t) || (t.length <= 125 && !/[.。]$/.test(t))) {
          authorDrafts.push(cand.draft);
          j++;
        } else {
          break;
        }
      }

      const combined = authorDrafts.map((d) => d.text).join(' ');
      if (
        authorDrafts.length > 0 &&
        (authorDrafts.length >= 2 || AUTHOR_HINT_REGEX.test(combined))
      ) {
        const authorRows = buildAuthorRows(authorDrafts, bodyFontSize);
        const authorText =
          authorRows.length > 0
            ? authorRows
                .map((row) => row.map((e) => [e.name, ...e.meta].join(' · ')).join('  |  '))
                .join('\n')
            : authorDrafts.map((d) => d.text).join('\n');

        nonFootnotes.push({
          id: `p${pageNumber}-ai-tmp`,
          pageNumber,
          text: authorText,
          box: unionBoxes(authorDrafts.map((d) => d.box)),
          column: 'full',
          fontSize: bodyFontSize,
          kind: 'authors',
          centered: true,
          skipTranslate: true,
          authorRows,
        });
        passedAuthorZone = true;
        i = j;
        continue;
      }
    }

    let kind: PdfBlockKind = 'body';
    if (aiLabel === 'figure_caption' || aiLabel === 'table_caption') {
      kind = 'caption';
    } else if (aiLabel === 'table_footnote') {
      kind = 'footnote';
    } else if (aiLabel === 'title') {
      if (i === mainTitleIndex) {
        kind = 'title';
      } else if (SUBSECTION_NUMBER_REGEX.test(draft.text.trim())) {
        kind = 'subheading';
      } else {
        kind = 'heading';
      }
    } else if (
      draft.box.y > 0.76 &&
      draft.fontSize <= bodyFontSize * 0.94 &&
      FOOTNOTE_PREFIX_REGEX.test(draft.text)
    ) {
      kind = 'footnote';
    } else if (inReferencesZone || REFERENCE_ITEM_REGEX.test(draft.text)) {
      kind = 'reference';
    } else if (STANDALONE_SECTION_REGEX.test(draft.text)) {
      kind = 'heading';
    } else if (SUBSECTION_NUMBER_REGEX.test(draft.text) && draft.text.length <= 120) {
      kind = 'subheading';
    } else if (NUMBERED_SECTION_REGEX.test(draft.text) && draft.text.length <= 120) {
      kind = 'heading';
    }

    if (
      pageNumber === 1 &&
      mainTitleIndex >= 0 &&
      i > mainTitleIndex &&
      (kind === 'heading' || kind === 'body' || kind === 'caption')
    ) {
      passedAuthorZone = true;
    }

    if (
      kind === 'heading' &&
      /^(?:\d+\.?\s+|[IVX]+\.\s+)?(?:references|bibliography|参考文献)\b/i.test(draft.text)
    ) {
      inReferencesZone = true;
    }

    const paragraph: PdfParagraph = {
      id: `p${pageNumber}-ai-tmp`,
      pageNumber,
      text: draft.text,
      box: draft.box,
      column: draft.column,
      fontSize: draft.fontSize,
      kind,
      centered: draft.centered,
      skipTranslate: false,
    };

    if (kind === 'footnote') {
      footnotes.push(paragraph);
    } else {
      nonFootnotes.push(paragraph);
    }
    i++;
  }

  const ordered = [...sortReadingOrder(nonFootnotes), ...footnotes];
  return ordered.map((item, idx) => ({
    ...item,
    id: `p${pageNumber}-${idx}`,
  }));
}
