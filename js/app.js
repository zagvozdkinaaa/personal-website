import { translations } from "./translations.js";

const supportedLanguages = ["kk", "ru", "en"];
const languageStorageKey = "preferred_lang";
const languageButtons = document.querySelectorAll("[data-language]");
const menuToggle = document.querySelector(".menu-toggle");
const navigation = document.querySelector(".primary-navigation");

function isSupportedLanguage(language) {
  return supportedLanguages.includes(language);
}

function getStoredLanguage() {
  try {
    const storedLanguage = window.localStorage.getItem(languageStorageKey);
    return isSupportedLanguage(storedLanguage) ? storedLanguage : null;
  } catch (error) {
    console.warn("Unable to read the saved display language.", error);
    return null;
  }
}

function resolveLanguage() {
  const queryLanguage = new URLSearchParams(window.location.search).get("lang");
  if (isSupportedLanguage(queryLanguage)) {
    return queryLanguage;
  }
  return getStoredLanguage() ?? "en";
}

function getTranslation(language, key) {
  return key.split(".").reduce((value, part) => value?.[part], translations[language]);
}

function updateText(language) {
  document.querySelectorAll("[data-i18n]").forEach((element) => {
    const translation = getTranslation(language, element.dataset.i18n);
    if (typeof translation === "string") {
      element.textContent = translation;
    }
  });

  document.querySelectorAll("[data-i18n-attr]").forEach((element) => {
    element.dataset.i18nAttr.split(",").forEach((attributeMapping) => {
      const [attribute, key] = attributeMapping.trim().split(":");
      const translation = getTranslation(language, key);
      if (attribute && typeof translation === "string") {
        element.setAttribute(attribute, translation);
      }
    });
  });

  document.documentElement.lang = language;
  const isNotFoundPage = document.querySelector("main.not-found") !== null;
  document.title = isNotFoundPage ? translations[language].notFound.pageTitle : translations[language].meta.title;
  const descriptionKey = isNotFoundPage ? "notFound.description" : "meta.description";
  document.querySelector('meta[name="description"]')?.setAttribute("content", getTranslation(language, descriptionKey));
  if (menuToggle && navigation) {
    const menuState = navigation.classList.contains("is-open") ? "closeMenu" : "openMenu";
    menuToggle.setAttribute("aria-label", translations[language].accessibility[menuState]);
  }

  languageButtons.forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.language === language));
  });
}

function getScrollAnchor() {
  const headerBottom = document.querySelector(".site-header")?.getBoundingClientRect().bottom ?? 0;
  const anchorLine = headerBottom + 16;
  const sections = [...document.querySelectorAll("main section")];
  const visibleSection = sections.find((section) => {
    const bounds = section.getBoundingClientRect();
    return bounds.top <= anchorLine && bounds.bottom > anchorLine;
  });
  const nextSection = sections.find((section) => section.getBoundingClientRect().top > anchorLine);
  const element = visibleSection ?? nextSection;
  return element ? { element, top: element.getBoundingClientRect().top } : null;
}

function setLanguage(language, persist = true) {
  if (!isSupportedLanguage(language)) {
    return;
  }
  const scrollAnchor = persist ? getScrollAnchor() : null;
  updateText(language);
  if (persist) {
    try {
      window.localStorage.setItem(languageStorageKey, language);
    } catch (error) {
      console.warn("Unable to save the preferred display language.", error);
    }
  }
  if (scrollAnchor?.element.isConnected) {
    const offsetChange = scrollAnchor.element.getBoundingClientRect().top - scrollAnchor.top;
    if (Math.abs(offsetChange) > 0.5) {
      window.scrollBy({ top: offsetChange, behavior: "instant" });
    }
  }
}

function setMenuOpen(isOpen) {
  if (!menuToggle || !navigation) {
    return;
  }
  menuToggle.setAttribute("aria-expanded", String(isOpen));
  const language = document.documentElement.lang;
  menuToggle.setAttribute("aria-label", translations[language].accessibility[isOpen ? "closeMenu" : "openMenu"]);
  navigation.classList.toggle("is-open", isOpen);
}

languageButtons.forEach((button) => {
  button.addEventListener("click", () => setLanguage(button.dataset.language));
});

menuToggle?.addEventListener("click", () => {
  setMenuOpen(menuToggle.getAttribute("aria-expanded") !== "true");
});

navigation?.addEventListener("click", (event) => {
  if (event.target instanceof Element && event.target.closest("a")) {
    setMenuOpen(false);
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menuToggle?.getAttribute("aria-expanded") === "true") {
    setMenuOpen(false);
    menuToggle.focus();
  }
});

setLanguage(resolveLanguage(), false);
