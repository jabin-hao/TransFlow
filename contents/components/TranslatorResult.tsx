import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Button, Card, Divider, Spin } from 'antd';
import { useTranslation } from 'react-i18next';

import Icon from '~lib/components/Icon';
import {
  getBrowserLang,
  getLangAbbr,
  getLocalizedLangLabel,
  mapUiLangToI18nKey,
} from '~lib/constants/languages';
import { isExtensionContextInvalidatedError } from '~lib/utils/extensionContext';
import {
  useFavoritesData,
  useFavoritesSettings,
  useEngineSettings,
  useLanguageSettings,
  useSpeechSettings,
} from '~lib/settings/settings';
import { useTranslatorSpeech } from '../hooks/useTranslatorSpeech';

type ResizeDirection = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

const RESIZE_DIRECTIONS: ResizeDirection[] = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];

const RESIZE_CURSOR_MAP: Record<ResizeDirection, string> = {
  n: 'n-resize',
  s: 's-resize',
  e: 'e-resize',
  w: 'w-resize',
  ne: 'ne-resize',
  nw: 'nw-resize',
  se: 'se-resize',
  sw: 'sw-resize',
};

const getEngineDisplayName = (
  engine: string,
  customEngineNames?: Record<string, string>
) => {
  const engineNames: Record<string, string> = {
    bing: 'Bing',
    google: 'Google',
    deepl: 'DeepL',
    edge: 'Edge',
    yandex: 'Yandex',
  };

  return customEngineNames?.[engine] || engineNames[engine] || engine;
};

const getLocalizedLangBadge = (code: string, uiLanguage: string | undefined) => {
  const localizedLabel = getLocalizedLangLabel(code, uiLanguage);
  const normalizedUiLanguage = mapUiLangToI18nKey(uiLanguage);

  if (normalizedUiLanguage === 'zh-CN' || normalizedUiLanguage === 'zh-TW') {
    if (code === 'zh-CN' || code === 'zh-TW') return '中';
    if (code === 'en') return '英';
    if (code === 'ja') return '日';
    if (code === 'ko') return '韩';
    if (code === 'fr') return '法';
    if (code === 'de') return '德';
    if (code === 'es') return '西';
    if (code === 'ru') return '俄';
    if (code === 'pt') return '葡';
  }

  if (localizedLabel.length <= 4) {
    return localizedLabel;
  }

  return getLangAbbr(code);
};

interface TranslatorResultProps {
  x: number;
  y: number;
  text: string;
  originalText?: string;
  showMessage: (type: 'success' | 'error' | 'warning' | 'info', content: string) => void;
  autoRead?: boolean;
  engine: string;
  onClose: () => void;
  targetLang?: string;
  shouldTranslate?: boolean;
  onTranslationComplete?: () => void;
  callTranslateAPI: (
    text: string,
    from: string,
    to: string,
    engine: string
  ) => Promise<{ result: string; engine: string }>;
  callTTSAPI: (
    text: string,
    lang: string,
    speechOptions?: {
      voice?: string;
      speed: number;
      pitch: number;
      volume: number;
    }
  ) => Promise<{ success: boolean; audioData?: ArrayBuffer; error?: string }>;
  stopTTSAPI: () => Promise<void>;
  setShouldTranslate?: (should: boolean) => void;
  onPositionChange?: (pos: { x: number; y: number }) => void;
}

const TranslatorResult: React.FC<TranslatorResultProps> = ({
  x,
  y,
  text,
  originalText,
  showMessage,
  autoRead,
  engine,
  onClose,
  targetLang: propTargetLang,
  shouldTranslate,
  onTranslationComplete,
  callTranslateAPI,
  callTTSAPI,
  stopTTSAPI,
  setShouldTranslate,
  onPositionChange,
}) => {
  const { t, i18n } = useTranslation();
  const { languageSettings } = useLanguageSettings();
  const { engineSettings } = useEngineSettings();
  const { speechSettings } = useSpeechSettings();
  const { favoritesSettings } = useFavoritesSettings();
  const { favorites, addFavorite, deleteFavorite } = useFavoritesData();

  const [targetLang, setTargetLang] = useState<string>();
  const [translatedText, setTranslatedText] = useState('');
  const [loading, setLoading] = useState(false);
  const [usedEngine, setUsedEngine] = useState(engine);
  const [isFavorited, setIsFavorited] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [customSize, setCustomSize] = useState<{ width: number; height: number } | null>(null);

  const textRef = useRef(originalText || text);
  const lastTargetLangRef = useRef<string | undefined>(propTargetLang);
  const hasTranslatedRef = useRef(false);
  const isLanguageSwitchingRef = useRef(false);
  const translationTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastAutoReadKeyRef = useRef<string>('');
  const dragCleanupRef = useRef<(() => void) | null>(null);
  const resizeCleanupRef = useRef<(() => void) | null>(null);

  const isRenderable = useMemo(
    () =>
      typeof x === 'number' &&
      typeof y === 'number' &&
      !Number.isNaN(x) &&
      !Number.isNaN(y) &&
      typeof text === 'string' &&
      text.length > 0,
    [text, x, y]
  );

  const favoriteLangs = languageSettings.favorites;
  const sourceText = originalText || text;
  const translateFailedText = t('content.translationFailedRetry');
  const customEngineNames = useMemo(
    () =>
      Object.fromEntries(
        engineSettings.customEngines.map((customEngine) => [
          customEngine.id,
          customEngine.name,
        ])
      ),
    [engineSettings.customEngines]
  );

  const { isSpeaking, setIsSpeaking, speak, stopSpeaking } = useTranslatorSpeech({
    speechConfig: {
      voice: speechSettings.voice,
      speed: speechSettings.speed,
      pitch: speechSettings.pitch,
      volume: speechSettings.volume,
    },
    translateFailedText,
    callTTSAPI,
    stopTTSAPI,
  });

  useEffect(() => {
    if (!isRenderable || isLanguageSwitchingRef.current) {
      return;
    }

    if (propTargetLang) {
      setTargetLang(propTargetLang);
      return;
    }

    if (favoriteLangs.length > 0) {
      setTargetLang(favoriteLangs[0]);
      return;
    }

    setTargetLang((current) => current || getBrowserLang());
  }, [favoriteLangs, isRenderable, propTargetLang]);

  const translate = useCallback(
    async (nextText: string, nextTargetLang: string) => {
      setLoading(true);
      hasTranslatedRef.current = true;
      isLanguageSwitchingRef.current = false;

      try {
        const result = await callTranslateAPI(nextText, 'auto', nextTargetLang, engine);
        setTranslatedText(result.result ?? '');
        setUsedEngine(result.engine || engine);
      } catch (error) {
        console.error('Translation failed:', error);
        setTranslatedText(
          isExtensionContextInvalidatedError(error)
            ? t('content.extensionReloaded')
            : translateFailedText
        );
        setUsedEngine('');
      } finally {
        setLoading(false);
        onTranslationComplete?.();
      }
    },
    [callTranslateAPI, engine, onTranslationComplete, translateFailedText]
  );

  useEffect(() => {
    if (!isRenderable || !targetLang || shouldTranslate === false) {
      return;
    }

    if (sourceText !== textRef.current || targetLang !== lastTargetLangRef.current) {
      hasTranslatedRef.current = false;
      setTranslatedText('');
      lastAutoReadKeyRef.current = '';
      textRef.current = sourceText;
      lastTargetLangRef.current = targetLang;
    }

    if (hasTranslatedRef.current && !isLanguageSwitchingRef.current) {
      return;
    }

    if (translationTimeoutRef.current) {
      clearTimeout(translationTimeoutRef.current);
    }

    translationTimeoutRef.current = setTimeout(() => {
      translate(sourceText, targetLang);
    }, 100);

    return () => {
      if (translationTimeoutRef.current) {
        clearTimeout(translationTimeoutRef.current);
      }
    };
  }, [isRenderable, shouldTranslate, sourceText, targetLang, translate]);

  useEffect(() => {
    if (!isRenderable || !autoRead || !translatedText || translatedText === translateFailedText || loading) {
      return;
    }

    if (targetLang !== lastTargetLangRef.current || isLanguageSwitchingRef.current) {
      return;
    }

    const autoReadKey = `${targetLang}::${translatedText}`;
    if (lastAutoReadKeyRef.current === autoReadKey) {
      return;
    }

    lastAutoReadKeyRef.current = autoReadKey;

    speak(translatedText, targetLang).catch((error) => {
      console.error('Auto read failed:', error);
      lastAutoReadKeyRef.current = '';
      setIsSpeaking(false);
    });
  }, [
    autoRead,
    isRenderable,
    loading,
    setIsSpeaking,
    speak,
    targetLang,
    translateFailedText,
    translatedText,
  ]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  useEffect(() => {
    if (!isRenderable || !translatedText || translatedText === translateFailedText) {
      return;
    }

    setIsFavorited(
      favorites.some(
        (favorite) =>
          favorite.originalText === sourceText && favorite.translatedText === translatedText
      )
    );
  }, [favorites, isRenderable, sourceText, translateFailedText, translatedText]);

  useEffect(() => {
    return () => {
      dragCleanupRef.current?.();
      resizeCleanupRef.current?.();
      stopSpeaking().catch(() => {});
      if (translationTimeoutRef.current) {
        clearTimeout(translationTimeoutRef.current);
      }
    };
  }, [stopSpeaking]);

  const handleDragStart = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      if (event.button !== 0 || !onPositionChange) {
        return;
      }

      const target = event.target as HTMLElement | null;
      if (
        target?.closest(
          '.translator-result-resize-handle, .translator-result-text, button, a, input, textarea, select, [role="button"]'
        )
      ) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();

      dragCleanupRef.current?.();

      const rect = event.currentTarget.getBoundingClientRect();
      const cardWidth = rect.width || 360;
      const cardHeight = rect.height || 160;
      const startClientX = event.clientX;
      const startClientY = event.clientY;
      const startX = x;
      const startY = y;

      const prevUserSelect = document.body.style.userSelect;
      const prevCursor = document.body.style.cursor;
      document.body.style.userSelect = 'none';
      document.body.style.cursor = 'grabbing';
      setIsDragging(true);

      const handlePointerMove = (moveEvent: PointerEvent) => {
        const rawX = startX + (moveEvent.clientX - startClientX);
        const rawY = startY + (moveEvent.clientY - startClientY);
        const maxX = Math.max(8, window.innerWidth - cardWidth - 8);
        const maxY = Math.max(8, window.innerHeight - cardHeight - 8);
        const nextX = Math.min(maxX, Math.max(8, rawX));
        const nextY = Math.min(maxY, Math.max(8, rawY));
        onPositionChange({ x: Math.round(nextX), y: Math.round(nextY) });
      };

      const absorbMouseUp = (mouseUpEvent: MouseEvent) => {
        mouseUpEvent.stopPropagation();
      };

      let cleaned = false;
      const finishDrag = (immediate = false) => {
        if (cleaned) {
          return;
        }
        cleaned = true;
        window.removeEventListener('pointermove', handlePointerMove);
        window.removeEventListener('pointerup', handlePointerEnd);
        window.removeEventListener('pointercancel', handlePointerEnd);
        if (immediate) {
          window.removeEventListener('mouseup', absorbMouseUp, true);
        } else {
          window.setTimeout(() => {
            window.removeEventListener('mouseup', absorbMouseUp, true);
          }, 0);
        }
        document.body.style.userSelect = prevUserSelect;
        document.body.style.cursor = prevCursor;
        setIsDragging(false);
        dragCleanupRef.current = null;
      };

      const handlePointerEnd = () => {
        finishDrag(false);
      };

      window.addEventListener('pointermove', handlePointerMove);
      window.addEventListener('pointerup', handlePointerEnd);
      window.addEventListener('pointercancel', handlePointerEnd);
      window.addEventListener('mouseup', absorbMouseUp, true);

      dragCleanupRef.current = () => {
        finishDrag(true);
      };
    },
    [onPositionChange, x, y]
  );

  const handleResizeStart = useCallback(
    (direction: ResizeDirection, event: React.PointerEvent<HTMLDivElement>) => {
      if (event.button !== 0) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();

      resizeCleanupRef.current?.();

      const cardEl = event.currentTarget.closest<HTMLElement>('[data-translator-result]');
      const rect = cardEl?.getBoundingClientRect();
      const startW = rect?.width || customSize?.width || 360;
      const startH = rect?.height || customSize?.height || 180;
      const startX = x;
      const startY = y;
      const startClientX = event.clientX;
      const startClientY = event.clientY;

      const minW = 260;
      const minH = 130;

      const prevUserSelect = document.body.style.userSelect;
      const prevCursor = document.body.style.cursor;
      document.body.style.userSelect = 'none';
      document.body.style.cursor = RESIZE_CURSOR_MAP[direction];
      setIsResizing(true);

      const handlePointerMove = (moveEvent: PointerEvent) => {
        const dx = moveEvent.clientX - startClientX;
        const dy = moveEvent.clientY - startClientY;

        let nextW = startW;
        let nextH = startH;
        let nextX = startX;
        let nextY = startY;

        if (direction.includes('e')) {
          const maxW = Math.max(minW, window.innerWidth - startX - 8);
          nextW = Math.min(maxW, Math.max(minW, startW + dx));
        } else if (direction.includes('w')) {
          const maxW = Math.max(minW, startX + startW - 8);
          nextW = Math.min(maxW, Math.max(minW, startW - dx));
          nextX = startX + (startW - nextW);
        }

        if (direction.includes('s')) {
          const maxH = Math.max(minH, window.innerHeight - startY - 8);
          nextH = Math.min(maxH, Math.max(minH, startH + dy));
        } else if (direction.includes('n')) {
          const maxH = Math.max(minH, startY + startH - 8);
          nextH = Math.min(maxH, Math.max(minH, startH - dy));
          nextY = startY + (startH - nextH);
        }

        setCustomSize({ width: Math.round(nextW), height: Math.round(nextH) });
        if (nextX !== startX || nextY !== startY) {
          onPositionChange?.({ x: Math.round(nextX), y: Math.round(nextY) });
        }
      };

      const absorbMouseUp = (mouseUpEvent: MouseEvent) => {
        mouseUpEvent.stopPropagation();
      };

      let cleaned = false;
      const finishResize = (immediate = false) => {
        if (cleaned) {
          return;
        }
        cleaned = true;
        window.removeEventListener('pointermove', handlePointerMove);
        window.removeEventListener('pointerup', handlePointerEnd);
        window.removeEventListener('pointercancel', handlePointerEnd);
        if (immediate) {
          window.removeEventListener('mouseup', absorbMouseUp, true);
        } else {
          window.setTimeout(() => {
            window.removeEventListener('mouseup', absorbMouseUp, true);
          }, 0);
        }
        document.body.style.userSelect = prevUserSelect;
        document.body.style.cursor = prevCursor;
        setIsResizing(false);
        resizeCleanupRef.current = null;
      };

      const handlePointerEnd = () => {
        finishResize(false);
      };

      window.addEventListener('pointermove', handlePointerMove);
      window.addEventListener('pointerup', handlePointerEnd);
      window.addEventListener('pointercancel', handlePointerEnd);
      window.addEventListener('mouseup', absorbMouseUp, true);

      resizeCleanupRef.current = () => {
        finishResize(true);
      };
    },
    [customSize, onPositionChange, x, y]
  );

  const handleLangClick = useCallback(
    async (event: React.MouseEvent, lang: string) => {
      event.preventDefault();
      event.stopPropagation();

      if (lang === targetLang) {
        return;
      }

      isLanguageSwitchingRef.current = true;

      if (isSpeaking) {
        await stopSpeaking();
      }

      hasTranslatedRef.current = false;
      setTranslatedText('');
      setLoading(true);
      setUsedEngine('');
      setTargetLang(lang);
      lastTargetLangRef.current = lang;
      setShouldTranslate?.(true);
    },
    [isSpeaking, setShouldTranslate, stopSpeaking, targetLang]
  );

  const handleSpeak = useCallback(
    async (event: React.MouseEvent) => {
      event.preventDefault();
      event.stopPropagation();

      if (isSpeaking) {
        await stopSpeaking();
        showMessage('info', t('common.done'));
        return;
      }

      if (!translatedText || translatedText === translateFailedText) {
        showMessage('warning', t('content.nothingToCopy'));
        return;
      }

      if (!targetLang) {
        showMessage('warning', t('common.selectLanguage'));
        return;
      }

      try {
        setIsSpeaking(true);
        await speak(translatedText, targetLang);
      } catch (error) {
        console.error('Manual speech failed:', error);
        setIsSpeaking(false);
        showMessage('error', t('content.speechFailed'));
      }
    },
    [isSpeaking, setIsSpeaking, showMessage, speak, stopSpeaking, t, targetLang, translateFailedText, translatedText]
  );

  const handleCopy = useCallback(
    async (event: React.MouseEvent) => {
      event.preventDefault();
      event.stopPropagation();

      if (!translatedText) {
        showMessage('warning', t('content.nothingToCopy'));
        return;
      }

      try {
        await navigator.clipboard.writeText(translatedText);
        showMessage('success', t('content.copied'));
      } catch {
        showMessage('error', t('content.translationFailedRetry'));
      }
    },
    [showMessage, t, translatedText]
  );

  const handleFavorite = useCallback(
    async (event: React.MouseEvent) => {
      event.preventDefault();
      event.stopPropagation();

      if (!translatedText || translatedText === translateFailedText || !targetLang) {
        showMessage('warning', t('content.translationFailedRetry'));
        return;
      }

      try {
        if (isFavorited) {
          const favoriteItem = favorites.find(
            (item) => item.originalText === sourceText && item.translatedText === translatedText
          );

          if (favoriteItem && (await deleteFavorite(favoriteItem.id))) {
            setIsFavorited(false);
            showMessage('success', t('content.favoriteRemoved'));
          }

          return;
        }

        if (
          await addFavorite({
            originalText: sourceText,
            translatedText,
          })
        ) {
          setIsFavorited(true);
          showMessage('success', t('common.saved'));
        }
      } catch (error) {
        console.error('Favorite action failed:', error);
        showMessage('error', t('content.failedRemoveFavorite'));
      }
    },
    [
      addFavorite,
      deleteFavorite,
      favorites,
      isFavorited,
      showMessage,
      sourceText,
      t,
      targetLang,
      translateFailedText,
      translatedText,
    ]
  );

  if (!isRenderable || !targetLang) {
    return null;
  }

  return (
    <Card
      data-translator-result
      className={`translator-result-card${isDragging ? ' is-dragging' : ''}${isResizing ? ' is-resizing' : ''}${customSize ? ' is-resized' : ''}`}
      style={{
        left: `${x}px`,
        top: `${y}px`,
        position: 'fixed',
        width: customSize ? `${customSize.width}px` : undefined,
        height: customSize ? `${customSize.height}px` : undefined,
        maxWidth: customSize ? 'none' : 'min(90vw, 480px)',
        minWidth: '260px',
        zIndex: 2147483647,
        fontSize: '14px',
        lineHeight: 1.4,
        pointerEvents: 'auto',
        padding: 0,
        transform: 'none',
        margin: 0,
      }}
      styles={{
        body: {
          padding: '6px 16px 12px',
          height: customSize ? '100%' : undefined,
          display: customSize ? 'flex' : undefined,
          flexDirection: customSize ? 'column' : undefined,
        },
      }}
      variant="outlined"
      onPointerDown={handleDragStart}
      onMouseDown={(event) => event.stopPropagation()}
      onMouseUp={(event) => event.stopPropagation()}
      onClick={(event) => event.stopPropagation()}
    >
      {RESIZE_DIRECTIONS.map((dir) => (
        <div
          key={dir}
          className={`translator-result-resize-handle translator-result-resize-${dir}`}
          aria-hidden="true"
          onPointerDown={(event) => handleResizeStart(dir, event)}
        />
      ))}
      <div className="translator-result-content">
        <div
          className={`translator-result-drag-handle${isDragging ? ' dragging' : ''}`}
          aria-hidden="true"
        >
          <span className="translator-result-drag-pill" />
        </div>
        <div className="translator-result-text">
          {loading ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Spin
                size="small"
                indicator={<Icon name="loader" size={14} style={{ color: '#1890ff' }} />}
              />
              <span style={{ color: '#1890ff' }}>{t('content.translating')}</span>
            </div>
          ) : (
            translatedText
          )}
        </div>

        <Divider style={{ margin: '12px 0 8px 0' }} />
        <div style={{ fontSize: 12, color: 'var(--ant-color-text-description)', marginTop: 4 }}>
          {usedEngine && translatedText !== translateFailedText
            ? `${t('content.translatedBy')} ${getEngineDisplayName(usedEngine, customEngineNames)}`
            : null}
        </div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            width: '100%',
            padding: '0 4px',
            marginTop: 8,
            flexWrap: 'nowrap',
          }}
        >
          {favoriteLangs.length > 0 && (
            <div style={{ display: 'flex', gap: 0, flexShrink: 0 }}>
              {favoriteLangs.map((lang, index) => (
                <Button
                  key={lang}
                  type={targetLang === lang ? 'primary' : 'default'}
                size="small"
                onClick={(event) => handleLangClick(event, lang)}
                style={{
                  minWidth: '32px',
                  padding: '0 8px',
                  marginRight: index !== favoriteLangs.length - 1 ? '8px' : 0,
                  color: targetLang === lang ? 'var(--ant-color-text-light-solid)' : undefined,
                }}
                title={getLocalizedLangLabel(lang, i18n.language)}
              >
                  {getLocalizedLangBadge(lang, i18n.language)}
                </Button>
              ))}
            </div>
          )}

          <div style={{ display: 'flex', alignItems: 'center', flexShrink: 0 }}>
            {speechSettings.enabled && (
              <Button
                type={isSpeaking ? 'primary' : 'text'}
                icon={<Icon name="volume-2" />}
                size="small"
                onClick={handleSpeak}
                title={t('nav.speechSettings')}
                style={{
                  marginRight: '4px',
                  color: isSpeaking ? 'var(--ant-color-text-light-solid)' : undefined,
                }}
                disabled={!translatedText || loading}
              />
            )}

            {favoritesSettings.enabled && (
              <Button
                type={isFavorited ? 'primary' : 'text'}
                icon={isFavorited ? <Icon name="star-filled" /> : <Icon name="star" />}
                size="small"
                onClick={handleFavorite}
                title={t('nav.favorites')}
                style={{
                  marginRight: '4px',
                  color: isFavorited ? 'var(--ant-color-text-light-solid)' : undefined,
                }}
                disabled={!translatedText || loading}
              />
            )}

            <Button
              type="text"
              icon={<Icon name="copy" />}
              size="small"
              onClick={handleCopy}
              title={t('common.copy')}
              disabled={!translatedText || loading}
            />
          </div>
        </div>
      </div>
    </Card>
  );
};

export default TranslatorResult;
