import { LANGUAGES, UI_PACKS } from './packs';
import type { LanguageCode, LanguageMeta, UiStrings } from './types';

export { LANGUAGES };
export type { LanguageCode, LanguageMeta, UiStrings };

const STORAGE_KEY = 'study_quest_lang';
const VALID_CODES = new Set<LanguageCode>(LANGUAGES.map(l => l.code));

function detectInitialLanguage(): LanguageCode {
  try {
    const saved = localStorage.getItem(STORAGE_KEY) as LanguageCode | null;
    if (saved && VALID_CODES.has(saved)) return saved;
  } catch {}
  const nav = (navigator.language || 'en').toLowerCase().split('-')[0] as LanguageCode;
  return VALID_CODES.has(nav) ? nav : 'en';
}

let currentLang: LanguageCode = detectInitialLanguage();
const listeners = new Set<(lang: LanguageCode) => void>();

export function getLanguage(): LanguageCode {
  return currentLang;
}

export function getLanguageMeta(code: LanguageCode = currentLang): LanguageMeta {
  return LANGUAGES.find(l => l.code === code) ?? LANGUAGES[0];
}

export function setLanguage(code: LanguageCode) {
  if (!VALID_CODES.has(code)) return;
  currentLang = code;
  try {
    localStorage.setItem(STORAGE_KEY, code);
  } catch {}
  const meta = getLanguageMeta(code);
  document.documentElement.lang = code;
  document.documentElement.dir = meta.dir;
  for (const listener of listeners) listener(code);
}

export function onLanguageChange(listener: (lang: LanguageCode) => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function t<K extends keyof UiStrings>(key: K, vars?: Record<string, string | number>): string {
  let text = UI_PACKS[currentLang][key] ?? UI_PACKS.en[key];
  if (vars) {
    for (const [name, value] of Object.entries(vars)) {
      text = text.replaceAll(`{${name}}`, String(value));
    }
  }
  return text;
}
