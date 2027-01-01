import i18next from "i18next";
import { initReactI18next } from "react-i18next";
import de from "../../locales/de/translation.json";
import en from "../../locales/en/translation.json";
import fr from "../../locales/fr/translation.json";
import it from "../../locales/it/translation.json";

// Empty values (untranslated keys) fall back to English.
// eslint-disable-next-line import/no-named-as-default-member -- `use` on the default instance, not the named export
i18next.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    de: { translation: de },
    fr: { translation: fr },
    it: { translation: it },
  },
  lng: "en",
  fallbackLng: "en",
  returnEmptyString: false,
  interpolation: { escapeValue: false },
});

export default i18next;
