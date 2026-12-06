# Anastassiya Zagvozdkina — Personal Portfolio

A lightweight, trilingual personal portfolio built with semantic HTML, CSS, and browser-native JavaScript modules. It is designed for static HTTPS hosting and does not require a build step, backend, database, or third-party assets.

## Features

- English, Russian, and Kazakh content, including translated page metadata.
- Language selection via the sticky header, `?lang=kk|ru|en`, and the saved `preferred_lang` browser preference.
- Responsive layouts, keyboard-visible focus, reduced-motion support, and an accessible mobile navigation toggle.
- Portfolio sections for education, coursework, projects, activities, plans, contact, and a translated not-found page.
- Visitor privacy: no analytics, cookies, forms, or personal visitor data collection.

## Project structure

```text
index.html
404.html
css/
  styles.css
js/
  app.js
  translations.js
README.md
AGENTS.md
```

`index.html` and `404.html` define the semantic page structure and translation hooks. `js/translations.js` holds all localized strings. `js/app.js` applies translations, updates language state and metadata, and manages the mobile navigation. `css/styles.css` contains layout, responsive rules, and accessibility styles.

## Local preview

Browser ES modules should be served over HTTP rather than opened directly as a `file://` URL. From the project directory, run:

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000/`. To test a language override, use `http://localhost:8000/?lang=kk`, `?lang=ru`, or `?lang=en`. Stop the local server with Ctrl+C.

## Automated verification

The dependency-free static checks run with Node.js. The browser checks additionally require Playwright and its Chromium browser; Playwright is optional and is not part of the site runtime.

```sh
# Terminal 1: serve the project
python3 -m http.server 8765 --bind 127.0.0.1

# Terminal 2: from the project directory
node tests/verify-portfolio.mjs
```

If Playwright is not already installed, install it locally without adding it to the project manifest, then install Chromium:

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
node tests/verify-portfolio.mjs
```

To run only the dependency-free checks:

```sh
node tests/verify-portfolio.mjs --static-only
```

To preserve terminal output as a test-evidence file on macOS/Linux:

```sh
node tests/verify-portfolio.mjs 2>&1 | tee task-06-test-output.txt
```

The automated checks do not verify live InfinityFree HTTPS/TLS, actual deployment configuration, cross-browser visual quality, or peer user testing. Complete those checks separately and record their real results.

## InfinityFree static deployment

1. Keep the required filenames and `css/` and `js/` folders unchanged.
2. Connect to the InfinityFree hosting account using its file manager or FTP access.
3. Upload `index.html`, `404.html`, `README.md`, `AGENTS.md`, `css/styles.css`, and both JavaScript files into the account's `htdocs/` directory, preserving folder names.
4. Ensure the domain is configured for HTTPS, then visit the site's HTTPS URL and verify language switching, navigation, and the 404 page.

The site uses relative asset paths and has no server-side setup. `localStorage` is browser-local and specific to the site's origin.

## Fonts and icons

No third-party fonts, icon sets, or external image assets are used. Typography relies on the operating system's system font stack; the menu icon is drawn in CSS. There are therefore no third-party font or icon licenses to attribute.
