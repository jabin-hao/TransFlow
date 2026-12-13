import React, { useEffect, useRef, useState } from 'react';
import { TextLayer, type PDFDocumentProxy, type RenderTask } from 'pdfjs-dist';

import { detectPageLayout, isAiLayoutReady } from '~lib/pdf/aiLayoutModel';
import {
  extractPageParagraphs,
  type PdfParagraph,
  type PdfTextBox,
} from '~lib/pdf/extractParagraphs';
import { buildParagraphsFromAiLayout } from '~lib/pdf/mergeAiLayout';
import { registerTextLayerSelection } from '~lib/pdf/textLayerSelection';

export interface PdfPageSize {
  width: number;
  height: number;
}

interface PdfPageViewProps {
  pdfDoc: PDFDocumentProxy;
  pageNumber: number;
  scale: number;
  scrollRootRef: React.RefObject<HTMLDivElement | null>;
  aiLayoutEnabled?: boolean;
  aiLayoutVersion?: number;
  onParagraphsExtracted: (pageNumber: number, paragraphs: PdfParagraph[]) => void;
  onVisibilityChange: (pageNumber: number, ratio: number) => void;
  onPageSizeChange?: (pageNumber: number, size: PdfPageSize) => void;
}

const DEFAULT_WIDTH = 612;
const DEFAULT_HEIGHT = 792;

const isCancelledError = (error: unknown) =>
  error instanceof Error &&
  (error.name === 'RenderingCancelledException' || error.name === 'AbortException');

function cropCanvasRegion(sourceCanvas: HTMLCanvasElement, box: PdfTextBox): string | undefined {
  const sx = Math.max(0, Math.floor(box.x * sourceCanvas.width));
  const sy = Math.max(0, Math.floor(box.y * sourceCanvas.height));
  const sw = Math.min(sourceCanvas.width - sx, Math.ceil(box.width * sourceCanvas.width));
  const sh = Math.min(sourceCanvas.height - sy, Math.ceil(box.height * sourceCanvas.height));
  if (sw < 16 || sh < 12) {
    return undefined;
  }

  const maxOutWidth = 1200;
  const ratio = sw > maxOutWidth ? maxOutWidth / sw : 1;
  const dw = Math.max(1, Math.round(sw * ratio));
  const dh = Math.max(1, Math.round(sh * ratio));

  const offscreen = document.createElement('canvas');
  offscreen.width = dw;
  offscreen.height = dh;
  const ctx = offscreen.getContext('2d');
  if (!ctx) {
    return undefined;
  }

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, dw, dh);
  ctx.drawImage(sourceCanvas, sx, sy, sw, sh, 0, 0, dw, dh);

  try {
    const data = ctx.getImageData(0, 0, dw, dh).data;
    let totalSamples = 0;
    let nonWhiteSamples = 0;
    for (let idx = 0; idx < data.length; idx += 32) {
      totalSamples += 1;
      if (data[idx] < 245 || data[idx + 1] < 245 || data[idx + 2] < 245) {
        nonWhiteSamples += 1;
      }
    }
    if (totalSamples === 0 || nonWhiteSamples / totalSamples < 0.0035) {
      return undefined;
    }
  } catch {
    // Allow crop even if pixel inspection is unavailable.
  }

  return offscreen.toDataURL('image/png');
}

const PdfPageView: React.FC<PdfPageViewProps> = ({
  pdfDoc,
  pageNumber,
  scale,
  scrollRootRef,
  aiLayoutEnabled = false,
  aiLayoutVersion = 0,
  onParagraphsExtracted,
  onVisibilityChange,
  onPageSizeChange,
}) => {
  const shellRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const textLayerRef = useRef<HTMLDivElement | null>(null);

  const [baseSize, setBaseSize] = useState<PdfPageSize>({
    width: DEFAULT_WIDTH,
    height: DEFAULT_HEIGHT,
  });
  const [shouldRender, setShouldRender] = useState(pageNumber <= 2);

  useEffect(() => {
    let active = true;
    pdfDoc
      .getPage(pageNumber)
      .then((page) => {
        if (!active) {
          return;
        }
        const viewport = page.getViewport({ scale: 1 });
        const nextSize = { width: viewport.width, height: viewport.height };
        setBaseSize(nextSize);
        onPageSizeChange?.(pageNumber, nextSize);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [onPageSizeChange, pdfDoc, pageNumber]);

  useEffect(() => {
    const target = shellRef.current;
    if (!target) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setShouldRender(true);
          }
          onVisibilityChange(pageNumber, entry.isIntersecting ? entry.intersectionRatio : 0);
        }
      },
      {
        root: scrollRootRef.current,
        rootMargin: '500px 0px',
        threshold: [0, 0.15, 0.4, 0.7],
      }
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [onVisibilityChange, pageNumber, scrollRootRef]);

  useEffect(() => {
    if (!shouldRender) {
      return;
    }

    let cancelled = false;
    let renderTask: RenderTask | null = null;
    let textLayer: TextLayer | null = null;
    let cleanupSelection: (() => void) | null = null;

    const renderPage = async () => {
      const page = await pdfDoc.getPage(pageNumber);
      if (cancelled) {
        return;
      }

      const canvas = canvasRef.current;
      const textLayerContainer = textLayerRef.current;
      if (!canvas || !textLayerContainer) {
        return;
      }

      const viewport = page.getViewport({ scale });
      const unscaledViewport = page.getViewport({ scale: 1 });
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.max(1, Math.floor(viewport.width * dpr));
      canvas.height = Math.max(1, Math.floor(viewport.height * dpr));
      canvas.style.width = `${viewport.width}px`;
      canvas.style.height = `${viewport.height}px`;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        return;
      }

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      renderTask = page.render({
        canvasContext: ctx,
        viewport,
        transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined,
      });

      const textContentPromise = page.getTextContent();
      await renderTask.promise;
      if (cancelled) {
        return;
      }

      const textContent = await textContentPromise;
      if (cancelled) {
        return;
      }

      let extracted: PdfParagraph[] | null = null;
      if (aiLayoutEnabled && isAiLayoutReady()) {
        try {
          const aiBoxes = await detectPageLayout(canvas);
          if (cancelled) {
            return;
          }
          if (aiBoxes.length > 0) {
            extracted = buildParagraphsFromAiLayout(
              textContent,
              aiBoxes,
              unscaledViewport.width,
              unscaledViewport.height,
              pageNumber
            );
          }
        } catch (aiError) {
          console.warn(`[PDF AI] Layout detection failed on page ${pageNumber}:`, aiError);
        }
      }

      if (!extracted || extracted.length === 0) {
        extracted = extractPageParagraphs(
          textContent,
          unscaledViewport.width,
          unscaledViewport.height,
          pageNumber
        );
      }
      const enriched = extracted
        .map((item) => {
          if (item.kind === 'figure' || item.kind === 'table' || item.kind === 'formula') {
            const imageDataUrl = cropCanvasRegion(canvas, item.box);
            return imageDataUrl ? { ...item, imageDataUrl } : item;
          }
          return item;
        })
        .filter((item) => !((item.kind === 'figure' || item.kind === 'table') && !item.imageDataUrl));
      onParagraphsExtracted(pageNumber, enriched);

      textLayerContainer.innerHTML = '';
      textLayer = new TextLayer({
        textContentSource: textContent,
        container: textLayerContainer,
        viewport,
      });

      await textLayer.render();
      if (!cancelled) {
        cleanupSelection = registerTextLayerSelection(textLayerContainer);
      }
    };

    renderPage().catch((error) => {
      if (!cancelled && !isCancelledError(error)) {
        console.error(`[PDF] Failed to render page ${pageNumber}:`, error);
      }
    });

    return () => {
      cancelled = true;
      cleanupSelection?.();
      cleanupSelection = null;
      try {
        renderTask?.cancel();
      } catch {
        // Ignore cancellation cleanup errors.
      }
      try {
        textLayer?.cancel();
      } catch {
        // Ignore cancellation cleanup errors.
      }
    };
  }, [aiLayoutEnabled, aiLayoutVersion, onParagraphsExtracted, pageNumber, pdfDoc, scale, shouldRender]);

  const widthPx = baseSize.width * scale;
  const heightPx = baseSize.height * scale;

  return (
    <div
      ref={shellRef}
      data-pdf-page={pageNumber}
      className="tf-pdf-page-shell"
      style={
        {
          width: `${widthPx}px`,
          height: `${heightPx}px`,
          '--scale-factor': String(scale),
        } as React.CSSProperties
      }
    >
      <div className="tf-pdf-page-badge">{pageNumber}</div>
      <canvas ref={canvasRef} />
      <div ref={textLayerRef} className="textLayer tf-pdf-text-layer" />
    </div>
  );
};

export default PdfPageView;
