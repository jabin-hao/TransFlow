import 'antd/dist/reset.css';
import '~lib/theme/scrollbar.css';
import '~contents/styles/theme.css';
import '~contents/styles/index.css';
import './pdf-viewer.css';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { App, Button, Input, Segmented, Select, Space, Spin, Switch, Tooltip, Typography } from 'antd';
import type { Locale } from 'antd/es/locale';
import * as pdfjsLib from 'pdfjs-dist';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { I18nextProvider, useTranslation } from 'react-i18next';

import i18n, { initI18n } from '~i18n';
import TranslatorIcon from '~contents/components/TranslatorIcon';
import TranslatorResult from '~contents/components/TranslatorResult';
import {
  createOverlayAnchor,
  getIconPosition,
  getOverlayPosition,
  resolveAnchoredPosition,
  type OverlayAnchor,
} from '~contents/utils/overlayPosition';
import EngineOptionLabel from '~lib/components/EngineOptionLabel';
import Icon from '~lib/components/Icon';
import ProviderBrandIcon from '~lib/components/ProviderBrandIcon';
import { getProviderOption } from '~lib/constants/customEngines';
import { TRANSLATE_ENGINES } from '~lib/constants/engines';
import { buildLanguageSelectOptions, filterLanguageSelectOption } from '~lib/constants/languages';
import type { PdfSideBySideLayout, PdfTranslateMode } from '~lib/constants/types';
import { extractPageParagraphs, type PdfParagraph } from '~lib/pdf/extractParagraphs';
import { fetchPdfBytes } from '~lib/pdf/fetchPdf';
import { speakPdfText, stopPdfSpeech, translatePdfBatch, translatePdfText } from '~lib/pdf/pdfApi';
import { extractPdfDisplayName } from '~lib/pdf/url';
import {
  useEngineSettings,
  useLanguageSettings,
  usePdfTranslateSettings,
  useSpeechSettings,
  useTextTranslateSettings,
} from '~lib/settings/settings';
import { loadAntdLocale } from '~lib/theme/antdLocale';
import { ThemeProvider, useTheme } from '~lib/theme/theme';
import { setupSelectionHandler } from '~lib/translate/selection';
import PdfPageView, { type PdfPageSize } from './components/PdfPageView';

const { Text } = Typography;

pdfjsLib.GlobalWorkerOptions.workerSrc = chrome.runtime.getURL('pdfjs/pdf.worker.min.mjs');

const RESULT_SIZE = { width: 400, height: 150 };
const ICON_SIZE = { width: 32, height: 32 };
const BATCH_CHUNK_SIZE = 12;
const DEFAULT_PAGE_SIZE: PdfPageSize = { width: 612, height: 792 };
const SIDE_PANE_RATIO_KEY = 'tf_pdf_side_pane_ratio';
const DEFAULT_SIDE_PANE_RATIO = 0.48;

function readStoredRatio(key: string, fallback: number, min: number, max: number): number {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      return fallback;
    }
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) {
      return fallback;
    }
    return Math.min(max, Math.max(min, parsed));
  } catch {
    return fallback;
  }
}

function writeStoredRatio(key: string, value: number) {
  try {
    window.localStorage.setItem(key, value.toFixed(4));
  } catch {
    // Ignore storage quota / private mode errors.
  }
}

type IconState = { x: number; y: number; text: string };
type ResultState = { x: number; y: number; originalText: string };

const themeIconMap = {
  auto: <Icon name="brightness-auto" size={18} />,
  light: <Icon name="sun" size={18} />,
  dark: <Icon name="moon" size={18} />,
};

const themeOrder = ['auto', 'light', 'dark'] as const;

function computeFitScale(
  workspaceWidth: number,
  basePageWidth: number,
  mode: PdfTranslateMode,
  sidePaneRatio: number
): number {
  if (!workspaceWidth || !basePageWidth) {
    return 1.25;
  }

  let availableWidth = workspaceWidth - 80;
  let maxScale = 1.75;

  if (mode === 'side-by-side') {
    const sidePaneWidth = Math.min(
      workspaceWidth * 0.74,
      Math.max(260, Math.min(workspaceWidth - 320, workspaceWidth * sidePaneRatio))
    );
    availableWidth = Math.max(280, workspaceWidth - sidePaneWidth - 48);
    maxScale = 2.4;
  }

  const raw = availableWidth / basePageWidth;
  return Number(Math.min(maxScale, Math.max(0.75, raw)).toFixed(2));
}

const PdfViewerInner: React.FC = () => {
  const { t, i18n: i18nInstance } = useTranslation();
  const { message } = App.useApp();
  const { themeMode, setThemeMode } = useTheme();
  const { engineSettings, setDefaultEngine } = useEngineSettings();
  const { languageSettings, updateLanguages } = useLanguageSettings();
  const { speechSettings } = useSpeechSettings();
  const { textTranslateSettings } = useTextTranslateSettings();
  const { pdfTranslateSettings, updatePdfTranslateSettings } = usePdfTranslateSettings();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const workspaceRef = useRef<HTMLElement | null>(null);
  const canvasPaneRef = useRef<HTMLDivElement | null>(null);
  const sidePaneRef = useRef<HTMLDivElement | null>(null);
  const isManualZoomRef = useRef(false);
  const isResizingRef = useRef(false);
  const scrollSyncSourceRef = useRef<'left' | 'right' | null>(null);
  const scrollSyncTimerRef = useRef<number | null>(null);
  const activeDocIdRef = useRef(0);
  const visibilityMapRef = useRef(new Map<number, number>());
  const translatingPagesRef = useRef(new Set<string>());

  const [sidePaneRatio, setSidePaneRatio] = useState(() =>
    readStoredRatio(SIDE_PANE_RATIO_KEY, DEFAULT_SIDE_PANE_RATIO, 0.24, 0.74)
  );
  const [resizing, setResizing] = useState(false);
  const sidePaneRatioRef = useRef(sidePaneRatio);
  sidePaneRatioRef.current = sidePaneRatio;

  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
  const [docTitle, setDocTitle] = useState('');
  const [numPages, setNumPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageInput, setPageInput] = useState('1');
  const [scale, setScale] = useState(1.25);
  const [loadingDoc, setLoadingDoc] = useState(false);
  const [loadError, setLoadError] = useState<'none' | 'file-blocked' | 'generic'>('none');
  const [urlInput, setUrlInput] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  const [pageSizes, setPageSizes] = useState<Record<number, PdfPageSize>>({});
  const [paragraphsByPage, setParagraphsByPage] = useState<Record<number, PdfParagraph[]>>({});
  const [translationsByPage, setTranslationsByPage] = useState<
    Record<number, Record<string, string>>
  >({});
  const [translatingPageSet, setTranslatingPageSet] = useState<Record<number, boolean>>({});
  const [batchProgress, setBatchProgress] = useState<{ current: number; total: number } | null>(
    null
  );

  // Selection translation overlay state (same UX as web pages)
  const [icon, setIcon] = useState<IconState | null>(null);
  const [result, setResult] = useState<ResultState | null>(null);
  const [shouldTranslate, setShouldTranslate] = useState(false);
  const resultRef = useRef<ResultState | null>(null);
  const iconAnchorRef = useRef<OverlayAnchor | null>(null);
  const resultAnchorRef = useRef<OverlayAnchor | null>(null);
  resultRef.current = result;

  const engine = engineSettings.default;
  const targetLang = languageSettings.pageTarget;
  const translateMode = pdfTranslateSettings.translateMode;
  const sideBySideLayout = pdfTranslateSettings.sideBySideLayout;
  const isSideBySide = translateMode === 'side-by-side';

  const langOptions = useMemo(
    () =>
      buildLanguageSelectOptions(i18nInstance.language, {
        favorites: languageSettings.favorites,
        favoritesGroupLabel: t('common.favoriteLanguages'),
        otherGroupLabel: t('common.otherLanguages'),
      }),
    [i18nInstance.language, languageSettings.favorites, t]
  );

  const engineOptions = useMemo(
    () => [
      ...TRANSLATE_ENGINES,
      ...engineSettings.customEngines
        .filter((customEngine) => customEngine.enabled)
        .map((customEngine) => ({
          value: customEngine.id,
          label: customEngine.name,
          provider:
            customEngine.provider || (customEngine.type === 'llm' ? 'openai' : 'custom-api'),
        })),
    ],
    [engineSettings.customEngines]
  );

  const resetDocumentState = useCallback(() => {
    isManualZoomRef.current = false;
    setIcon(null);
    setResult(null);
    setShouldTranslate(false);
    iconAnchorRef.current = null;
    resultAnchorRef.current = null;
    visibilityMapRef.current.clear();
    translatingPagesRef.current.clear();
    setPageSizes({});
    setParagraphsByPage({});
    setTranslationsByPage({});
    setTranslatingPageSet({});
    setBatchProgress(null);
    setCurrentPage(1);
    setPageInput('1');
  }, []);

  const loadPdfFromBytes = useCallback(
    async (bytes: Uint8Array, title: string) => {
      const requestId = ++activeDocIdRef.current;
      setLoadingDoc(true);
      setLoadError('none');
      resetDocumentState();

      try {
        const loadingTask = pdfjsLib.getDocument({
          data: bytes,
          cMapUrl: chrome.runtime.getURL('pdfjs/cmaps/'),
          cMapPacked: true,
          standardFontDataUrl: chrome.runtime.getURL('pdfjs/standard_fonts/'),
        });

        const nextDoc = await loadingTask.promise;
        if (requestId !== activeDocIdRef.current) {
          void nextDoc.destroy();
          return;
        }

        setPdfDoc((prev) => {
          if (prev) {
            void prev.destroy();
          }
          return nextDoc;
        });
        setDocTitle(title);
        setNumPages(nextDoc.numPages);
      } catch (error) {
        if (requestId === activeDocIdRef.current) {
          console.error('[PDF Viewer] Failed to parse PDF bytes:', error);
          setLoadError('generic');
          message.error(t('pdfTranslate.loadFailed'));
        }
      } finally {
        if (requestId === activeDocIdRef.current) {
          setLoadingDoc(false);
        }
      }
    },
    [message, resetDocumentState, t]
  );

  useEffect(() => {
    const readerTitle = t('pdfTranslate.readerTitle');
    document.title = docTitle ? `${docTitle} - ${readerTitle}` : readerTitle;
  }, [docTitle, t]);

  const loadPdfFromUrl = useCallback(
    async (srcUrl: string) => {
      const trimmed = srcUrl.trim();
      if (!trimmed) {
        return;
      }

      const requestId = activeDocIdRef.current + 1;
      activeDocIdRef.current = requestId;
      setLoadingDoc(true);
      setLoadError('none');
      resetDocumentState();
      setUrlInput(trimmed);

      try {
        const fetched = await fetchPdfBytes(trimmed);
        if (requestId !== activeDocIdRef.current) {
          return;
        }
        const displayTitle =
          fetched.title || extractPdfDisplayName(fetched.resolvedUrl || trimmed);
        await loadPdfFromBytes(fetched.bytes, displayTitle);
      } catch (error) {
        if (requestId !== activeDocIdRef.current) {
          return;
        }
        console.error('[PDF Viewer] Failed to fetch PDF URL:', error);
        const isFileProtocol = trimmed.toLowerCase().startsWith('file://');
        setLoadError(isFileProtocol ? 'file-blocked' : 'generic');
        setLoadingDoc(false);
        if (!isFileProtocol) {
          message.error(t('pdfTranslate.loadFailed'));
        }
      }
    },
    [loadPdfFromBytes, message, resetDocumentState, t]
  );

  const loadLocalFile = useCallback(
    async (file: File) => {
      try {
        const buffer = await file.arrayBuffer();
        await loadPdfFromBytes(new Uint8Array(buffer), file.name || 'Document.pdf');
      } catch (error) {
        console.error('[PDF Viewer] Failed to read local PDF file:', error);
        message.error(t('pdfTranslate.loadFailed'));
      }
    },
    [loadPdfFromBytes, message, t]
  );

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const src = params.get('src');
    if (src) {
      void loadPdfFromUrl(src);
    }

    return () => {
      activeDocIdRef.current++;
      if (scrollSyncTimerRef.current !== null) {
        window.clearTimeout(scrollSyncTimerRef.current);
        scrollSyncTimerRef.current = null;
      }
      setPdfDoc((prev) => {
        if (prev) {
          void prev.destroy();
        }
        return null;
      });
    };
  }, [loadPdfFromUrl]);

  // Global drag & drop support
  useEffect(() => {
    let dragCounter = 0;

    const handleDragEnter = (event: DragEvent) => {
      event.preventDefault();
      dragCounter++;
      if (dragCounter === 1) {
        setIsDragging(true);
      }
    };

    const handleDragOver = (event: DragEvent) => {
      event.preventDefault();
    };

    const handleDragLeave = (event: DragEvent) => {
      event.preventDefault();
      dragCounter = Math.max(0, dragCounter - 1);
      if (dragCounter === 0) {
        setIsDragging(false);
      }
    };

    const handleDrop = (event: DragEvent) => {
      event.preventDefault();
      dragCounter = 0;
      setIsDragging(false);

      const file = event.dataTransfer?.files?.[0];
      if (file && (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf'))) {
        void loadLocalFile(file);
      }
    };

    window.addEventListener('dragenter', handleDragEnter);
    window.addEventListener('dragover', handleDragOver);
    window.addEventListener('dragleave', handleDragLeave);
    window.addEventListener('drop', handleDrop);

    return () => {
      window.removeEventListener('dragenter', handleDragEnter);
      window.removeEventListener('dragover', handleDragOver);
      window.removeEventListener('dragleave', handleDragLeave);
      window.removeEventListener('drop', handleDrop);
    };
  }, [loadLocalFile]);

  // Native selection translation integration
  const showMessage = useCallback(
    (type: 'success' | 'error' | 'warning' | 'info', content: string) => {
      void message[type](content);
    },
    [message]
  );

  const openResult = useCallback((text: string, rect: DOMRect, range?: Range) => {
    const pos = getOverlayPosition(rect, RESULT_SIZE);
    resultAnchorRef.current = createOverlayAnchor(pos, rect, range);
    iconAnchorRef.current = null;
    setResult({ ...pos, originalText: text });
    setShouldTranslate(true);
    setIcon(null);
  }, []);

  const openIcon = useCallback((text: string, rect: DOMRect, range?: Range) => {
    const pos = getIconPosition(rect, ICON_SIZE);
    iconAnchorRef.current = createOverlayAnchor(pos, rect, range);
    setIcon({ ...pos, text });
  }, []);

  const clearTranslationState = useCallback(() => {
    iconAnchorRef.current = null;
    resultAnchorRef.current = null;
    setIcon(null);
    setResult(null);
    setShouldTranslate(false);
  }, []);

  const handleTranslationComplete = useCallback(() => {}, []);

  const handleCloseResult = useCallback(() => {
    resultAnchorRef.current = null;
    setResult(null);
    setShouldTranslate(false);
  }, []);

  const showTranslationIcon = useCallback(
    (text: string, rect: DOMRect, forceTranslate = false, range?: Range) => {
      if (resultRef.current) {
        return;
      }

      if (textTranslateSettings.selectTranslate || forceTranslate) {
        openResult(text, rect, range);
        return;
      }

      openIcon(text, rect, range);
    },
    [openIcon, openResult, textTranslateSettings.selectTranslate]
  );

  const triggerTranslation = useCallback(() => {
    const selection = window.getSelection();
    const selectedText = selection?.toString().trim();

    if (!selectedText || !selection || selection.rangeCount === 0) {
      if (icon) {
        const iconRange = iconAnchorRef.current?.range;
        let rect: DOMRect | null = null;
        if (iconRange) {
          try {
            const candidate = iconRange.getBoundingClientRect();
            if (candidate.width > 0 || candidate.height > 0) {
              rect = candidate;
            }
          } catch {
            rect = null;
          }
        }
        if (rect && iconRange) {
          openResult(icon.text, rect, iconRange);
        } else {
          const fallbackPos = { x: icon.x, y: icon.y + 30 };
          resultAnchorRef.current = createOverlayAnchor(fallbackPos);
          iconAnchorRef.current = null;
          setResult({ ...fallbackPos, originalText: icon.text });
          setShouldTranslate(true);
          setIcon(null);
        }
      }
      return;
    }

    const range = selection.getRangeAt(0);
    openResult(selectedText, range.getBoundingClientRect(), range);
  }, [icon, openResult]);

  useEffect(() => {
    if (!pdfDoc) {
      return;
    }

    return setupSelectionHandler(
      document,
      showTranslationIcon,
      clearTranslationState,
      textTranslateSettings.enabled,
      {
        selectTranslate: textTranslateSettings.selectTranslate,
        quickTranslate: textTranslateSettings.quickTranslate,
        pressKeyTranslate: textTranslateSettings.pressKeyTranslate,
      }
    );
  }, [clearTranslationState, pdfDoc, showTranslationIcon, textTranslateSettings]);

  const hasOverlay = Boolean(icon || result);

  useEffect(() => {
    if (!hasOverlay) {
      return;
    }

    let rafId: number | null = null;

    const updatePositions = () => {
      rafId = null;

      if (resultAnchorRef.current) {
        const next = resolveAnchoredPosition(resultAnchorRef.current);
        setResult((prev) =>
          !prev || (Math.abs(prev.x - next.x) < 0.5 && Math.abs(prev.y - next.y) < 0.5)
            ? prev
            : { ...prev, x: next.x, y: next.y }
        );
      }

      if (iconAnchorRef.current) {
        const next = resolveAnchoredPosition(iconAnchorRef.current);
        setIcon((prev) =>
          !prev || (Math.abs(prev.x - next.x) < 0.5 && Math.abs(prev.y - next.y) < 0.5)
            ? prev
            : { ...prev, x: next.x, y: next.y }
        );
      }
    };

    const schedulePositionUpdate = () => {
      if (rafId !== null) {
        return;
      }
      rafId = window.requestAnimationFrame(updatePositions);
    };

    document.addEventListener('scroll', schedulePositionUpdate, { passive: true, capture: true });
    window.addEventListener('resize', schedulePositionUpdate, { passive: true });

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      document.removeEventListener('scroll', schedulePositionUpdate, { capture: true });
      window.removeEventListener('resize', schedulePositionUpdate);
    };
  }, [hasOverlay]);

  const applyAutoFitScale = useCallback(
    (overrideSideRatio?: number) => {
      const container = workspaceRef.current;
      if (!container || isManualZoomRef.current || isResizingRef.current) {
        return;
      }

      const width = container.clientWidth;
      const baseWidth = pageSizes[1]?.width || DEFAULT_PAGE_SIZE.width;
      const nextScale = computeFitScale(
        width,
        baseWidth,
        translateMode,
        overrideSideRatio ?? sidePaneRatioRef.current
      );
      setScale((prev) => (Math.abs(prev - nextScale) < 0.02 ? prev : nextScale));
    },
    [pageSizes, translateMode]
  );

  useEffect(() => {
    isManualZoomRef.current = false;
  }, [translateMode, sideBySideLayout]);

  useEffect(() => {
    if (!pdfDoc) {
      return;
    }

    applyAutoFitScale();
    const container = workspaceRef.current;
    if (!container || typeof ResizeObserver === 'undefined') {
      return;
    }

    const observer = new ResizeObserver(() => {
      applyAutoFitScale();
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [applyAutoFitScale, pdfDoc]);

  const handleSidePaneResizeStart = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (event.button !== 0 || !workspaceRef.current) {
        return;
      }
      event.preventDefault();

      const containerWidth = workspaceRef.current.clientWidth;
      if (containerWidth <= 0) {
        return;
      }

      const startX = event.clientX;
      const startRatio = sidePaneRatioRef.current;
      const isRtl = document.documentElement.dir === 'rtl';

      isResizingRef.current = true;
      setResizing(true);
      const prevCursor = document.body.style.cursor;
      const prevSelect = document.body.style.userSelect;
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';

      let latestRatio = startRatio;

      const onMove = (moveEvent: PointerEvent) => {
        const deltaX = moveEvent.clientX - startX;
        const signedDelta = isRtl ? deltaX : -deltaX;
        const minRatio = Math.max(0.24, 260 / containerWidth);
        const maxRatio = Math.min(0.74, (containerWidth - 320) / containerWidth);
        latestRatio = Math.min(
          Math.max(minRatio, maxRatio),
          Math.max(minRatio, startRatio + signedDelta / containerWidth)
        );
        setSidePaneRatio(latestRatio);
      };

      const onEnd = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onEnd);
        window.removeEventListener('pointercancel', onEnd);
        document.body.style.cursor = prevCursor;
        document.body.style.userSelect = prevSelect;
        isResizingRef.current = false;
        setResizing(false);
        writeStoredRatio(SIDE_PANE_RATIO_KEY, latestRatio);
        applyAutoFitScale(latestRatio);
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onEnd);
      window.addEventListener('pointercancel', onEnd);
    },
    [applyAutoFitScale]
  );

  const handlePageSizeChange = useCallback((pageNumber: number, size: PdfPageSize) => {
    setPageSizes((prev) => {
      const existing = prev[pageNumber];
      if (existing && existing.width === size.width && existing.height === size.height) {
        return prev;
      }
      return { ...prev, [pageNumber]: size };
    });
  }, []);

  const handleParagraphsExtracted = useCallback(
    (pageNumber: number, paragraphs: PdfParagraph[]) => {
      setParagraphsByPage((prev) => {
        if (
          prev[pageNumber]?.length === paragraphs.length &&
          prev[pageNumber]?.[0]?.text === paragraphs[0]?.text
        ) {
          return prev;
        }
        return { ...prev, [pageNumber]: paragraphs };
      });
    },
    []
  );

  const ensurePageParagraphs = useCallback(
    async (pageNumber: number): Promise<PdfParagraph[]> => {
      const existing = paragraphsByPage[pageNumber];
      if (existing) {
        return existing;
      }

      if (!pdfDoc) {
        return [];
      }

      const page = await pdfDoc.getPage(pageNumber);
      const viewport = page.getViewport({ scale: 1 });
      const textContent = await page.getTextContent();
      const extracted = extractPageParagraphs(
        textContent,
        viewport.width,
        viewport.height,
        pageNumber
      );
      handleParagraphsExtracted(pageNumber, extracted);
      return extracted;
    },
    [handleParagraphsExtracted, paragraphsByPage, pdfDoc]
  );

  const translatePage = useCallback(
    async (pageNumber: number, force = false) => {
      if (!pdfDoc) {
        return;
      }

      const docId = activeDocIdRef.current;
      const inflightKey = `${docId}:${pageNumber}:${targetLang}:${engine}`;
      if (translatingPagesRef.current.has(inflightKey)) {
        return;
      }

      if (
        !force &&
        translationsByPage[pageNumber] &&
        Object.keys(translationsByPage[pageNumber]).length > 0
      ) {
        return;
      }

      translatingPagesRef.current.add(inflightKey);
      setTranslatingPageSet((prev) => ({ ...prev, [pageNumber]: true }));

      try {
        const paragraphs = await ensurePageParagraphs(pageNumber);
        if (paragraphs.length === 0) {
          return;
        }

        const pageMap: Record<string, string> = {};
        for (let i = 0; i < paragraphs.length; i += BATCH_CHUNK_SIZE) {
          if (activeDocIdRef.current !== docId) {
            return;
          }

          const chunk = paragraphs.slice(i, i + BATCH_CHUNK_SIZE);
          const { translations } = await translatePdfBatch(
            chunk.map((item) => item.text),
            'auto',
            targetLang,
            engine
          );
          chunk.forEach((item, index) => {
            pageMap[item.id] = translations[index] || '';
          });

          if (activeDocIdRef.current !== docId) {
            return;
          }

          setTranslationsByPage((prev) => ({
            ...prev,
            [pageNumber]: { ...(prev[pageNumber] || {}), ...pageMap },
          }));
        }
      } catch (error) {
        console.error(`[PDF] Failed to translate page ${pageNumber}:`, error);
        if (activeDocIdRef.current === docId) {
          message.error(t('content.translationFailedRetry'));
        }
      } finally {
        translatingPagesRef.current.delete(inflightKey);
        if (activeDocIdRef.current === docId) {
          setTranslatingPageSet((prev) => ({ ...prev, [pageNumber]: false }));
        }
      }
    },
    [engine, ensurePageParagraphs, message, pdfDoc, t, targetLang, translationsByPage]
  );

  const handleVisibilityChange = useCallback(
    (pageNumber: number, ratio: number) => {
      if (ratio > 0) {
        visibilityMapRef.current.set(pageNumber, ratio);
      } else {
        visibilityMapRef.current.delete(pageNumber);
      }

      let bestPage = currentPage;
      let bestRatio = -1;
      for (const [page, visRatio] of visibilityMapRef.current.entries()) {
        if (visRatio > bestRatio) {
          bestRatio = visRatio;
          bestPage = page;
        }
      }

      if (bestRatio > 0 && bestPage !== currentPage) {
        setCurrentPage(bestPage);
        setPageInput(String(bestPage));
      }

      if (
        ratio >= 0.15 &&
        isSideBySide &&
        pdfTranslateSettings.autoTranslate &&
        pdfTranslateSettings.enabled
      ) {
        void translatePage(pageNumber);
      }
    },
    [
      currentPage,
      isSideBySide,
      pdfTranslateSettings.autoTranslate,
      pdfTranslateSettings.enabled,
      translatePage,
    ]
  );

  const handleTranslateAllPages = async () => {
    if (!pdfDoc || numPages === 0 || batchProgress) {
      return;
    }

    const docId = activeDocIdRef.current;
    for (let pageNumber = 1; pageNumber <= numPages; pageNumber++) {
      if (activeDocIdRef.current !== docId) {
        break;
      }
      setBatchProgress({ current: pageNumber, total: numPages });
      await translatePage(pageNumber, false);
    }
    setBatchProgress(null);
    if (activeDocIdRef.current === docId) {
      message.success(t('pdfTranslate.translationComplete'));
    }
  };

  const scrollToPage = useCallback(
    (pageNumber: number) => {
      const clamped = Math.max(1, Math.min(numPages || 1, pageNumber));
      setCurrentPage(clamped);
      setPageInput(String(clamped));
      const leftTarget = canvasPaneRef.current?.querySelector(`[data-pdf-page="${clamped}"]`);
      leftTarget?.scrollIntoView({ behavior: 'smooth', block: 'start' });

      if (isSideBySide && sideBySideLayout === 'page-compare' && sidePaneRef.current) {
        const rightTarget = sidePaneRef.current.querySelector(
          `[data-pdf-trans-page="${clamped}"]`
        );
        rightTarget?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    },
    [isSideBySide, numPages, sideBySideLayout]
  );

  const markScrollSyncSource = (source: 'left' | 'right') => {
    scrollSyncSourceRef.current = source;
    if (scrollSyncTimerRef.current !== null) {
      window.clearTimeout(scrollSyncTimerRef.current);
    }
    scrollSyncTimerRef.current = window.setTimeout(() => {
      scrollSyncSourceRef.current = null;
      scrollSyncTimerRef.current = null;
    }, 120);
  };

  const syncPageAlignedScroll = (
    src: HTMLElement,
    dst: HTMLElement,
    srcAttr: string,
    dstAttr: string
  ) => {
    const srcItems = Array.from(src.querySelectorAll<HTMLElement>(`[${srcAttr}]`));
    if (srcItems.length === 0) {
      return;
    }

    let active = srcItems[0];
    const threshold = src.scrollTop + 24;
    for (const item of srcItems) {
      if (item.offsetTop <= threshold) {
        active = item;
      } else {
        break;
      }
    }

    const pageKey = active.getAttribute(srcAttr);
    if (!pageKey) {
      return;
    }

    const dstItem = dst.querySelector<HTMLElement>(`[${dstAttr}="${pageKey}"]`);
    if (!dstItem) {
      return;
    }

    const progress = Math.min(
      1,
      Math.max(0, (src.scrollTop - active.offsetTop) / Math.max(1, active.offsetHeight))
    );
    const maxDst = Math.max(0, dst.scrollHeight - dst.clientHeight);
    dst.scrollTop = Math.min(
      maxDst,
      Math.max(0, dstItem.offsetTop + progress * dstItem.offsetHeight)
    );
  };

  const handleCanvasPaneScroll = () => {
    if (
      !pdfTranslateSettings.scrollSync ||
      !isSideBySide ||
      scrollSyncSourceRef.current === 'right' ||
      !canvasPaneRef.current ||
      !sidePaneRef.current
    ) {
      return;
    }

    markScrollSyncSource('left');

    if (sideBySideLayout === 'page-compare') {
      syncPageAlignedScroll(
        canvasPaneRef.current,
        sidePaneRef.current,
        'data-pdf-page',
        'data-pdf-trans-page'
      );
      return;
    }

    const src = canvasPaneRef.current;
    const dst = sidePaneRef.current;
    const maxDst = dst.scrollHeight - dst.clientHeight;
    if (maxDst <= 0) {
      return;
    }

    const pageEl = src.querySelector(`[data-pdf-page="${currentPage}"]`) as HTMLElement | null;
    let ratio = 0;
    if (pageEl) {
      const pageSpan = Math.max(1, pageEl.offsetHeight - src.clientHeight * 0.35);
      ratio = Math.min(1, Math.max(0, (src.scrollTop - pageEl.offsetTop) / pageSpan));
    } else {
      const maxSrc = src.scrollHeight - src.clientHeight;
      ratio = maxSrc > 0 ? src.scrollTop / maxSrc : 0;
    }

    dst.scrollTop = ratio * maxDst;
  };

  const handleSidePaneScroll = () => {
    if (
      !pdfTranslateSettings.scrollSync ||
      !isSideBySide ||
      scrollSyncSourceRef.current === 'left' ||
      !canvasPaneRef.current ||
      !sidePaneRef.current
    ) {
      return;
    }

    markScrollSyncSource('right');

    if (sideBySideLayout === 'page-compare') {
      syncPageAlignedScroll(
        sidePaneRef.current,
        canvasPaneRef.current,
        'data-pdf-trans-page',
        'data-pdf-page'
      );
      return;
    }

    const src = sidePaneRef.current;
    const dst = canvasPaneRef.current;
    const maxSrc = src.scrollHeight - src.clientHeight;
    if (maxSrc <= 0) {
      return;
    }

    const pageEl = dst.querySelector(`[data-pdf-page="${currentPage}"]`) as HTMLElement | null;
    if (!pageEl) {
      return;
    }

    const ratio = src.scrollTop / maxSrc;
    const pageSpan = Math.max(1, pageEl.offsetHeight - dst.clientHeight * 0.35);
    dst.scrollTop = pageEl.offsetTop + ratio * pageSpan;
  };

  const handleExportTranslations = () => {
    const sections: string[] = [];
    for (let pageNumber = 1; pageNumber <= numPages; pageNumber++) {
      const paragraphs = paragraphsByPage[pageNumber] || [];
      const pageTrans = translationsByPage[pageNumber];
      if (!pageTrans) {
        continue;
      }

      const lines = paragraphs
        .map((item) => {
          const translated = pageTrans[item.id];
          if (!translated) {
            return '';
          }
          return pdfTranslateSettings.showOriginal
            ? `${item.text}\n\n> ${translated}`
            : translated;
        })
        .filter(Boolean);

      if (lines.length > 0) {
        sections.push(`## Page ${pageNumber}\n\n${lines.join('\n\n')}`);
      }
    }

    if (sections.length === 0) {
      message.warning(t('pdfTranslate.nothingToExport'));
      return;
    }

    const blob = new Blob([`# ${docTitle}\n\n${sections.join('\n\n---\n\n')}\n`], {
      type: 'text/markdown;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${docTitle.replace(/\.pdf$/i, '')}-translated.md`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
    message.success(t('pdfTranslate.exportSuccess'));
  };

  const handleThemeSwitch = () => {
    const idx = themeOrder.indexOf(themeMode);
    setThemeMode(themeOrder[(idx + 1) % themeOrder.length]);
  };

  const themeTextMap = {
    auto: t('common.auto'),
    light: t('common.light'),
    dark: t('common.dark'),
  };

  const pageNumbers = useMemo(
    () => Array.from({ length: numPages }, (_, index) => index + 1),
    [numPages]
  );

  const currentPageParagraphs = paragraphsByPage[currentPage] || [];
  const currentPageTranslations = translationsByPage[currentPage];
  const isCurrentPageTranslating = Boolean(translatingPageSet[currentPage]);
  const hasCurrentPageTranslations =
    Boolean(currentPageTranslations) && Object.keys(currentPageTranslations || {}).length > 0;

  return (
    <div className="tf-pdf-app">
      {isDragging && <div className="tf-pdf-drag-veil">{t('pdfTranslate.dropPdfHere')}</div>}

      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,application/pdf"
        style={{ display: 'none' }}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) {
            void loadLocalFile(file);
          }
          event.target.value = '';
        }}
      />

      <header className="tf-pdf-toolbar">
        <div className="tf-pdf-toolbar-group">
          <Button
            icon={<Icon name="upload" size={16} />}
            onClick={() => fileInputRef.current?.click()}
          >
            {t('pdfTranslate.openLocalPdf')}
          </Button>
          <span className="tf-pdf-title" title={docTitle || t('pdfTranslate.readerTitle')}>
            {docTitle || t('pdfTranslate.readerTitle')}
          </span>
        </div>

        {pdfDoc && (
          <div className="tf-pdf-toolbar-group">
            <Tooltip title={t('pdfTranslate.prevPage')}>
              <Button
                size="small"
                disabled={currentPage <= 1}
                onClick={() => scrollToPage(currentPage - 1)}
              >
                ‹
              </Button>
            </Tooltip>
            <Input
              size="small"
              value={pageInput}
              onChange={(event) => setPageInput(event.target.value)}
              onPressEnter={() => {
                const parsed = parseInt(pageInput, 10);
                if (!Number.isNaN(parsed)) {
                  scrollToPage(parsed);
                }
              }}
              style={{ width: 48, textAlign: 'center' }}
            />
            <Text type="secondary" style={{ fontSize: 12 }}>
              / {numPages}
            </Text>
            <Tooltip title={t('pdfTranslate.nextPage')}>
              <Button
                size="small"
                disabled={currentPage >= numPages}
                onClick={() => scrollToPage(currentPage + 1)}
              >
                ›
              </Button>
            </Tooltip>

            <Tooltip title={t('pdfTranslate.zoomOut')}>
              <Button
                size="small"
                disabled={scale <= 0.6}
                onClick={() => {
                  isManualZoomRef.current = true;
                  setScale((value) => Math.max(0.6, Number((value - 0.15).toFixed(2))));
                }}
              >
                -
              </Button>
            </Tooltip>
            <Tooltip title={t('pdfTranslate.fitWidth')}>
              <Button
                size="small"
                onClick={() => {
                  isManualZoomRef.current = false;
                  applyAutoFitScale();
                }}
              >
                {Math.round(scale * 100)}%
              </Button>
            </Tooltip>
            <Tooltip title={t('pdfTranslate.zoomIn')}>
              <Button
                size="small"
                disabled={scale >= 2.6}
                onClick={() => {
                  isManualZoomRef.current = true;
                  setScale((value) => Math.min(2.6, Number((value + 0.15).toFixed(2))));
                }}
              >
                +
              </Button>
            </Tooltip>
          </div>
        )}

        <div className="tf-pdf-toolbar-group">
          <Segmented
            size="small"
            value={translateMode}
            onChange={(value) =>
              void updatePdfTranslateSettings({ translateMode: value as PdfTranslateMode })
            }
            options={[
              { label: t('pdfTranslate.selectionOnly'), value: 'selection' },
              { label: t('pdfTranslate.sideBySide'), value: 'side-by-side' },
            ]}
          />

          {isSideBySide && (
            <>
              <Segmented
                size="small"
                value={sideBySideLayout}
                onChange={(value) =>
                  void updatePdfTranslateSettings({
                    sideBySideLayout: value as PdfSideBySideLayout,
                  })
                }
                options={[
                  { label: t('pdfTranslate.paragraphView'), value: 'paragraphs' },
                  { label: t('pdfTranslate.fullPageCompare'), value: 'page-compare' },
                ]}
              />
              <Tooltip title={t('pdfTranslate.showOriginal')}>
                <Space size={4} style={{ display: 'inline-flex', alignItems: 'center' }}>
                  <Switch
                    size="small"
                    checked={pdfTranslateSettings.showOriginal}
                    onChange={(checked) =>
                      void updatePdfTranslateSettings({ showOriginal: checked })
                    }
                  />
                  <Text style={{ fontSize: 12, whiteSpace: 'nowrap' }}>
                    {t('pdfTranslate.showOriginal')}
                  </Text>
                </Space>
              </Tooltip>
              <Tooltip title={t('pdfTranslate.scrollSync')}>
                <Space size={4} style={{ display: 'inline-flex', alignItems: 'center' }}>
                  <Switch
                    size="small"
                    checked={pdfTranslateSettings.scrollSync}
                    onChange={(checked) =>
                      void updatePdfTranslateSettings({ scrollSync: checked })
                    }
                  />
                  <Text style={{ fontSize: 12, whiteSpace: 'nowrap' }}>
                    {t('pdfTranslate.scrollSync')}
                  </Text>
                </Space>
              </Tooltip>
            </>
          )}

          <Select
            size="small"
            value={engine}
            onChange={(value) => void setDefaultEngine(value)}
            style={{ width: 138 }}
            aria-label={t('common.translationEngine')}
          >
            {engineOptions.map((entry) => (
              <Select.Option
                key={entry.value}
                value={entry.value}
                disabled={'disabled' in entry ? entry.disabled : undefined}
              >
                {'provider' in entry ? (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <ProviderBrandIcon provider={entry.provider} size={14} />
                    <span>{entry.label}</span>
                  </span>
                ) : (
                  <EngineOptionLabel value={entry.value} label={entry.label} icon={entry.icon} />
                )}
              </Select.Option>
            ))}
          </Select>

          <Select
            size="small"
            value={isSideBySide ? targetLang : languageSettings.textTarget}
            options={langOptions}
            onChange={(value) =>
              void updateLanguages(isSideBySide ? { pageTarget: value } : { textTarget: value })
            }
            style={{ width: 158 }}
            showSearch
            filterOption={filterLanguageSelectOption}
            aria-label={t('common.targetLanguages')}
          />

          {pdfDoc && isSideBySide && (
            <>
              <Button
                type="primary"
                size="small"
                icon={<Icon name="translate" size={14} />}
                loading={isCurrentPageTranslating}
                onClick={async () => {
                  await translatePage(currentPage, hasCurrentPageTranslations);
                  message.success(t('pdfTranslate.translationComplete'));
                }}
              >
                {hasCurrentPageTranslations
                  ? t('pdfTranslate.retranslate')
                  : t('pdfTranslate.translatePage')}
              </Button>

              <Button
                size="small"
                loading={Boolean(batchProgress)}
                onClick={() => void handleTranslateAllPages()}
              >
                {batchProgress
                  ? t('pdfTranslate.translatingProgress', {
                      current: batchProgress.current,
                      total: batchProgress.total,
                    })
                  : t('pdfTranslate.translateAll')}
              </Button>

              <Tooltip title={t('pdfTranslate.exportTranslatedText')}>
                <Button
                  size="small"
                  icon={<Icon name="export" size={14} />}
                  onClick={handleExportTranslations}
                />
              </Tooltip>
            </>
          )}

          <Tooltip title={`${t('nav.currentTheme')}: ${themeTextMap[themeMode]}`}>
            <Button
              type="text"
              size="small"
              shape="circle"
              icon={themeIconMap[themeMode]}
              onClick={handleThemeSwitch}
            />
          </Tooltip>

          <Tooltip title={t('popup.openSettingsPage')}>
            <Button
              type="text"
              size="small"
              shape="circle"
              icon={<Icon name="settings" size={16} />}
              onClick={() => chrome.runtime.openOptionsPage()}
            />
          </Tooltip>
        </div>
      </header>

      <main ref={workspaceRef} className="tf-pdf-workspace">
        {!pdfDoc && !loadingDoc ? (
          <div className="tf-pdf-drop-landing">
            <div className={`tf-pdf-drop-card${isDragging ? ' dragging' : ''}`}>
              <div style={{ marginBottom: 14 }}>
                <Icon name="book" size={44} style={{ color: '#2563eb' }} />
              </div>
              <Typography.Title level={4} style={{ marginTop: 0, marginBottom: 8 }}>
                {t('pdfTranslate.readerTitle')}
              </Typography.Title>
              <Text type="secondary" style={{ display: 'block', marginBottom: 20 }}>
                {loadError === 'file-blocked'
                  ? t('pdfTranslate.fileAccessHint')
                  : t('pdfTranslate.dropPdfSubtitle')}
              </Text>

              <Button
                type="primary"
                size="large"
                icon={<Icon name="upload" size={18} />}
                onClick={() => fileInputRef.current?.click()}
                style={{ marginBottom: 12 }}
              >
                {loadError === 'file-blocked'
                  ? t('pdfTranslate.selectFileFallback')
                  : t('pdfTranslate.dropPdfHere')}
              </Button>

              <div
                style={{
                  marginTop: 22,
                  paddingTop: 18,
                  borderTop: '1px solid var(--tf-pdf-border)',
                  display: 'flex',
                  gap: 8,
                }}
              >
                <Input
                  value={urlInput}
                  placeholder={t('pdfTranslate.orOpenUrl')}
                  onChange={(event) => setUrlInput(event.target.value)}
                  onPressEnter={() => void loadPdfFromUrl(urlInput)}
                />
                <Button onClick={() => void loadPdfFromUrl(urlInput)}>
                  {t('pdfTranslate.loadUrl')}
                </Button>
              </div>
            </div>
          </div>
        ) : loadingDoc && !pdfDoc ? (
          <div className="tf-pdf-drop-landing">
            <Spin size="large" />
          </div>
        ) : (
          <>
            <div
              ref={canvasPaneRef}
              className="tf-pdf-canvas-pane"
              onScroll={handleCanvasPaneScroll}
            >
              {pdfDoc &&
                pageNumbers.map((pageNumber) => (
                  <PdfPageView
                    key={pageNumber}
                    pdfDoc={pdfDoc}
                    pageNumber={pageNumber}
                    scale={scale}
                    scrollRootRef={canvasPaneRef}
                    onParagraphsExtracted={handleParagraphsExtracted}
                    onVisibilityChange={handleVisibilityChange}
                    onPageSizeChange={handlePageSizeChange}
                  />
                ))}
            </div>

            {isSideBySide && (
              <>
                <div
                  className={`tf-pdf-resizer${resizing ? ' dragging' : ''}`}
                  onPointerDown={handleSidePaneResizeStart}
                  onDoubleClick={() => {
                    setSidePaneRatio(DEFAULT_SIDE_PANE_RATIO);
                    writeStoredRatio(SIDE_PANE_RATIO_KEY, DEFAULT_SIDE_PANE_RATIO);
                    applyAutoFitScale(DEFAULT_SIDE_PANE_RATIO);
                  }}
                />
                <aside
                  ref={sidePaneRef}
                  className="tf-pdf-side-pane"
                  style={{ width: `${(sidePaneRatio * 100).toFixed(2)}%` }}
                  onScroll={handleSidePaneScroll}
                >
                  {sideBySideLayout === 'page-compare' ? (
                    pageNumbers.map((pageNumber) => {
                      const pageParagraphs = paragraphsByPage[pageNumber] || [];
                      const pageTrans = translationsByPage[pageNumber];
                      const isPageBusy = Boolean(translatingPageSet[pageNumber]);
                      const hasPageTrans =
                        Boolean(pageTrans) && Object.keys(pageTrans || {}).length > 0;

                      return (
                        <section
                          key={pageNumber}
                          data-pdf-trans-page={pageNumber}
                          className="tf-pdf-compare-sheet"
                        >
                          <div className="tf-pdf-compare-sheet-header">
                            <Text strong>
                              {t('pdfTranslate.pageNumberLabel', { page: pageNumber })}
                            </Text>
                            <Button
                              type="link"
                              size="small"
                              loading={isPageBusy}
                              onClick={() => void translatePage(pageNumber, hasPageTrans)}
                              style={{ paddingInline: 4 }}
                            >
                              {hasPageTrans
                                ? t('pdfTranslate.retranslate')
                                : t('pdfTranslate.translatePage')}
                            </Button>
                          </div>

                          <div className="tf-pdf-compare-sheet-body">
                            {isPageBusy && pageParagraphs.length === 0 ? (
                              <div style={{ padding: 24, textAlign: 'center' }}>
                                <Spin />
                              </div>
                            ) : pageParagraphs.length === 0 ? (
                              <Text type="secondary">{t('pdfTranslate.noTextExtracted')}</Text>
                            ) : !hasPageTrans && !isPageBusy ? (
                              <Text type="secondary">{t('pdfTranslate.clickTranslateHint')}</Text>
                            ) : (
                              pageParagraphs.map((paragraph) => {
                                const translated = pageTrans?.[paragraph.id];
                                const isHeading = paragraph.fontSize >= 12.5;
                                const isCenteredHeading =
                                  isHeading &&
                                  paragraph.text.length <= 80 &&
                                  paragraph.column === 'full' &&
                                  Math.abs(paragraph.box.x + paragraph.box.width / 2 - 0.5) < 0.08;

                                return (
                                  <div key={paragraph.id} className="tf-pdf-compare-block">
                                    {pdfTranslateSettings.showOriginal && (
                                      <div
                                        style={{
                                          fontSize: Math.max(11, pdfTranslateSettings.fontSize - 2),
                                          color: 'var(--tf-pdf-secondary)',
                                          lineHeight: 1.45,
                                          marginBottom: translated ? 4 : 0,
                                          textAlign: isCenteredHeading ? 'center' : undefined,
                                        }}
                                      >
                                        {paragraph.text}
                                      </div>
                                    )}
                                    <div
                                      style={{
                                        fontSize: isHeading
                                          ? Math.min(20, pdfTranslateSettings.fontSize + 2)
                                          : pdfTranslateSettings.fontSize,
                                        fontWeight: isHeading ? 600 : 400,
                                        color: 'var(--tf-pdf-text)',
                                        lineHeight: 1.65,
                                        textAlign: isCenteredHeading ? 'center' : undefined,
                                      }}
                                    >
                                      {translated || t('content.translating')}
                                    </div>
                                  </div>
                                );
                              })
                            )}
                          </div>
                        </section>
                      );
                    })
                  ) : (
                    <>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                          paddingBottom: 10,
                          borderBottom: '1px solid var(--tf-pdf-border)',
                        }}
                      >
                        <Text strong>
                          {t('pdfTranslate.pageSummary', { current: currentPage, total: numPages })}
                        </Text>
                        <Button
                          type="link"
                          size="small"
                          loading={isCurrentPageTranslating}
                          onClick={() => void translatePage(currentPage, hasCurrentPageTranslations)}
                        >
                          {hasCurrentPageTranslations
                            ? t('pdfTranslate.retranslate')
                            : t('pdfTranslate.translatePage')}
                        </Button>
                      </div>

                      {isCurrentPageTranslating && currentPageParagraphs.length === 0 ? (
                        <div style={{ padding: 24, textAlign: 'center' }}>
                          <Spin />
                        </div>
                      ) : currentPageParagraphs.length === 0 ? (
                        <Text type="secondary">{t('pdfTranslate.noTextExtracted')}</Text>
                      ) : !hasCurrentPageTranslations && !isCurrentPageTranslating ? (
                        <Text type="secondary">{t('pdfTranslate.clickTranslateHint')}</Text>
                      ) : (
                        currentPageParagraphs.map((paragraph) => {
                          const translated = currentPageTranslations?.[paragraph.id];
                          return (
                            <div key={paragraph.id} className="tf-pdf-side-card">
                              {pdfTranslateSettings.showOriginal && (
                                <div
                                  style={{
                                    fontSize: Math.max(12, pdfTranslateSettings.fontSize - 1),
                                    color: 'var(--tf-pdf-secondary)',
                                    lineHeight: 1.5,
                                    marginBottom: translated ? 8 : 0,
                                  }}
                                >
                                  {paragraph.text}
                                </div>
                              )}
                              <div
                                style={{
                                  fontSize: pdfTranslateSettings.fontSize,
                                  color: 'var(--tf-pdf-text)',
                                  lineHeight: 1.65,
                                }}
                              >
                                {translated || t('content.translating')}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </>
                  )}
                </aside>
              </>
            )}
          </>
        )}
      </main>

      {icon && (
        <TranslatorIcon
          x={icon.x}
          y={icon.y}
          text={icon.text}
          onClick={triggerTranslation}
        />
      )}

      {result && (
        <TranslatorResult
          x={result.x}
          y={result.y}
          text={result.originalText}
          originalText={result.originalText}
          showMessage={showMessage}
          autoRead={speechSettings.autoPlay}
          engine={engine}
          onClose={handleCloseResult}
          targetLang={languageSettings.textTarget}
          shouldTranslate={shouldTranslate}
          onTranslationComplete={handleTranslationComplete}
          callTranslateAPI={translatePdfText}
          callTTSAPI={speakPdfText}
          stopTTSAPI={stopPdfSpeech}
          setShouldTranslate={setShouldTranslate}
        />
      )}
    </div>
  );
};

const PdfViewerRoot: React.FC = () => {
  const [i18nReady, setI18nReady] = useState(false);
  const [antdLocale, setAntdLocale] = useState<Locale | undefined>(undefined);

  useEffect(() => {
    let active = true;

    const syncAntdLocale = (lng: string) => {
      void loadAntdLocale(lng).then((resolved) => {
        if (active) {
          setAntdLocale(resolved);
        }
      });
    };

    initI18n()
      .then((initialLocale) => {
        syncAntdLocale(initialLocale);
      })
      .catch((error) => {
        console.error('Failed to initialize PDF viewer i18n:', error);
      })
      .finally(() => {
        if (active) {
          setI18nReady(true);
        }
      });

    i18n.on('languageChanged', syncAntdLocale);
    return () => {
      active = false;
      i18n.off('languageChanged', syncAntdLocale);
    };
  }, []);

  if (!i18nReady) {
    return null;
  }

  return (
    <ThemeProvider antdLocale={antdLocale}>
      <I18nextProvider i18n={i18n}>
        <App>
          <PdfViewerInner />
        </App>
      </I18nextProvider>
    </ThemeProvider>
  );
};

export default PdfViewerRoot;
