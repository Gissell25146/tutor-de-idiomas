// Language registry. To add a language: create js/languages/<code>.js with the same
// shape as en.js, import it here and add it to LANGUAGES.
import en from './en.js';

export const LANGUAGES = [
  en,
  { code: 'fr', name: 'Francés', flag: '🇫🇷', speechLang: 'fr-FR', ready: false },
  { code: 'pt', name: 'Portugués', flag: '🇧🇷', speechLang: 'pt-BR', ready: false },
  { code: 'it', name: 'Italiano', flag: '🇮🇹', speechLang: 'it-IT', ready: false },
  { code: 'de', name: 'Alemán', flag: '🇩🇪', speechLang: 'de-DE', ready: false },
];

export function getLanguage(code) {
  return LANGUAGES.find(l => l.code === code && l.ready) || en;
}
