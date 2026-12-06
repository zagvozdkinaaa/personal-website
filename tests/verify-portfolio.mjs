#!/usr/bin/env node

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const readProjectFile = (file) =>
  readFileSync(new URL(file, root), "utf8");
const mainHtml = readProjectFile("index.html");
const notFoundHtml = readProjectFile("404.html");
const translationsSource = readProjectFile("js/translations.js");
const translationsUrl = `data:text/javascript;base64,${Buffer.from(translationsSource).toString("base64")}`;
const { translations } = await import(translationsUrl);
const languages = ["en", "ru", "kk"];
const staticOnly = process.argv.includes("--static-only");
const baseUrlArgument = process.argv.find((argument) =>
  argument.startsWith("--base-url="),
);
const baseUrl = new URL(
  baseUrlArgument?.slice("--base-url=".length) ??
    process.env.PORTFOLIO_BASE_URL ??
    "http://127.0.0.1:8765/",
);
if (!baseUrl.pathname.endsWith("/")) {
  baseUrl.pathname += "/";
}
baseUrl.search = "";
baseUrl.hash = "";

const results = [];

async function check(name, run) {
  try {
    await run();
    results.push({ name, status: "PASS" });
    console.log(`PASS ${name}`);
  } catch (error) {
    results.push({ name, status: "FAIL" });
    console.error(`FAIL ${name}\n  ${error.message}`);
  }
}

function translationShape(value) {
  if (value === null || typeof value !== "object") {
    return typeof value;
  }
  return Object.fromEntries(
    Object.keys(value)
      .sort()
      .map((key) => [key, translationShape(value[key])]),
  );
}

function getTranslation(language, key) {
  return key.split(".").reduce((value, part) => value?.[part], translations[language]);
}

function getHtmlTranslationKeys(html) {
  const textKeys = [...html.matchAll(/\bdata-i18n="([^"]+)"/g)]
    .map((match) => match[1]);
  const attributeKeys = [...html.matchAll(/\bdata-i18n-attr="([^"]+)"/g)]
    .flatMap((match) => match[1].split(","))
    .map((mapping) => mapping.trim().split(":")[1]);
  return [...textKeys, ...attributeKeys];
}

function getAnchors(html) {
  return [...html.matchAll(/<a\b[^>]*>/gi)].map(([tag]) => {
    const readAttribute = (name) =>
      tag.match(new RegExp(`\\b${name}="([^"]*)"`, "i"))?.[1] ?? "";
    return {
      href: readAttribute("href"),
      target: readAttribute("target"),
      rel: readAttribute("rel").split(/\s+/).filter(Boolean),
    };
  });
}

await check("translation dictionaries have matching structure", () => {
  assert.deepEqual(Object.keys(translations).sort(), [...languages].sort());
  const expectedShape = translationShape(translations.en);
  for (const language of languages.slice(1)) {
    assert.deepEqual(
      translationShape(translations[language]),
      expectedShape,
      `${language} dictionary structure differs from en`,
    );
  }
});

await check("all HTML text and attribute translation keys exist", () => {
  for (const [file, html] of [
    ["index.html", mainHtml],
    ["404.html", notFoundHtml],
  ]) {
    for (const key of getHtmlTranslationKeys(html)) {
      for (const language of languages) {
        assert.equal(
          typeof getTranslation(language, key),
          "string",
          `${file} references missing ${language}.${key}`,
        );
      }
    }
  }
});

await check("required language controls and page metadata hooks exist", () => {
  for (const language of languages) {
    assert.match(
      mainHtml,
      new RegExp(`data-language="${language}"`),
      `main page is missing ${language} language control`,
    );
    assert.match(
      notFoundHtml,
      new RegExp(`data-language="${language}"`),
      `404 page is missing ${language} language control`,
    );
    assert.equal(typeof translations[language].meta.title, "string");
    assert.equal(typeof translations[language].meta.description, "string");
    assert.equal(typeof translations[language].notFound.pageTitle, "string");
    assert.equal(typeof translations[language].notFound.description, "string");
  }
  assert.match(mainHtml, /<meta\s+charset="utf-8"/i);
  assert.match(notFoundHtml, /<meta\s+charset="utf-8"/i);
  assert.match(mainHtml, /data-i18n-attr="aria-label:accessibility\.openMenu"/);
  assert.match(notFoundHtml, /data-i18n-attr="aria-label:accessibility\.openMenu"/);
});

await check("external links are safe and contact destinations are approved", () => {
  for (const [file, html] of [
    ["index.html", mainHtml],
    ["404.html", notFoundHtml],
  ]) {
    for (const { href, target, rel } of getAnchors(html)) {
      if (/^(https?:|mailto:)/i.test(href)) {
        assert.equal(target, "_blank", `${file}: unsafe target for ${href}`);
        assert.ok(rel.includes("noopener"), `${file}: missing noopener for ${href}`);
        assert.ok(rel.includes("noreferrer"), `${file}: missing noreferrer for ${href}`);
      }
    }
  }
  assert.ok(mainHtml.includes('href="https://github.com/zagvozdkinaaa"'));
  assert.ok(mainHtml.includes('href="mailto:anastasia.zagvozdkina24@gmail.com"'));
});

await check("portfolio pages have valid local anchors and no forms or placeholders", () => {
  for (const [file, html] of [
    ["index.html", mainHtml],
    ["404.html", notFoundHtml],
  ]) {
    assert.doesNotMatch(html, /<form\b|<input\b/i, `${file} adds an input/form`);
    assert.doesNotMatch(html, /lorem ipsum|\bTBD\b|example\.com/i, `${file} has placeholder text`);
    for (const image of html.matchAll(/<img\b[^>]*>/gi)) {
      assert.match(image[0], /\balt="/i, `${file} has an image without alt text`);
    }
    for (const { href } of getAnchors(html)) {
      if (href.startsWith("#")) {
        const id = href.slice(1);
        assert.match(
          html,
          new RegExp(`\\bid="${id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"`),
          `${file} has a broken fragment link: ${href}`,
        );
      }
    }
  }
  assert.match(mainHtml, /id="education"/);
  assert.match(mainHtml, /id="coursework"/);
  assert.match(mainHtml, /id="projects"/);
  assert.match(mainHtml, /id="activities"/);
  assert.match(mainHtml, /id="plans"/);
  assert.match(mainHtml, /id="contact"/);
  assert.match(mainHtml, /privacy/i);
});

let playwright;
if (!staticOnly) {
  try {
    playwright = await import("playwright");
  } catch {
    console.error(
      "\nPlaywright is required for browser checks. Install it locally without saving a project dependency, then install Chromium:\n" +
        "  npm install --no-save --package-lock=false playwright\n" +
        "  npx playwright install chromium\n" +
        "Or run only the static checks with: node tests/verify-portfolio.mjs --static-only\n",
    );
    process.exitCode = 2;
  }
}

if (playwright) {
  let browser;
  try {
    browser = await playwright.chromium.launch({ headless: true });
  } catch (error) {
    console.error(
      `\nUnable to launch Playwright Chromium: ${error.message}\n` +
        "Install the browser with: npx playwright install chromium\n",
    );
    process.exitCode = 2;
  }

  if (browser) {
    const context = await browser.newContext();
    const page = await context.newPage();
    const pageErrors = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));

    await check("language switching updates content, metadata, aria state, and section position", async () => {
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.goto(new URL("?lang=en", baseUrl).href);
      await page.locator("#projects").scrollIntoViewIfNeeded();
      const startUrl = page.url();

      for (const language of ["kk", "ru", "en"]) {
        const sectionTopBefore = await page.locator("#projects").evaluate((element) =>
          element.getBoundingClientRect().top,
        );
        await page.locator(`[data-language="${language}"]`).click();
        await page.waitForFunction(
          (expectedLanguage) => document.documentElement.lang === expectedLanguage,
          language,
        );

        assert.equal(await page.locator("html").getAttribute("lang"), language);
        assert.equal(await page.title(), translations[language].meta.title);
        assert.equal(
          await page.locator('meta[name="description"]').getAttribute("content"),
          translations[language].meta.description,
        );
        assert.equal(
          await page.locator('[data-i18n="hero.summary"]').textContent(),
          translations[language].hero.summary,
        );
        assert.equal(
          await page.locator(`[data-language="${language}"]`).getAttribute("aria-pressed"),
          "true",
        );
        assert.equal(
          await page.locator('[data-language][aria-pressed="true"]').count(),
          1,
        );
        const sectionTopAfter = await page.locator("#projects").evaluate((element) =>
          element.getBoundingClientRect().top,
        );
        assert.ok(
          Math.abs(sectionTopAfter - sectionTopBefore) <= 2,
          `#projects moved from ${sectionTopBefore}px to ${sectionTopAfter}px in ${language}`,
        );
        assert.equal(page.url(), startUrl, "language switch navigated away from the current URL");
      }
    });

    await check("query, storage, and default language precedence is correct", async () => {
      await page.goto(new URL("/", baseUrl).href);
      await page.evaluate(() => localStorage.clear());
      await page.goto(new URL("/", baseUrl).href);
      assert.equal(await page.locator("html").getAttribute("lang"), "en");

      await page.evaluate(() => localStorage.setItem("preferred_lang", "ru"));
      await page.goto(new URL("?lang=kk", baseUrl).href);
      assert.equal(await page.locator("html").getAttribute("lang"), "kk");

      await page.goto(new URL("?lang=unsupported", baseUrl).href);
      assert.equal(await page.locator("html").getAttribute("lang"), "ru");

      await page.evaluate(() => localStorage.setItem("preferred_lang", "unsupported"));
      await page.goto(new URL("?lang=unsupported", baseUrl).href);
      assert.equal(await page.locator("html").getAttribute("lang"), "en");

      await page.locator('[data-language="kk"]').click();
      assert.equal(
        await page.evaluate(() => localStorage.getItem("preferred_lang")),
        "kk",
      );
    });

    await check("mobile and desktop viewports have no horizontal overflow", async () => {
      await page.goto(new URL("/", baseUrl).href);
      for (const viewport of [
        { width: 375, height: 812 },
        { width: 1280, height: 900 },
      ]) {
        await page.setViewportSize(viewport);
        const dimensions = await page.evaluate(() => ({
          clientWidth: document.documentElement.clientWidth,
          scrollWidth: document.documentElement.scrollWidth,
        }));
        assert.ok(
          dimensions.scrollWidth <= dimensions.clientWidth,
          `${viewport.width}px viewport overflows: ${JSON.stringify(dimensions)}`,
        );
      }
    });

    await check("mobile drawer closes on navigation and Escape restores focus", async () => {
      await page.setViewportSize({ width: 375, height: 812 });
      await page.goto(new URL("/", baseUrl).href);
      const toggle = page.locator(".menu-toggle");
      await toggle.click();
      assert.equal(await toggle.getAttribute("aria-expanded"), "true");
      await page.keyboard.press("Escape");
      assert.equal(await toggle.getAttribute("aria-expanded"), "false");
      assert.equal(await toggle.evaluate((element) => element === document.activeElement), true);

      await toggle.click();
      assert.equal(await toggle.getAttribute("aria-expanded"), "true");
      await page.locator('.nav-links a[href="#education"]').click();
      assert.equal(await toggle.getAttribute("aria-expanded"), "false");
      assert.equal(new URL(page.url()).hash, "#education");
    });

    await check("404 page localizes metadata and returns to the portfolio", async () => {
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.goto(new URL("404.html?lang=kk", baseUrl).href);
      assert.equal(await page.locator("html").getAttribute("lang"), "kk");
      assert.equal(await page.title(), translations.kk.notFound.pageTitle);
      assert.equal(
        await page.locator('meta[name="description"]').getAttribute("content"),
        translations.kk.notFound.description,
      );
      assert.equal(
        await page.locator('[data-i18n="notFound.message"]').textContent(),
        translations.kk.notFound.message,
      );
      await page.locator(".button-link").click();
      assert.ok(new URL(page.url()).pathname.endsWith("/index.html"));
      assert.equal(await page.locator("html").getAttribute("lang"), "kk");
    });

    await check("browser sees only safe external links and no uncaught page errors", async () => {
      await page.goto(new URL("/", baseUrl).href);
      const links = await page.locator("a[href^='https://'], a[href^='mailto:']").evaluateAll((anchors) =>
        anchors.map((anchor) => ({
          href: anchor.getAttribute("href"),
          target: anchor.getAttribute("target"),
          rel: anchor.rel.split(/\s+/),
        })),
      );
      assert.ok(links.length >= 2, "expected approved contact links");
      for (const link of links) {
        assert.equal(link.target, "_blank", `unsafe target: ${link.href}`);
        assert.ok(link.rel.includes("noopener"), `missing noopener: ${link.href}`);
        assert.ok(link.rel.includes("noreferrer"), `missing noreferrer: ${link.href}`);
      }
      assert.deepEqual(pageErrors, [], `uncaught page errors: ${pageErrors.join("; ")}`);
    });

    await context.close();
    await browser.close();
  }
}

const passed = results.filter(({ status }) => status === "PASS").length;
const failed = results.filter(({ status }) => status === "FAIL").length;
console.log(`\n${passed} passed, ${failed} failed.`);
if (failed > 0) {
  process.exitCode = 1;
}
if (staticOnly) {
  console.log("Browser checks were explicitly skipped (--static-only).");
} else if (!playwright) {
  console.log("Browser checks were not run because Playwright is unavailable.");
}
