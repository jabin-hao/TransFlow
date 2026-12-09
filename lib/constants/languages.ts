import type { LanguageItem, TranslateEngineType, UILanguageItem } from "./types"
import { resolveUiLocale, UI_LOCALES, type UiLocaleCode } from "../../i18n/locales"

export interface LanguageSelectOptionItem {
  label: string
  value: string
  searchText: string
}

export interface LanguageSelectOptionGroup {
  label: string
  options: LanguageSelectOptionItem[]
}

export type LanguageSelectOption = LanguageSelectOptionItem | LanguageSelectOptionGroup

const BUILTIN_ENGINE_KEYS = new Set<string>(["google", "bing", "deepl", "yandex"])

const LEGACY_LANG_ALIASES: Record<string, string> = {
  iw: "he",
  jw: "jv",
  in: "id",
  ji: "yi",
  mo: "ro",
  nb: "no",
  nn: "no",
  tl: "fil",
  nya: "ny",
  mww: "hmn",
  kmr: "ku",
  lug: "lg",
  mni: "mni-Mtei",
  zh: "zh-CN",
  "zh-hans": "zh-CN",
  "zh-cn": "zh-CN",
  "zh-sg": "zh-CN",
  "zh-hant": "zh-TW",
  "zh-tw": "zh-TW",
  "zh-hk": "zh-TW",
  "zh-mo": "zh-TW",
  "mn-cyrl": "mn",
  "sr-cyrl": "sr",
  "sr-latn": "sr",
}

const LANGUAGE_LABELS: Record<string, Record<string, string>> = {
  zh: {
    "zh-CN": "简体中文",
    "zh-TW": "繁體中文",
    "pt-BR": "葡萄牙语（巴西）",
    "pt-PT": "葡萄牙语（葡萄牙）",
    yue: "粤语",
    fil: "菲律宾语",
    ckb: "库尔德语（索拉尼）",
    ku: "库尔德语（库尔曼吉）",
    hmn: "苗语",
    "mni-Mtei": "梅泰语（曼尼普尔语）",
    lus: "米佐语",
    kri: "克里奥语",
    gom: "孔卡尼语",
    doi: "多格里语",
    bho: "博杰普尔语",
    mai: "迈蒂利语",
    ilo: "伊洛卡诺语",
    nso: "北索托语（塞佩迪语）",
    ny: "齐切瓦语",
    haw: "夏威夷语",
    ay: "艾马拉语",
    bm: "班巴拉语",
    ba: "巴什基尔语",
    ceb: "宿务语",
    ee: "埃维语",
    gn: "瓜拉尼语",
    ht: "海地克里奥尔语",
    ig: "伊博语",
    ln: "林加拉语",
    lg: "卢干达语",
    om: "奥罗莫语",
    qu: "克丘亚语",
    sa: "梵语",
    st: "塞索托语",
    sn: "修纳语",
    ti: "提格利尼亚语",
    ts: "宗加语",
    ak: "契维语（阿坎语）",
    ug: "维吾尔语",
    bo: "藏语",
    to: "汤加语",
  },
  en: {
    "zh-CN": "Simplified Chinese",
    "zh-TW": "Traditional Chinese",
    "pt-BR": "Portuguese (Brazil)",
    "pt-PT": "Portuguese (Portugal)",
    yue: "Cantonese",
    fil: "Filipino",
    ckb: "Kurdish (Sorani)",
    ku: "Kurdish (Kurmanji)",
    hmn: "Hmong",
    "mni-Mtei": "Meiteilon (Manipuri)",
    lus: "Mizo",
    kri: "Krio",
    gom: "Konkani",
    doi: "Dogri",
    bho: "Bhojpuri",
    mai: "Maithili",
    ilo: "Ilocano",
    nso: "Sepedi (Northern Sotho)",
    ny: "Chichewa (Nyanja)",
    haw: "Hawaiian",
    ay: "Aymara",
    bm: "Bambara",
    ba: "Bashkir",
    ceb: "Cebuano",
    ee: "Ewe",
    gn: "Guarani",
    ht: "Haitian Creole",
    ig: "Igbo",
    ln: "Lingala",
    lg: "Luganda",
    om: "Oromo",
    qu: "Quechua",
    sa: "Sanskrit",
    st: "Sesotho",
    sn: "Shona",
    ti: "Tigrinya",
    ts: "Tsonga",
    ak: "Twi (Akan)",
    ug: "Uyghur",
    bo: "Tibetan",
    to: "Tongan",
  },
}

// 138 global languages aligned with Google Translate & Microsoft Bing Translator.
// The original 10 core codes come first to guarantee 100% settings backwards-compatibility.
export const LANGUAGES: LanguageItem[] = [
  { code: "zh-CN", label: "简体中文", abbr: "ZH", google: "zh-CN", bing: "zh-Hans", deepl: "ZH", yandex: "zh", tts: "zh-Hans" },
  { code: "zh-TW", label: "繁體中文", abbr: "ZH", google: "zh-TW", bing: "zh-Hant", deepl: "ZH", yandex: "zh", tts: "zh-Hant" },
  { code: "en", label: "English", abbr: "EN", google: "en", bing: "en", deepl: "EN", yandex: "en", tts: "en" },
  { code: "ja", label: "日本語", abbr: "JA", google: "ja", bing: "ja", deepl: "JA", yandex: "ja", tts: "ja" },
  { code: "ko", label: "한국어", abbr: "KO", google: "ko", bing: "ko", deepl: "KO", yandex: "ko", tts: "ko" },
  { code: "fr", label: "Français", abbr: "FR", google: "fr", bing: "fr", deepl: "FR", yandex: "fr", tts: "fr" },
  { code: "de", label: "Deutsch", abbr: "DE", google: "de", bing: "de", deepl: "DE", yandex: "de", tts: "de" },
  { code: "es", label: "Español", abbr: "ES", google: "es", bing: "es", deepl: "ES", yandex: "es", tts: "es" },
  { code: "ru", label: "Русский", abbr: "RU", google: "ru", bing: "ru", deepl: "RU", yandex: "ru", tts: "ru" },
  { code: "pt", label: "Português", abbr: "PT", google: "pt", bing: "pt", deepl: "PT", yandex: "pt", tts: "pt" },
  { code: "af", label: "Afrikaans", abbr: "AF", google: "af", bing: "af", yandex: "af", tts: "af" },
  { code: "sq", label: "Shqip", abbr: "SQ", google: "sq", bing: "sq", yandex: "sq", tts: "sq" },
  { code: "am", label: "አማርኛ", abbr: "AM", google: "am", bing: "am", yandex: "am", tts: "am" },
  { code: "ar", label: "العربية", abbr: "AR", google: "ar", bing: "ar", deepl: "AR", yandex: "ar", tts: "ar" },
  { code: "hy", label: "Հայերեն", abbr: "HY", google: "hy", bing: "hy", yandex: "hy", tts: "hy" },
  { code: "as", label: "অসমীয়া", abbr: "AS", google: "as", bing: "as", tts: "as" },
  { code: "ay", label: "Aymar aru", abbr: "AY", google: "ay", tts: "ay" },
  { code: "az", label: "Azərbaycan", abbr: "AZ", google: "az", bing: "az", yandex: "az", tts: "az" },
  { code: "bm", label: "Bamanankan", abbr: "BM", google: "bm", tts: "bm" },
  { code: "ba", label: "Башҡортса", abbr: "BA", google: "ba", bing: "ba", yandex: "ba", tts: "ba" },
  { code: "eu", label: "Euskara", abbr: "EU", google: "eu", bing: "eu", yandex: "eu", tts: "eu" },
  { code: "be", label: "Беларуская", abbr: "BE", google: "be", yandex: "be", tts: "be" },
  { code: "bn", label: "বাংলা", abbr: "BN", google: "bn", bing: "bn", yandex: "bn", tts: "bn" },
  { code: "bho", label: "भोजपुरी", abbr: "BHO", google: "bho", bing: "bho", tts: "bho" },
  { code: "bs", label: "Bosanski", abbr: "BS", google: "bs", bing: "bs", yandex: "bs", tts: "bs" },
  { code: "bg", label: "Български", abbr: "BG", google: "bg", bing: "bg", deepl: "BG", yandex: "bg", tts: "bg" },
  { code: "yue", label: "粵語", abbr: "YUE", google: "yue", bing: "yue", tts: "zh-HK" },
  { code: "ca", label: "Català", abbr: "CA", google: "ca", bing: "ca", yandex: "ca", tts: "ca" },
  { code: "ceb", label: "Cebuano", abbr: "CEB", google: "ceb", yandex: "ceb", tts: "ceb" },
  { code: "ny", label: "Chichewa", abbr: "NY", google: "ny", bing: "nya", tts: "ny" },
  { code: "co", label: "Corsu", abbr: "CO", google: "co", tts: "co" },
  { code: "hr", label: "Hrvatski", abbr: "HR", google: "hr", bing: "hr", yandex: "hr", tts: "hr" },
  { code: "cs", label: "Čeština", abbr: "CS", google: "cs", bing: "cs", deepl: "CS", yandex: "cs", tts: "cs" },
  { code: "da", label: "Dansk", abbr: "DA", google: "da", bing: "da", deepl: "DA", yandex: "da", tts: "da" },
  { code: "dv", label: "ދިވެހި", abbr: "DV", google: "dv", bing: "dv", tts: "dv" },
  { code: "doi", label: "डोगरी", abbr: "DOI", google: "doi", bing: "doi", tts: "doi" },
  { code: "nl", label: "Nederlands", abbr: "NL", google: "nl", bing: "nl", deepl: "NL", yandex: "nl", tts: "nl" },
  { code: "eo", label: "Esperanto", abbr: "EO", google: "eo", yandex: "eo", tts: "eo" },
  { code: "et", label: "Eesti", abbr: "ET", google: "et", bing: "et", deepl: "ET", yandex: "et", tts: "et" },
  { code: "ee", label: "Eʋegbe", abbr: "EE", google: "ee", tts: "ee" },
  { code: "fil", label: "Filipino", abbr: "FIL", google: "tl", bing: "fil", yandex: "tl", tts: "fil" },
  { code: "fi", label: "Suomi", abbr: "FI", google: "fi", bing: "fi", deepl: "FI", yandex: "fi", tts: "fi" },
  { code: "fy", label: "Frysk", abbr: "FY", google: "fy", tts: "fy" },
  { code: "gl", label: "Galego", abbr: "GL", google: "gl", bing: "gl", yandex: "gl", tts: "gl" },
  { code: "ka", label: "ქართული", abbr: "KA", google: "ka", bing: "ka", yandex: "ka", tts: "ka" },
  { code: "el", label: "Ελληνικά", abbr: "EL", google: "el", bing: "el", deepl: "EL", yandex: "el", tts: "el" },
  { code: "gn", label: "Avañe'ẽ", abbr: "GN", google: "gn", tts: "gn" },
  { code: "gu", label: "ગુજરાતી", abbr: "GU", google: "gu", bing: "gu", yandex: "gu", tts: "gu" },
  { code: "ht", label: "Kreyòl ayisyen", abbr: "HT", google: "ht", bing: "ht", yandex: "ht", tts: "ht" },
  { code: "ha", label: "Hausa", abbr: "HA", google: "ha", bing: "ha", tts: "ha" },
  { code: "haw", label: "ʻŌlelo Hawaiʻi", abbr: "HAW", google: "haw", tts: "haw" },
  { code: "he", label: "עברית", abbr: "HE", google: "iw", bing: "he", deepl: "HE", yandex: "he", tts: "he" },
  { code: "hi", label: "हिन्दी", abbr: "HI", google: "hi", bing: "hi", yandex: "hi", tts: "hi" },
  { code: "hmn", label: "Hmoob", abbr: "HMN", google: "hmn", bing: "mww", tts: "hmn" },
  { code: "hu", label: "Magyar", abbr: "HU", google: "hu", bing: "hu", deepl: "HU", yandex: "hu", tts: "hu" },
  { code: "is", label: "Íslenska", abbr: "IS", google: "is", bing: "is", yandex: "is", tts: "is" },
  { code: "ig", label: "Igbo", abbr: "IG", google: "ig", bing: "ig", tts: "ig" },
  { code: "ilo", label: "Ilokano", abbr: "ILO", google: "ilo", tts: "ilo" },
  { code: "id", label: "Bahasa Indonesia", abbr: "ID", google: "id", bing: "id", deepl: "ID", yandex: "id", tts: "id" },
  { code: "ga", label: "Gaeilge", abbr: "GA", google: "ga", bing: "ga", yandex: "ga", tts: "ga" },
  { code: "it", label: "Italiano", abbr: "IT", google: "it", bing: "it", deepl: "IT", yandex: "it", tts: "it" },
  { code: "jv", label: "Basa Jawa", abbr: "JV", google: "jw", yandex: "jv", tts: "jv" },
  { code: "kn", label: "ಕನ್ನಡ", abbr: "KN", google: "kn", bing: "kn", yandex: "kn", tts: "kn" },
  { code: "kk", label: "Қазақ тілі", abbr: "KK", google: "kk", bing: "kk", yandex: "kk", tts: "kk" },
  { code: "km", label: "ភាសាខ្មែរ", abbr: "KM", google: "km", bing: "km", yandex: "km", tts: "km" },
  { code: "rw", label: "Kinyarwanda", abbr: "RW", google: "rw", bing: "rw", tts: "rw" },
  { code: "gom", label: "कोंकणी", abbr: "GOM", google: "gom", bing: "gom", tts: "gom" },
  { code: "kri", label: "Krio", abbr: "KRI", google: "kri", tts: "kri" },
  { code: "ku", label: "Kurdî (Kurmancî)", abbr: "KU", google: "ku", bing: "kmr", tts: "ku" },
  { code: "ckb", label: "کوردی (سۆرانی)", abbr: "CKB", google: "ckb", bing: "ku", tts: "ckb" },
  { code: "ky", label: "Кыргызча", abbr: "KY", google: "ky", bing: "ky", yandex: "ky", tts: "ky" },
  { code: "lo", label: "ລາວ", abbr: "LO", google: "lo", bing: "lo", yandex: "lo", tts: "lo" },
  { code: "la", label: "Latina", abbr: "LA", google: "la", yandex: "la", tts: "la" },
  { code: "lv", label: "Latviešu", abbr: "LV", google: "lv", bing: "lv", deepl: "LV", yandex: "lv", tts: "lv" },
  { code: "ln", label: "Lingála", abbr: "LN", google: "ln", bing: "ln", tts: "ln" },
  { code: "lt", label: "Lietuvių", abbr: "LT", google: "lt", bing: "lt", deepl: "LT", yandex: "lt", tts: "lt" },
  { code: "lg", label: "Luganda", abbr: "LG", google: "lg", bing: "lug", tts: "lg" },
  { code: "lb", label: "Lëtzebuergesch", abbr: "LB", google: "lb", yandex: "lb", tts: "lb" },
  { code: "mk", label: "Македонски", abbr: "MK", google: "mk", bing: "mk", yandex: "mk", tts: "mk" },
  { code: "mai", label: "मैथिली", abbr: "MAI", google: "mai", bing: "mai", tts: "mai" },
  { code: "mg", label: "Malagasy", abbr: "MG", google: "mg", bing: "mg", yandex: "mg", tts: "mg" },
  { code: "ms", label: "Bahasa Melayu", abbr: "MS", google: "ms", bing: "ms", yandex: "ms", tts: "ms" },
  { code: "ml", label: "മലയാളം", abbr: "ML", google: "ml", bing: "ml", yandex: "ml", tts: "ml" },
  { code: "mt", label: "Malti", abbr: "MT", google: "mt", bing: "mt", yandex: "mt", tts: "mt" },
  { code: "mi", label: "Māori", abbr: "MI", google: "mi", bing: "mi", yandex: "mi", tts: "mi" },
  { code: "mr", label: "मराठी", abbr: "MR", google: "mr", bing: "mr", yandex: "mr", tts: "mr" },
  { code: "mni-Mtei", label: "ꯃꯩꯇꯩꯂꯣꯟ", abbr: "MNI", google: "mni-Mtei", bing: "mni", tts: "mni" },
  { code: "lus", label: "Mizo ṭawng", abbr: "LUS", google: "lus", tts: "lus" },
  { code: "mn", label: "Монгол", abbr: "MN", google: "mn", bing: "mn-Cyrl", yandex: "mn", tts: "mn" },
  { code: "my", label: "မြန်မာ", abbr: "MY", google: "my", bing: "my", yandex: "my", tts: "my" },
  { code: "ne", label: "नेपाली", abbr: "NE", google: "ne", bing: "ne", yandex: "ne", tts: "ne" },
  { code: "no", label: "Norsk", abbr: "NO", google: "no", bing: "nb", deepl: "NB", yandex: "no", tts: "nb" },
  { code: "or", label: "ଓଡ଼ିଆ", abbr: "OR", google: "or", bing: "or", tts: "or" },
  { code: "om", label: "Oromoo", abbr: "OM", google: "om", tts: "om" },
  { code: "ps", label: "پښتو", abbr: "PS", google: "ps", bing: "ps", tts: "ps" },
  { code: "fa", label: "فارسی", abbr: "FA", google: "fa", bing: "fa", yandex: "fa", tts: "fa" },
  { code: "pl", label: "Polski", abbr: "PL", google: "pl", bing: "pl", deepl: "PL", yandex: "pl", tts: "pl" },
  { code: "pt-BR", label: "Português (Brasil)", abbr: "PT-BR", google: "pt", bing: "pt", deepl: "PT", yandex: "pt", tts: "pt-BR" },
  { code: "pt-PT", label: "Português (Portugal)", abbr: "PT-PT", google: "pt", bing: "pt-PT", deepl: "PT", yandex: "pt", tts: "pt-PT" },
  { code: "pa", label: "ਪੰਜਾਬੀ", abbr: "PA", google: "pa", bing: "pa", yandex: "pa", tts: "pa" },
  { code: "qu", label: "Runasimi", abbr: "QU", google: "qu", bing: "qu", tts: "qu" },
  { code: "ro", label: "Română", abbr: "RO", google: "ro", bing: "ro", deepl: "RO", yandex: "ro", tts: "ro" },
  { code: "sm", label: "Gagana Sāmoa", abbr: "SM", google: "sm", bing: "sm", tts: "sm" },
  { code: "sa", label: "संस्कृतम्", abbr: "SA", google: "sa", tts: "sa" },
  { code: "gd", label: "Gàidhlig", abbr: "GD", google: "gd", yandex: "gd", tts: "gd" },
  { code: "nso", label: "Sepedi", abbr: "NSO", google: "nso", bing: "nso", tts: "nso" },
  { code: "sr", label: "Српски", abbr: "SR", google: "sr", bing: "sr-Cyrl", yandex: "sr", tts: "sr" },
  { code: "st", label: "Sesotho", abbr: "ST", google: "st", bing: "st", tts: "st" },
  { code: "sn", label: "chiShona", abbr: "SN", google: "sn", bing: "sn", tts: "sn" },
  { code: "sd", label: "سنڌي", abbr: "SD", google: "sd", bing: "sd", tts: "sd" },
  { code: "si", label: "සිංහල", abbr: "SI", google: "si", bing: "si", yandex: "si", tts: "si" },
  { code: "sk", label: "Slovenčina", abbr: "SK", google: "sk", bing: "sk", deepl: "SK", yandex: "sk", tts: "sk" },
  { code: "sl", label: "Slovenščina", abbr: "SL", google: "sl", bing: "sl", deepl: "SL", yandex: "sl", tts: "sl" },
  { code: "so", label: "Soomaali", abbr: "SO", google: "so", bing: "so", tts: "so" },
  { code: "su", label: "Basa Sunda", abbr: "SU", google: "su", yandex: "su", tts: "su" },
  { code: "sw", label: "Kiswahili", abbr: "SW", google: "sw", bing: "sw", yandex: "sw", tts: "sw" },
  { code: "sv", label: "Svenska", abbr: "SV", google: "sv", bing: "sv", deepl: "SV", yandex: "sv", tts: "sv" },
  { code: "tg", label: "Тоҷикӣ", abbr: "TG", google: "tg", yandex: "tg", tts: "tg" },
  { code: "ta", label: "தமிழ்", abbr: "TA", google: "ta", bing: "ta", yandex: "ta", tts: "ta" },
  { code: "tt", label: "Татарча", abbr: "TT", google: "tt", bing: "tt", yandex: "tt", tts: "tt" },
  { code: "te", label: "తెలుగు", abbr: "TE", google: "te", bing: "te", yandex: "te", tts: "te" },
  { code: "th", label: "ไทย", abbr: "TH", google: "th", bing: "th", deepl: "TH", yandex: "th", tts: "th" },
  { code: "bo", label: "བོད་ཡིག", abbr: "BO", bing: "bo", tts: "bo" },
  { code: "ti", label: "ትግርኛ", abbr: "TI", google: "ti", bing: "ti", tts: "ti" },
  { code: "to", label: "Lea faka-Tonga", abbr: "TO", bing: "to", tts: "to" },
  { code: "ts", label: "Xitsonga", abbr: "TS", google: "ts", tts: "ts" },
  { code: "tr", label: "Türkçe", abbr: "TR", google: "tr", bing: "tr", deepl: "TR", yandex: "tr", tts: "tr" },
  { code: "tk", label: "Türkmençe", abbr: "TK", google: "tk", bing: "tk", tts: "tk" },
  { code: "ak", label: "Twi", abbr: "AK", google: "ak", tts: "ak" },
  { code: "uk", label: "Українська", abbr: "UK", google: "uk", bing: "uk", deepl: "UK", yandex: "uk", tts: "uk" },
  { code: "ur", label: "اردو", abbr: "UR", google: "ur", bing: "ur", yandex: "ur", tts: "ur" },
  { code: "ug", label: "ئۇيغۇرچە", abbr: "UG", google: "ug", bing: "ug", tts: "ug" },
  { code: "uz", label: "Oʻzbek", abbr: "UZ", google: "uz", bing: "uz", yandex: "uz", tts: "uz" },
  { code: "vi", label: "Tiếng Việt", abbr: "VI", google: "vi", bing: "vi", deepl: "VI", yandex: "vi", tts: "vi" },
  { code: "cy", label: "Cymraeg", abbr: "CY", google: "cy", bing: "cy", yandex: "cy", tts: "cy" },
  { code: "xh", label: "isiXhosa", abbr: "XH", google: "xh", bing: "xh", yandex: "xh", tts: "xh" },
  { code: "yi", label: "ייִדיש", abbr: "YI", google: "yi", yandex: "yi", tts: "yi" },
  { code: "yo", label: "Yorùbá", abbr: "YO", google: "yo", bing: "yo", tts: "yo" },
  { code: "zu", label: "isiZulu", abbr: "ZU", google: "zu", bing: "zu", tts: "zu" },
]

export const UI_LANGUAGES: UILanguageItem[] = UI_LOCALES.map((item) => ({
  code: item.code,
  label: item.nativeLabel,
}))

const LANGUAGE_BY_CODE = new Map<string, LanguageItem>()
const LANGUAGE_BY_LOWER_CODE = new Map<string, LanguageItem>()
for (const item of LANGUAGES) {
  LANGUAGE_BY_CODE.set(item.code, item)
  LANGUAGE_BY_LOWER_CODE.set(item.code.toLowerCase(), item)
}

const displayNamesCache = new Map<string, Intl.DisplayNames | null>()

function toIntlLocaleTag(uiLocale: UiLocaleCode): string {
  if (uiLocale === "zh-CN") {
    return "zh-Hans"
  }
  if (uiLocale === "zh-TW") {
    return "zh-Hant"
  }
  return uiLocale
}

function getDisplayNames(uiLocale: UiLocaleCode): Intl.DisplayNames | null {
  const tag = toIntlLocaleTag(uiLocale)
  if (!displayNamesCache.has(tag)) {
    try {
      displayNamesCache.set(tag, new Intl.DisplayNames([tag], { type: "language" }))
    } catch {
      displayNamesCache.set(tag, null)
    }
  }
  return displayNamesCache.get(tag) ?? null
}

function resolveDisplayName(code: string, uiLocale: UiLocaleCode): string | undefined {
  const displayNames = getDisplayNames(uiLocale)
  if (!displayNames) {
    return undefined
  }

  try {
    const resolved = displayNames.of(code)
    if (resolved && resolved.toLowerCase() !== code.toLowerCase()) {
      return resolved
    }
  } catch {
    // Ignore unsupported subtags and fall back to explicit/native labels.
  }

  return undefined
}

export function normalizeLangCodeLookup(rawCode: string | undefined): LanguageItem | undefined {
  if (!rawCode) {
    return undefined
  }

  const normalized = rawCode.trim().replace(/_/g, "-")
  if (!normalized) {
    return undefined
  }

  const lower = normalized.toLowerCase()
  const exact = LANGUAGE_BY_LOWER_CODE.get(lower)
  if (exact) {
    return exact
  }

  const alias = LEGACY_LANG_ALIASES[lower]
  if (alias) {
    return LANGUAGE_BY_CODE.get(alias)
  }

  const base = lower.split("-")[0]
  const baseAlias = LEGACY_LANG_ALIASES[base]
  if (baseAlias) {
    return LANGUAGE_BY_CODE.get(baseAlias)
  }

  return LANGUAGE_BY_LOWER_CODE.get(base)
}

function mapToStandardLangCode(lang: string | undefined): string {
  return normalizeLangCodeLookup(lang)?.code || "zh-CN"
}

export function getEngineLangCode(code: string, engine: string): string {
  if (!code) {
    return ""
  }

  if (code === "auto" || code === "auto-detect") {
    return "auto"
  }

  if (!BUILTIN_ENGINE_KEYS.has(engine)) {
    return code
  }

  const lang = LANGUAGE_BY_CODE.get(code) || normalizeLangCodeLookup(code)
  if (!lang) {
    return code
  }

  return lang[engine as TranslateEngineType] || ""
}

export function isEngineLanguageSupported(code: string, engine: string): boolean {
  if (!code || code === "auto" || code === "auto-detect") {
    return true
  }

  if (!BUILTIN_ENGINE_KEYS.has(engine)) {
    return true
  }

  return Boolean(getEngineLangCode(code, engine))
}

export function getLangAbbr(code: string): string {
  const lang = LANGUAGE_BY_CODE.get(code) || normalizeLangCodeLookup(code)
  return lang?.abbr || code.toUpperCase()
}

export function getLangLabel(code: string): string {
  const lang = LANGUAGE_BY_CODE.get(code) || normalizeLangCodeLookup(code)
  return lang?.label || code
}

export function getLocalizedLangLabel(
  code: string,
  uiLanguage: string | undefined,
): string {
  const resolvedUi = resolveUiLocale(uiLanguage)
  const lang = LANGUAGE_BY_CODE.get(code) || normalizeLangCodeLookup(code)
  const canonicalCode = lang?.code || code

  if (resolvedUi === "zh-CN" || resolvedUi === "en") {
    const bucketKey = resolvedUi === "en" ? "en" : "zh"
    const explicit =
      LANGUAGE_LABELS[bucketKey]?.[canonicalCode] ||
      (bucketKey === "zh" ? lang?.zhLabel : lang?.enLabel)
    if (explicit) {
      return explicit
    }
  } else if (resolvedUi === "zh-TW" && canonicalCode === "zh-TW") {
    return "繁體中文"
  }

  const intlLabel = resolveDisplayName(canonicalCode, resolvedUi)
  if (intlLabel) {
    return intlLabel
  }

  return (
    LANGUAGE_LABELS.en?.[canonicalCode] ||
    lang?.enLabel ||
    getLangLabel(canonicalCode)
  )
}

export function getLanguageSearchText(code: string, uiLanguage?: string): string {
  const lang = LANGUAGE_BY_CODE.get(code) || normalizeLangCodeLookup(code)
  const canonicalCode = lang?.code || code
  const zhLabel = getLocalizedLangLabel(canonicalCode, "zh-CN")
  const enLabel = getLocalizedLangLabel(canonicalCode, "en")
  const currentLabel = uiLanguage ? getLocalizedLangLabel(canonicalCode, uiLanguage) : ""

  return [canonicalCode, lang?.abbr || "", lang?.label || "", zhLabel, enLabel, currentLabel]
    .filter(Boolean)
    .join(" ")
    .toLowerCase()
}

export function buildLanguageSelectOptions(
  uiLanguage: string | undefined,
  options?: {
    favorites?: string[]
    exclude?: string[]
    favoritesGroupLabel?: string
    otherGroupLabel?: string
  },
): LanguageSelectOption[] {
  const excludeSet = new Set(options?.exclude || [])
  const favoriteSet = new Set<string>()
  const favoriteItems: LanguageSelectOptionItem[] = []
  const regularItems: LanguageSelectOptionItem[] = []

  const toItem = (code: string): LanguageSelectOptionItem => ({
    value: code,
    label: getLocalizedLangLabel(code, uiLanguage),
    searchText: getLanguageSearchText(code, uiLanguage),
  })

  for (const favCode of options?.favorites || []) {
    if (excludeSet.has(favCode) || favoriteSet.has(favCode)) {
      continue
    }
    if (!LANGUAGE_BY_CODE.has(favCode)) {
      continue
    }
    favoriteSet.add(favCode)
    favoriteItems.push(toItem(favCode))
  }

  for (const lang of LANGUAGES) {
    if (excludeSet.has(lang.code) || favoriteSet.has(lang.code)) {
      continue
    }
    regularItems.push(toItem(lang.code))
  }

  if (favoriteItems.length > 0 && options?.favoritesGroupLabel && options?.otherGroupLabel) {
    return [
      {
        label: options.favoritesGroupLabel,
        options: favoriteItems,
      },
      {
        label: options.otherGroupLabel,
        options: regularItems,
      },
    ]
  }

  return [...favoriteItems, ...regularItems]
}

export function filterLanguageSelectOption(
  input: string,
  option?: { label?: unknown; value?: unknown; searchText?: string },
): boolean {
  const query = input.trim().toLowerCase()
  if (!query) {
    return true
  }

  if (option?.searchText?.includes(query)) {
    return true
  }

  const value = typeof option?.value === "string" ? option.value.toLowerCase() : ""
  const label = typeof option?.label === "string" ? option.label.toLowerCase() : ""
  return value.includes(query) || label.includes(query)
}

export function getBrowserLang() {
  return mapToStandardLangCode(navigator.language || "zh-CN")
}

export function mapUiLangToI18nKey(lang: string | undefined): UiLocaleCode {
  return resolveUiLocale(lang)
}

export function getTTSLang(code: string): string {
  const lang = LANGUAGE_BY_CODE.get(code) || normalizeLangCodeLookup(code)
  return lang?.tts || code
}
