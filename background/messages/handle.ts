import type { PlasmoMessaging } from '@plasmohq/messaging';

import { resolveUiLocale } from '~i18n/locales';
import cacheHandler from './cache';
import type { FavoritesMessageRequest } from './favorites';
import { handleFavoritesMessage } from './favorites';
import type { SpeechMessageRequest, SpeechMessageResponse } from './speech';
import { handleSpeechMessage } from './speech';
import type { TranslateMessage, TranslateResponse } from './translate';
import { handleTranslateMessage } from './translate';

type HandlerService = 'translate' | 'speech' | 'cache' | 'favorites' | 'i18n';

const localeBundleCache = new Map<string, Record<string, unknown>>();

async function loadLocaleBundleInBackground(rawLocale?: string): Promise<Record<string, unknown>> {
  const locale = resolveUiLocale(rawLocale);
  const cached = localeBundleCache.get(locale);
  if (cached) {
    return cached;
  }

  const url = chrome.runtime.getURL(`i18n/${locale}.json`);
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch locale bundle "${locale}": ${response.status}`);
  }

  const bundle = (await response.json()) as Record<string, unknown>;
  localeBundleCache.set(locale, bundle);
  return bundle;
}

type HandlerBody = {
  service: HandlerService;
  action: string;
  options?: Record<string, unknown>;
  text?: string;
  texts?: string[];
  host?: string;
};

export interface HandlerRequest extends HandlerBody {}

export interface HandlerResponse {
  success: boolean;
  data?: unknown;
  error?: string;
}

const createErrorResponse = (error: unknown): HandlerResponse => ({
  success: false,
  error: error instanceof Error ? error.message : String(error),
});

const handler: PlasmoMessaging.MessageHandler<HandlerRequest, HandlerResponse> = async (
  req,
  res
) => {
  const body = req.body;

  if (!body) {
    res.send({ success: false, error: 'Request body is required' });
    return;
  }

  try {
    switch (body.service) {
      case 'translate': {
        const useCacheOption = body.options?.useCache;
        const response = await handleTranslateMessage({
          type: body.action as TranslateMessage['type'],
          text: body.text,
          texts: body.texts,
          host: body.host,
          options: {
            from: String(body.options?.from || 'auto'),
            to: String(body.options?.to || 'zh-CN'),
            engine: String(body.options?.engine || 'bing'),
            useCache: typeof useCacheOption === 'boolean' ? useCacheOption : true,
          },
        });

        res.send(response as TranslateResponse);
        return;
      }

      case 'speech': {
        const response = await handleSpeechMessage({
          action: body.action as SpeechMessageRequest['action'],
          options: body.options as unknown as SpeechMessageRequest['options'],
        });

        res.send(response as SpeechMessageResponse);
        return;
      }

      case 'cache': {
        res.send(await cacheHandler(body));
        return;
      }

      case 'favorites': {
        const response = await handleFavoritesMessage({
          action: body.action as FavoritesMessageRequest['action'],
          options: body.options as FavoritesMessageRequest['options'],
        });

        res.send(response);
        return;
      }

      case 'i18n': {
        if (body.action === 'getLocale') {
          const localeData = await loadLocaleBundleInBackground(
            typeof body.options?.locale === 'string' ? body.options.locale : undefined
          );
          res.send({ success: true, data: localeData });
          return;
        }

        res.send({ success: false, error: `Unknown i18n action: ${body.action}` });
        return;
      }

      default:
        res.send({ success: false, error: `Unknown service: ${body.service}` });
    }
  } catch (error) {
    console.error('Background message handling failed:', error);
    res.send(createErrorResponse(error));
  }
};

export default handler;
