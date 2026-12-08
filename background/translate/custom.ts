import { DEFAULT_LLM_PROMPT, OPENAI_COMPATIBLE_PROVIDERS } from '~lib/constants/customEngines';
import { getLocalizedLangLabel } from '~lib/constants/languages';
import type { CustomEngine, CustomEngineProvider, GlobalSettings } from '~lib/constants/types';
import { GLOBAL_SETTINGS_KEY } from '~lib/settings/settings';
import { storageApi } from '~lib/storage/storage';

type JsonRecord = Record<string, unknown>;

export interface AvailableLlmModel {
  id: string;
  label: string;
}

const MAX_MODEL_LIST_PAGES = 20;
const ANTHROPIC_API_VERSION = '2026-10-21';

function formatPromptLanguage(code: string) {
  if (!code || code === 'auto' || code === 'auto-detect') {
    return 'auto-detect';
  }

  const label = getLocalizedLangLabel(code, 'en');
  if (!label || label.toLowerCase() === code.toLowerCase()) {
    return code;
  }

  return `${label} (${code})`;
}

function resolvePrompt(engine: CustomEngine, text: string, from: string, to: string) {
  const template = engine.prompt?.trim() || DEFAULT_LLM_PROMPT;
  const formattedFrom = formatPromptLanguage(from);
  const formattedTo = formatPromptLanguage(to);

  return template
    .replaceAll('{text}', text)
    .replaceAll('{sourceLang}', formattedFrom)
    .replaceAll('{targetLang}', formattedTo)
    .replaceAll('{from}', formattedFrom)
    .replaceAll('{to}', formattedTo);
}

function mergeHeaders(engine: CustomEngine) {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(engine.headers || {}),
  };

  if (!engine.apiKey) {
    return headers;
  }

  if (engine.provider === 'anthropic') {
    if (!headers['x-api-key']) {
      headers['x-api-key'] = engine.apiKey;
    }
    if (!headers['anthropic-version']) {
      headers['anthropic-version'] = ANTHROPIC_API_VERSION;
    }
    return headers;
  }

  if (engine.provider === 'gemini') {
    return headers;
  }

  if (!headers.Authorization) {
    headers.Authorization = `Bearer ${engine.apiKey}`;
  }

  return headers;
}

function resolveUrl(engine: CustomEngine) {
  if (engine.provider !== 'gemini' || !engine.apiKey) {
    return engine.apiUrl.replace('{model}', engine.model || '');
  }

  const url = new URL(engine.apiUrl.replace('{model}', engine.model || ''));
  if (!url.searchParams.has('key')) {
    url.searchParams.set('key', engine.apiKey);
  }
  return url.toString();
}

function extractTextFromUnknown(value: unknown): string | null {
  if (typeof value === 'string') {
    return value.trim() || null;
  }

  if (Array.isArray(value)) {
    const joined = value
      .map((item) => extractTextFromUnknown(item))
      .filter(Boolean)
      .join('\n')
      .trim();
    return joined || null;
  }

  if (value && typeof value === 'object') {
    const record = value as JsonRecord;
    return (
      extractTextFromUnknown(record.translation) ||
      extractTextFromUnknown(record.translatedText) ||
      extractTextFromUnknown(record.text) ||
      extractTextFromUnknown(record.content) ||
      extractTextFromUnknown(record.result) ||
      null
    );
  }

  return null;
}

function parseCustomApiResponse(payload: unknown) {
  if (!payload || typeof payload !== 'object') {
    throw new Error('Custom API must return a JSON object with a "translation" field');
  }

  const record = payload as JsonRecord;
  const translation =
    extractTextFromUnknown(record.translation) ||
    extractTextFromUnknown(record.translatedText) ||
    extractTextFromUnknown(record.result) ||
    extractTextFromUnknown((record.data as JsonRecord | undefined)?.translation) ||
    extractTextFromUnknown((record.data as JsonRecord | undefined)?.translatedText);

  if (!translation) {
    throw new Error('Custom API response must include "translation" or "translatedText"');
  }

  return translation;
}

function parseOpenAICompatibleResponse(payload: unknown) {
  const choices = (payload as JsonRecord | undefined)?.choices;
  if (!Array.isArray(choices) || choices.length === 0) {
    throw new Error('LLM response does not contain choices');
  }

  const firstChoice = choices[0] as JsonRecord;
  const translation =
    extractTextFromUnknown((firstChoice.message as JsonRecord | undefined)?.content) ||
    extractTextFromUnknown(firstChoice.text);

  if (!translation) {
    throw new Error('LLM response does not contain readable message content');
  }

  return translation;
}

function parseOpenAIResponsesResponse(payload: unknown) {
  const record = payload as JsonRecord | undefined;
  const translation =
    extractTextFromUnknown(record?.output_text) || extractTextFromUnknown(record?.output);

  if (!translation) {
    throw new Error('Responses API response does not contain readable output text');
  }

  return translation;
}

function parseAnthropicResponse(payload: unknown) {
  const content = (payload as JsonRecord | undefined)?.content;
  const translation = extractTextFromUnknown(content);

  if (!translation) {
    throw new Error('Anthropic response does not contain text content');
  }

  return translation;
}

function parseGeminiResponse(payload: unknown) {
  const candidates = (payload as JsonRecord | undefined)?.candidates;
  if (!Array.isArray(candidates) || candidates.length === 0) {
    throw new Error('Gemini response does not contain candidates');
  }

  const firstCandidate = candidates[0] as JsonRecord;
  const translation = extractTextFromUnknown(
    (firstCandidate.content as JsonRecord | undefined)?.parts
  );

  if (!translation) {
    throw new Error('Gemini response does not contain text parts');
  }

  return translation;
}

function parseOllamaResponse(payload: unknown) {
  const record = payload as JsonRecord | undefined;
  const translation =
    extractTextFromUnknown((record?.message as JsonRecord | undefined)?.content) ||
    extractTextFromUnknown(record?.response);

  if (!translation) {
    throw new Error('Ollama response does not contain text content');
  }

  return translation;
}

function usesResponsesApi(engine: CustomEngine) {
  try {
    return new URL(engine.apiUrl).pathname.replace(/\/+$/, '').endsWith('/responses');
  } catch {
    return false;
  }
}

function resolveModelListUrl(engine: CustomEngine) {
  const url = new URL(engine.apiUrl.replace('{model}', engine.model || 'model-id'));
  const path = url.pathname.replace(/\/+$/, '');

  if (engine.provider === 'gemini') {
    const modelsPathIndex = path.indexOf('/models/');
    url.pathname =
      modelsPathIndex >= 0
        ? path.slice(0, modelsPathIndex + '/models'.length)
        : `${path}/models`;
  } else if (engine.provider === 'anthropic') {
    url.pathname = path.endsWith('/v1/messages')
      ? `${path.slice(0, -'/v1/messages'.length)}/v1/models`
      : path.endsWith('/messages')
        ? `${path.slice(0, -'/messages'.length)}/models`
        : `${path}/models`;
  } else if (engine.provider === 'ollama') {
    url.pathname = path.endsWith('/api/tags')
      ? path
      : path.endsWith('/api/chat') || path.endsWith('/api/generate')
        ? `${path.slice(0, path.lastIndexOf('/api/'))}/api/tags`
        : path.endsWith('/api')
          ? `${path}/tags`
          : `${path}/api/tags`;
  } else {
    url.pathname = /\/(?:chat\/completions|completions|responses)$/.test(path)
      ? path.replace(/\/(?:chat\/completions|completions|responses)$/, '/models')
      : path.endsWith('/models')
        ? path
        : `${path}/models`;
  }

  if (engine.provider === 'gemini' && engine.apiKey && !url.searchParams.has('key')) {
    url.searchParams.set('key', engine.apiKey);
  }

  return url;
}

function getModelRecords(payload: unknown): JsonRecord[] {
  if (!payload || typeof payload !== 'object') {
    throw new Error('The provider returned an invalid model list');
  }

  const record = payload as JsonRecord;
  const items = Array.isArray(record.data)
    ? record.data
    : Array.isArray(record.models)
      ? record.models
      : Array.isArray(record.items)
        ? record.items
        : null;

  if (!items) {
    throw new Error('The provider returned an unsupported model list');
  }

  return items.filter((item): item is JsonRecord => Boolean(item && typeof item === 'object'));
}

function toAvailableModel(
  record: JsonRecord,
  provider: CustomEngineProvider
): AvailableLlmModel | null {
  if (provider === 'anthropic' && record.lifecycle === 'retired') {
    return null;
  }

  if (provider === 'gemini') {
    const methods = record.supportedGenerationMethods;
    if (Array.isArray(methods) && !methods.includes('generateContent')) {
      return null;
    }
  }

  if (provider === 'doubao') {
    const taskTypes = record.task_type;
    const domain = record.domain;
    if (Array.isArray(taskTypes) && !taskTypes.includes('TextGeneration')) {
      return null;
    }
    if (typeof domain === 'string' && domain && !['LLM', 'VLM'].includes(domain)) {
      return null;
    }
    if (record.status === 'Shutdown') {
      return null;
    }
  }

  const rawId =
    (provider === 'gemini' && typeof record.baseModelId === 'string'
      ? record.baseModelId
      : null) ||
    (typeof record.id === 'string' ? record.id : null) ||
    (typeof record.name === 'string' ? record.name : null) ||
    (typeof record.model === 'string' ? record.model : null);
  const id = rawId?.replace(/^models\//, '').trim();

  if (!id) {
    return null;
  }

  const displayName =
    (typeof record.displayName === 'string' && record.displayName) ||
    (typeof record.display_name === 'string' && record.display_name) ||
    id;

  return {
    id,
    label: displayName === id ? id : `${displayName} (${id})`,
  };
}

async function fetchModelListPage(
  url: URL,
  headers: Record<string, string>,
  provider: CustomEngineProvider,
  cursor?: string
) {
  const pageUrl = new URL(url);
  if (provider === 'anthropic') {
    pageUrl.searchParams.set('limit', '1000');
    if (cursor) pageUrl.searchParams.set('after_id', cursor);
  } else if (provider === 'gemini') {
    pageUrl.searchParams.set('pageSize', '1000');
    if (cursor) pageUrl.searchParams.set('pageToken', cursor);
  }

  const response = await fetch(pageUrl.toString(), { method: 'GET', headers });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  return (await response.json()) as unknown;
}

export async function listLlmModels(engine: CustomEngine): Promise<AvailableLlmModel[]> {
  if (engine.type !== 'llm') {
    throw new Error('Model discovery is only available for LLM engines');
  }

  const baseUrl = resolveModelListUrl(engine);
  const headers = mergeHeaders(engine);
  const models = new Map<string, AvailableLlmModel>();
  let cursor: string | undefined;
  const seenCursors = new Set<string>();

  for (let page = 0; page < MAX_MODEL_LIST_PAGES; page += 1) {
    const payload = await fetchModelListPage(baseUrl, headers, engine.provider, cursor);
    const record = payload as JsonRecord;
    for (const item of getModelRecords(payload)) {
      const model = toAvailableModel(item, engine.provider);
      if (model) models.set(model.id, model);
    }

    const nextCursor =
      engine.provider === 'gemini'
        ? (typeof record.nextPageToken === 'string' ? record.nextPageToken : undefined)
        : engine.provider === 'anthropic' && record.has_more && typeof record.last_id === 'string'
          ? record.last_id
          : undefined;

    if (!nextCursor || seenCursors.has(nextCursor)) {
      break;
    }
    seenCursors.add(nextCursor);
    cursor = nextCursor;
  }

  return [...models.values()];
}

function buildLlmBody(engine: CustomEngine, text: string, from: string, to: string) {
  const prompt = resolvePrompt(engine, text, from, to);

  if (usesResponsesApi(engine)) {
    return {
      model: engine.model,
      input: prompt,
    };
  }

  if (OPENAI_COMPATIBLE_PROVIDERS.has(engine.provider)) {
    return {
      model: engine.model,
      temperature: 0.2,
      messages: [{ role: 'user', content: prompt }],
    };
  }

  if (engine.provider === 'anthropic') {
    return {
      model: engine.model,
      max_tokens: 2048,
      messages: [{ role: 'user', content: prompt }],
    };
  }

  if (engine.provider === 'gemini') {
    return {
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.2,
      },
    };
  }

  if (engine.provider === 'ollama') {
    return {
      model: engine.model,
      stream: false,
      messages: [{ role: 'user', content: prompt }],
    };
  }

  throw new Error(`Unsupported LLM provider: ${engine.provider}`);
}

function parseLlmResponse(engine: CustomEngine, payload: unknown) {
  if (usesResponsesApi(engine)) {
    return parseOpenAIResponsesResponse(payload);
  }

  if (OPENAI_COMPATIBLE_PROVIDERS.has(engine.provider)) {
    return parseOpenAICompatibleResponse(payload);
  }

  if (engine.provider === 'anthropic') {
    return parseAnthropicResponse(payload);
  }

  if (engine.provider === 'gemini') {
    return parseGeminiResponse(payload);
  }

  if (engine.provider === 'ollama') {
    return parseOllamaResponse(payload);
  }

  throw new Error(`Unsupported LLM provider: ${engine.provider}`);
}

export async function getCustomEngineById(engineId: string) {
  const globalSettings = (await storageApi.get(GLOBAL_SETTINGS_KEY)) as GlobalSettings | undefined;
  return (
    globalSettings?.engines?.customEngines?.find(
      (engine) => engine.id === engineId && engine.enabled
    ) || null
  );
}

export async function customTranslate(
  text: string,
  from: string,
  to: string,
  engine: CustomEngine
) {
  const headers = mergeHeaders(engine);
  const response = await fetch(resolveUrl(engine), {
    method: 'POST',
    headers,
    body: JSON.stringify(
      engine.type === 'llm'
        ? buildLlmBody(engine, text, from, to)
        : {
            text,
            sourceLang: from,
            targetLang: to,
            from,
            to,
            format: 'text',
          }
    ),
  });

  if (!response.ok) {
    throw new Error(`Custom engine request failed with status ${response.status}`);
  }

  const payload = (await response.json()) as unknown;

  return engine.type === 'llm'
    ? parseLlmResponse(engine, payload)
    : parseCustomApiResponse(payload);
}
