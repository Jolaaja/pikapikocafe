import type { Language } from "./home-copy";

const languageStorageKey = "pika-piko-language";

export function readLanguagePreference(): Language {
  if (typeof window === "undefined") return "id";

  try {
    return window.localStorage.getItem(languageStorageKey) === "en" ? "en" : "id";
  } catch {
    return "id";
  }
}

export function saveLanguagePreference(language: Language) {
  try {
    window.localStorage.setItem(languageStorageKey, language);
  } catch {
    // Keep language switching available when browser storage is disabled.
  }
}
