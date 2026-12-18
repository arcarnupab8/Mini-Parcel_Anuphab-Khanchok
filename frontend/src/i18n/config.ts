import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "./locales/en/translation.json";
import th from "./locales/th/translation.json";

const savedLanguage = window.localStorage.getItem("fakduai-language");
const initialLanguage =
  savedLanguage === "en" || savedLanguage === "th" ? savedLanguage : "th";

void i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    th: { translation: th },
  },
  lng: initialLanguage,
  fallbackLng: "th",
  interpolation: { escapeValue: false },
});

i18n.on("languageChanged", (language) => {
  const supportedLanguage = language === "en" ? "en" : "th";
  window.localStorage.setItem("fakduai-language", supportedLanguage);
  document.documentElement.lang = supportedLanguage;
});

document.documentElement.lang = initialLanguage;

export default i18n;
