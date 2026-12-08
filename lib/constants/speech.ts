export interface SpeechOptions {
  text: string;
  lang: string;
  engine?: SpeechService;
  voice?: string;
  speed?: number;
  pitch?: number;
  volume?: number;
}

export interface SpeechResult {
  success: boolean;
  audioUrl?: string;
  audioData?: ArrayBuffer | Uint8Array; // 支持 ArrayBuffer 和 Uint8Array
  audioType?: string; // 音频 MIME 类型
  error?: string;
  requiresBrowser?: boolean; // 标记是否需要在浏览器环境中执行
}

export type SpeechService = 'google' | 'edge' | 'browser' | 'local';

export interface SpeechVoiceOption {
  value: string;
  label: string;
  lang: string;
}

export interface SpeechEngineCapabilities {
  supportsVoices: boolean;
  supportsSpeed: boolean;
  supportsPitch: boolean;
  supportsVolume: boolean;
}

export const EDGE_TTS_VOICES: SpeechVoiceOption[] = [
  { value: 'zh-CN-XiaoxiaoNeural', label: 'Xiaoxiao (Chinese, Female)', lang: 'zh-CN' },
  { value: 'zh-CN-YunxiNeural', label: 'Yunxi (Chinese, Male)', lang: 'zh-CN' },
  { value: 'zh-CN-XiaoyiNeural', label: 'Xiaoyi (Chinese, Female)', lang: 'zh-CN' },
  { value: 'en-US-AriaNeural', label: 'Aria (English US, Female)', lang: 'en-US' },
  { value: 'en-US-GuyNeural', label: 'Guy (English US, Male)', lang: 'en-US' },
  { value: 'en-GB-SoniaNeural', label: 'Sonia (English UK, Female)', lang: 'en-GB' },
  { value: 'en-GB-RyanNeural', label: 'Ryan (English UK, Male)', lang: 'en-GB' },
  { value: 'ja-JP-NanamiNeural', label: 'Nanami (Japanese, Female)', lang: 'ja-JP' },
  { value: 'ja-JP-KeitaNeural', label: 'Keita (Japanese, Male)', lang: 'ja-JP' },
  { value: 'ko-KR-SunHiNeural', label: 'SunHi (Korean, Female)', lang: 'ko-KR' },
  { value: 'ko-KR-InJoonNeural', label: 'InJoon (Korean, Male)', lang: 'ko-KR' },
  { value: 'fr-FR-DeniseNeural', label: 'Denise (French, Female)', lang: 'fr-FR' },
  { value: 'fr-FR-HenriNeural', label: 'Henri (French, Male)', lang: 'fr-FR' },
  { value: 'de-DE-KatjaNeural', label: 'Katja (German, Female)', lang: 'de-DE' },
  { value: 'de-DE-ConradNeural', label: 'Conrad (German, Male)', lang: 'de-DE' },
  { value: 'es-ES-ElviraNeural', label: 'Elvira (Spanish, Female)', lang: 'es-ES' },
  { value: 'es-ES-AlvaroNeural', label: 'Alvaro (Spanish, Male)', lang: 'es-ES' },
  { value: 'ru-RU-SvetlanaNeural', label: 'Svetlana (Russian, Female)', lang: 'ru-RU' },
  { value: 'ru-RU-DmitryNeural', label: 'Dmitry (Russian, Male)', lang: 'ru-RU' },
  { value: 'pt-BR-FranciscaNeural', label: 'Francisca (Portuguese BR, Female)', lang: 'pt-BR' },
  { value: 'pt-BR-AntonioNeural', label: 'Antonio (Portuguese BR, Male)', lang: 'pt-BR' },
  { value: 'it-IT-ElsaNeural', label: 'Elsa (Italian, Female)', lang: 'it-IT' },
  { value: 'it-IT-DiegoNeural', label: 'Diego (Italian, Male)', lang: 'it-IT' },
  { value: 'nl-NL-ColetteNeural', label: 'Colette (Dutch, Female)', lang: 'nl-NL' },
  { value: 'nl-NL-MaartenNeural', label: 'Maarten (Dutch, Male)', lang: 'nl-NL' },
  { value: 'pl-PL-ZofiaNeural', label: 'Zofia (Polish, Female)', lang: 'pl-PL' },
  { value: 'pl-PL-MarekNeural', label: 'Marek (Polish, Male)', lang: 'pl-PL' },
  { value: 'tr-TR-EmelNeural', label: 'Emel (Turkish, Female)', lang: 'tr-TR' },
  { value: 'tr-TR-AhmetNeural', label: 'Ahmet (Turkish, Male)', lang: 'tr-TR' },
  { value: 'ar-SA-ZariyahNeural', label: 'Zariyah (Arabic, Female)', lang: 'ar-SA' },
  { value: 'ar-SA-HamedNeural', label: 'Hamed (Arabic, Male)', lang: 'ar-SA' },
  { value: 'vi-VN-HoaiMyNeural', label: 'HoaiMy (Vietnamese, Female)', lang: 'vi-VN' },
  { value: 'vi-VN-NamMinhNeural', label: 'NamMinh (Vietnamese, Male)', lang: 'vi-VN' },
  { value: 'th-TH-PremwadeeNeural', label: 'Premwadee (Thai, Female)', lang: 'th-TH' },
  { value: 'th-TH-NiwatNeural', label: 'Niwat (Thai, Male)', lang: 'th-TH' },
  { value: 'id-ID-GadisNeural', label: 'Gadis (Indonesian, Female)', lang: 'id-ID' },
  { value: 'id-ID-ArdiNeural', label: 'Ardi (Indonesian, Male)', lang: 'id-ID' },
  { value: 'hi-IN-SwaraNeural', label: 'Swara (Hindi, Female)', lang: 'hi-IN' },
  { value: 'hi-IN-MadhurNeural', label: 'Madhur (Hindi, Male)', lang: 'hi-IN' },
  { value: 'uk-UA-PolinaNeural', label: 'Polina (Ukrainian, Female)', lang: 'uk-UA' },
  { value: 'uk-UA-OstapNeural', label: 'Ostap (Ukrainian, Male)', lang: 'uk-UA' },
  { value: 'sv-SE-SofieNeural', label: 'Sofie (Swedish, Female)', lang: 'sv-SE' },
  { value: 'cs-CZ-VlastaNeural', label: 'Vlasta (Czech, Female)', lang: 'cs-CZ' },
  { value: 'el-GR-AthinaNeural', label: 'Athina (Greek, Female)', lang: 'el-GR' },
  { value: 'he-IL-HilaNeural', label: 'Hila (Hebrew, Female)', lang: 'he-IL' },
  { value: 'ms-MY-YasminNeural', label: 'Yasmin (Malay, Female)', lang: 'ms-MY' },
  { value: 'fil-PH-BlessicaNeural', label: 'Blessica (Filipino, Female)', lang: 'fil-PH' },
  { value: 'hu-HU-NoemiNeural', label: 'Noemi (Hungarian, Female)', lang: 'hu-HU' },
  { value: 'ro-RO-AlinaNeural', label: 'Alina (Romanian, Female)', lang: 'ro-RO' },
  { value: 'da-DK-ChristelNeural', label: 'Christel (Danish, Female)', lang: 'da-DK' },
  { value: 'fi-FI-NooraNeural', label: 'Noora (Finnish, Female)', lang: 'fi-FI' },
  { value: 'nb-NO-PernilleNeural', label: 'Pernille (Norwegian, Female)', lang: 'nb-NO' },
  { value: 'bn-BD-NabanitaNeural', label: 'Nabanita (Bengali, Female)', lang: 'bn-BD' },
  { value: 'ta-IN-PallaviNeural', label: 'Pallavi (Tamil, Female)', lang: 'ta-IN' },
  { value: 'ur-PK-UzmaNeural', label: 'Uzma (Urdu, Female)', lang: 'ur-PK' },
  { value: 'fa-IR-DilaraNeural', label: 'Dilara (Persian, Female)', lang: 'fa-IR' },
];

export const TTS_ENGINE_CAPABILITIES: Record<SpeechService, SpeechEngineCapabilities> = {
  google: {
    supportsVoices: false,
    supportsSpeed: true,
    supportsPitch: false,
    supportsVolume: true,
  },
  edge: {
    supportsVoices: true,
    supportsSpeed: true,
    supportsPitch: true,
    supportsVolume: true,
  },
  browser: {
    supportsVoices: true,
    supportsSpeed: true,
    supportsPitch: true,
    supportsVolume: true,
  },
  local: {
    supportsVoices: true,
    supportsSpeed: true,
    supportsPitch: true,
    supportsVolume: true,
  },
};

const EDGE_DEFAULT_VOICE_BY_PREFIX: Record<string, string> = {
  zh: 'zh-CN-XiaoxiaoNeural',
  en: 'en-US-AriaNeural',
  ja: 'ja-JP-NanamiNeural',
  ko: 'ko-KR-SunHiNeural',
  fr: 'fr-FR-DeniseNeural',
  de: 'de-DE-KatjaNeural',
  es: 'es-ES-ElviraNeural',
  ru: 'ru-RU-SvetlanaNeural',
  pt: 'pt-BR-FranciscaNeural',
  it: 'it-IT-ElsaNeural',
  nl: 'nl-NL-ColetteNeural',
  pl: 'pl-PL-ZofiaNeural',
  tr: 'tr-TR-EmelNeural',
  ar: 'ar-SA-ZariyahNeural',
  vi: 'vi-VN-HoaiMyNeural',
  th: 'th-TH-PremwadeeNeural',
  id: 'id-ID-GadisNeural',
  hi: 'hi-IN-SwaraNeural',
  uk: 'uk-UA-PolinaNeural',
  sv: 'sv-SE-SofieNeural',
  cs: 'cs-CZ-VlastaNeural',
  el: 'el-GR-AthinaNeural',
  he: 'he-IL-HilaNeural',
  ms: 'ms-MY-YasminNeural',
  fil: 'fil-PH-BlessicaNeural',
  hu: 'hu-HU-NoemiNeural',
  ro: 'ro-RO-AlinaNeural',
  da: 'da-DK-ChristelNeural',
  fi: 'fi-FI-NooraNeural',
  no: 'nb-NO-PernilleNeural',
  nb: 'nb-NO-PernilleNeural',
  bn: 'bn-BD-NabanitaNeural',
  ta: 'ta-IN-PallaviNeural',
  ur: 'ur-PK-UzmaNeural',
  fa: 'fa-IR-DilaraNeural',
};

export function resolveEdgeVoice(lang: string, preferredVoice?: string): string {
  if (preferredVoice && EDGE_TTS_VOICES.some((voice) => voice.value === preferredVoice)) {
    return preferredVoice;
  }

  const normalizedLang = lang.toLowerCase();
  const exactMatch = EDGE_TTS_VOICES.find((voice) => voice.lang.toLowerCase() === normalizedLang);
  if (exactMatch) {
    return exactMatch.value;
  }

  const prefix = normalizedLang.split('-')[0];
  return EDGE_DEFAULT_VOICE_BY_PREFIX[prefix] || 'en-US-AriaNeural';
}
