import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import fr from './fr.js';
import en from './en.js';
import ar from './ar.js';

export const LANGUAGES = [
  { code: 'fr', label: 'Français', short: 'FR', dir: 'ltr', locale: 'fr-FR' },
  { code: 'en', label: 'English', short: 'EN', dir: 'ltr', locale: 'en-GB' },
  { code: 'ar', label: 'العربية', short: 'ع', dir: 'rtl', locale: 'ar-MA' },
];
const DICTS = { fr, en, ar };
const STORAGE_KEY = 'wattwise_lang';

function initialLang() {
  // Français par défaut (langue principale du projet) ; le choix de l'utilisateur est mémorisé.
  const saved = localStorage.getItem(STORAGE_KEY);
  return DICTS[saved] ? saved : 'fr';
}

// État courant accessible hors de React (client API, fonctions de formatage).
let current = initialLang();
export const getLang = () => current;
export const getLocale = () => LANGUAGES.find((l) => l.code === current).locale;

/** Traduit une clé ; `{x}` est remplacé par params.x. Repli sur le français. */
export function translate(key, params) {
  const msg = DICTS[current][key] ?? DICTS.fr[key] ?? key;
  if (!params) return msg;
  return msg.replace(/\{(\w+)\}/g, (_, k) => (params[k] ?? `{${k}}`));
}

function applyToDocument(lang) {
  const meta = LANGUAGES.find((l) => l.code === lang);
  document.documentElement.lang = lang;
  document.documentElement.dir = meta.dir;
}
applyToDocument(current);

const I18nContext = createContext(null);

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(current);

  const setLang = useCallback((code) => {
    if (!DICTS[code]) return;
    current = code;
    localStorage.setItem(STORAGE_KEY, code);
    applyToDocument(code);
    setLangState(code);
  }, []);

  useEffect(() => applyToDocument(lang), [lang]);

  const value = useMemo(
    () => ({ lang, setLang, t: translate, dir: LANGUAGES.find((l) => l.code === lang).dir }),
    // `lang` dans les dépendances : un changement de langue re-rend tous les consommateurs.
    [lang, setLang],
  );
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  return useContext(I18nContext);
}

/** Sélecteur de langue compact. */
export function LanguageSwitcher({ className = '' }) {
  const { lang, setLang, t } = useI18n();
  return (
    <div className={`lang-switch ${className}`} role="radiogroup" aria-label={t('lang.choose')}>
      {LANGUAGES.map((l) => (
        <button
          key={l.code}
          type="button"
          role="radio"
          aria-checked={lang === l.code}
          className={lang === l.code ? 'active' : ''}
          onClick={() => setLang(l.code)}
          title={l.label}
          lang={l.code}
        >
          {l.short}
        </button>
      ))}
    </div>
  );
}
