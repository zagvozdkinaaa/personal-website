# Engineering instructions

## Project scope

Maintain a trilingual, privacy-conscious personal portfolio for static HTTPS hosting. This repository is plain HTML, CSS, and browser-native JavaScript. Do not add a backend, database, authentication, analytics, external assets, build pipeline, or dependency unless the project requirements explicitly change.

## Commands

- Preview locally: `python3 -m http.server 8000`; open `http://localhost:8000/`.
- There is no package manager, build command, or test runner. For changes, verify the affected page manually at a narrow mobile width and a desktop width, check the browser console, and confirm the three language states.

## Coding conventions

- Keep static text in `js/translations.js`; reference it from HTML using `data-i18n` or `data-i18n-attr`.
- Keep dictionaries complete and structurally parallel for `en`, `ru`, and `kk`. Add new interface strings in all three languages.
- Use semantic HTML, native controls, responsive CSS, and browser-native JavaScript modules. Prefer small functions and explicit supported-language checks.
- Preserve language resolution order: valid `?lang=` query parameter, then valid `preferred_lang` localStorage value, then English.
- Preserve the current URL and scroll position when switching languages. Keep the language control available from the sticky header.
- Use UTF-8 and retain Kazakh-specific Cyrillic glyphs. Respect reduced-motion preferences and visible keyboard focus.
- Avoid unnecessary dependencies, fabricated claims, placeholder copy, and unrelated changes.

## Privacy and external links

- Never add home addresses, phone numbers, personal IDs, grades/GPA, credentials, API keys, or third-party personal data or photos.
- The only visitor-side persistence is `localStorage` key `preferred_lang`, containing `kk`, `ru`, or `en`. Do not add analytics, cookies, tracking pixels, forms, or network collection.
- Every external hyperlink must use `target="_blank"` and `rel="noopener noreferrer"`. Use only verified destinations and provided facts.

## Acceptance criteria

### Functional requirements

- **FR-01:** The portfolio contains semantic home, education, coursework, projects, activities, plans, contact, and footer regions.
- **FR-02:** The complete interface, content, metadata, accessible labels, and available text attributes are localized in Kazakh, Russian, and English.
- **FR-03:** Language changes update content and `<html lang>` in place without navigating or resetting scroll position.
- **FR-04:** Language resolution honors a supported `?lang=` value, then supported `preferred_lang`, then English; user selection persists the supported preference.
- **FR-05:** The 404 page explains the missing page in all three languages and links to the portfolio home page.
- **FR-06:** The mobile menu has an accessible toggle state, is keyboard-operable, and closes on navigation or Escape.
- **FR-07:** Contact details are limited to the approved GitHub profile and email address.
- **FR-08:** Local preview and static `htdocs/` hosting work without a build or server-side component.

### Non-functional requirements

- **NFR-01:** Pages use valid UTF-8 and display Kazakh extended Cyrillic characters correctly.
- **NFR-02:** Layout adapts to 375px mobile and 1280px-or-wider desktop viewports without horizontal overflow.
- **NFR-03:** Landmarks, keyboard navigation, visible `:focus-visible` styles, and accessible control names are maintained.
- **NFR-04:** Color contrast remains readable, and interaction/motion respects reduced-motion preferences.
- **NFR-05:** The site remains a small, dependency-free static client-side project.
- **NFR-06:** No placeholder Latin copy, fabricated facts, broken links, secrets, or disallowed personal data are introduced.
- **NFR-07:** External links include `target="_blank"` and `rel="noopener noreferrer"`; visitor data is not collected.
