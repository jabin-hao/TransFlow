import { sendToBackground } from '@plasmohq/messaging';

import { getTTSLang } from '~lib/constants/languages';
import type { TranslateResult } from '~lib/constants/types';

interface HandleResponse<TData> {
  success: boolean;
  data?: TData;
  error?: string;
}

const normalizeAudioBuffer = (audioData?: Uint8Array | ArrayBuffer) => {
  if (audioData instanceof Uint8Array) {
    return audioData.buffer.slice(
      audioData.byteOffset,
      audioData.byteOffset + audioData.byteLength
    );
  }

  return audioData;
};

export async function translatePdfText(
  text: string,
  from: string,
  to: string,
  engine: string
): Promise<{ result: string; engine: string }> {
  const response = (await sendToBackground({
    name: 'handle' as never,
    body: {
      service: 'translate',
      action: 'translate',
      text,
      options: {
        from,
        to,
        engine,
        useCache: true,
      },
    },
  })) as HandleResponse<TranslateResult> | undefined;

  if (!response?.success || !response.data) {
    throw new Error(response?.error || 'Translation failed');
  }

  if (response.data.translation.toLowerCase().startsWith('translation failed:')) {
    throw new Error(response.data.translation);
  }

  return {
    result: response.data.translation,
    engine: response.data.engine || engine,
  };
}

export async function translatePdfBatch(
  texts: string[],
  from: string,
  to: string,
  engine: string,
  host?: string
): Promise<{ translations: string[]; engine: string }> {
  if (texts.length === 0) {
    return { translations: [], engine };
  }

  const response = (await sendToBackground({
    name: 'handle' as never,
    body: {
      service: 'translate',
      action: 'translateBatch',
      texts,
      host,
      options: {
        from,
        to,
        engine,
        useCache: true,
      },
    },
  })) as HandleResponse<TranslateResult[]> | undefined;

  if (!response?.success || !Array.isArray(response.data)) {
    throw new Error(response?.error || 'Batch translation failed');
  }

  return {
    translations: response.data.map((item) => item?.translation || ''),
    engine: response.data[0]?.engine || engine,
  };
}

export async function speakPdfText(
  text: string,
  lang: string,
  speechOptions: {
    voice?: string;
    speed?: number;
    pitch?: number;
    volume?: number;
  } = {}
): Promise<{ success: boolean; audioData?: ArrayBuffer; error?: string }> {
  const response = (await sendToBackground({
    name: 'handle' as never,
    body: {
      service: 'speech',
      action: 'speak',
      options: {
        text,
        lang: getTTSLang(lang),
        ...speechOptions,
      },
    },
  })) as HandleResponse<{ audioData?: Uint8Array | ArrayBuffer }> | undefined;

  if (!response?.success || !response.data) {
    return {
      success: false,
      error: response?.error || 'TTS request failed',
    };
  }

  return {
    success: true,
    audioData: normalizeAudioBuffer(response.data.audioData),
  };
}

export async function stopPdfSpeech(): Promise<void> {
  try {
    await sendToBackground({
      name: 'handle' as never,
      body: {
        service: 'speech',
        action: 'stop',
      },
    });
  } catch {
    // Ignore cleanup stop errors.
  }
}
