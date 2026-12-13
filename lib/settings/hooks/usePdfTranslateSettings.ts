import { useCallback, useMemo } from 'react';

import type {
  GlobalSettings,
  PartialDeep,
  PdfSideBySideLayout,
  PdfTranslateMode,
} from '../../constants/types';
import { DEFAULT_SETTINGS } from '../constants';
import { useSettingsModule } from './useSettingsModule';

export function normalizePdfTranslateMode(mode?: string): PdfTranslateMode {
  return mode === 'selection' ? 'selection' : 'side-by-side';
}

export function normalizePdfSideBySideLayout(layout?: string): PdfSideBySideLayout {
  return layout === 'page-compare' ? 'page-compare' : 'paragraphs';
}

export function usePdfTranslateSettings() {
  const { moduleSettings, updateSettings: updatePdfTranslateSettings } =
    useSettingsModule('pdfTranslate');

  const pdfTranslateSettings = useMemo(
    () => ({
      ...DEFAULT_SETTINGS.pdfTranslate,
      ...moduleSettings,
      translateMode: normalizePdfTranslateMode(moduleSettings?.translateMode),
      sideBySideLayout: normalizePdfSideBySideLayout(moduleSettings?.sideBySideLayout),
    }),
    [moduleSettings]
  );

  const toggleEnabled = useCallback(
    () =>
      updatePdfTranslateSettings({
        enabled: !pdfTranslateSettings.enabled,
      } as PartialDeep<GlobalSettings['pdfTranslate']>),
    [pdfTranslateSettings.enabled, updatePdfTranslateSettings]
  );

  return {
    pdfTranslateSettings,
    updatePdfTranslateSettings,
    toggleEnabled,
  };
}
