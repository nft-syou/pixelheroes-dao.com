/**
 * extract-extra-pages.mjs
 *
 * Reads _archive/pages/<dir>/index.html for each "hidden" page that was not
 * in the sitemap and emits a committed .astro file under src/pages/.
 *
 * Run once (or after _archive updates):
 *   node scripts/extract-extra-pages.mjs
 */

import { parse } from "node-html-parser";
import { readFileSync, writeFileSync, mkdirSync } from "fs";
import { dirname, join, resolve } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, "..");
const ARCHIVE = join(ROOT, "_archive", "pages");
const PAGES_DIR = join(ROOT, "src", "pages");

// -----------------------------------------------------------------------
// Page manifest: [archiveSubPath, outputRoute]
// archiveSubPath  → file read from  _archive/pages/<archiveSubPath>/index.html
// outputRoute     → written to       src/pages/<outputRoute>.astro
// -----------------------------------------------------------------------
const PAGES = [
  // Multi-page post continuations
  ["1st_fanart/2",        "1st_fanart/2"],
  ["1st_fanart/3",        "1st_fanart/3"],
  ["1st_fanart/4",        "1st_fanart/4"],
  ["general-election1/2", "general-election1/2"],
  ["kitasin-ehon/2",      "kitasin-ehon/2"],
  ["kitasin-ehon/3",      "kitasin-ehon/3"],
  ["kitasin-ehon/4",      "kitasin-ehon/4"],
  ["pcnh-picturebook/2",  "pcnh-picturebook/2"],
  ["pcnh-picturebook/3",  "pcnh-picturebook/3"],
  ["pcnh-picturebook/4",  "pcnh-picturebook/4"],
  ["pcnh-picturebook/5",  "pcnh-picturebook/5"],
  ["pcnh-picturebook/6",  "pcnh-picturebook/6"],
  ["phx-picturebook/2",   "phx-picturebook/2"],
  ["phx-picturebook/3",   "phx-picturebook/3"],
  ["phx-picturebook/4",   "phx-picturebook/4"],
  ["phx-picturebook/5",   "phx-picturebook/5"],
  ["phx-picturebook/6",   "phx-picturebook/6"],
  ["road-map/2",          "road-map/2"],
  // Standalone hidden pages
  ["home",                "home"],
  ["lp/pcnh",             "lp/pcnh"],
  ["lp/pikuchen",         "lp/pikuchen"],
];

// Special canonical override for /home/ → point at real front page
const CANONICAL_OVERRIDES = {
  home: "https://www.pixelheroes-dao.com/",
};

// -----------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------

/**
 * Given an output route like "lp/pcnh" or "1st_fanart/2", compute the
 * relative import path to BaseLayout.
 *   "home"         → ../layouts/BaseLayout.astro   (depth 0 → 1 level up)
 *   "lp/pcnh"      → ../../layouts/BaseLayout.astro (depth 1 → 2 levels up)
 *   "1st_fanart/2" → ../../layouts/BaseLayout.astro (depth 1 → 2 levels up)
 */
function baseLayoutImport(outputRoute) {
  const depth = outputRoute.split("/").length; // "home"=1, "lp/pcnh"=2
  const ups = "../".repeat(depth);
  return `${ups}layouts/BaseLayout.astro`;
}

/**
 * De-lazyload: replace data-src/data-srcset with src/srcset on img, source, and video.
 */
function deLazyload(mainEl) {
  // img: handle both data-src (src) and data-srcset (srcset)
  for (const img of mainEl.querySelectorAll("img")) {
    const dataSrc = img.getAttribute("data-src");
    const dataSrcset = img.getAttribute("data-srcset");
    if (dataSrc) {
      img.setAttribute("src", dataSrc);
      img.removeAttribute("data-src");
    }
    if (dataSrcset) {
      img.setAttribute("srcset", dataSrcset);
      img.removeAttribute("data-srcset");
    }
  }
  // source: handle data-srcset
  for (const source of mainEl.querySelectorAll("source")) {
    const dataSrcset = source.getAttribute("data-srcset");
    if (dataSrcset) {
      source.setAttribute("srcset", dataSrcset);
      source.removeAttribute("data-srcset");
    }
  }
  // video: SWELL also lazyloads <video src="data:..." data-src="REAL">
  for (const video of mainEl.querySelectorAll("video")) {
    const dataSrc = video.getAttribute("data-src");
    if (dataSrc) {
      video.setAttribute("src", dataSrc);
      video.removeAttribute("data-src");
    }
  }
}

/**
 * Strip known chrome elements from mainEl (in-place).
 * DO NOT remove .p-postList / .p-postListWrap (those are page content).
 * KEEP .page-links pagination nav.
 */
function stripChrome(mainEl) {
  const REMOVE_SELECTORS = [
    ".p-toc",          // Table of contents
    ".c-postShare",    // Share buttons
    "#comments",       // Comment form
    ".c-comments",     // Comment section
  ];
  for (const sel of REMOVE_SELECTORS) {
    for (const el of mainEl.querySelectorAll(sel)) {
      el.remove();
    }
  }
}

/**
 * Rewrite absolute URLs pointing at the site's own domain to root-relative.
 * Only rewrites https://www.pixelheroes-dao.com — leaves other domains alone.
 */
function rewriteUrls(html) {
  return html.replace(/https:\/\/www\.pixelheroes-dao\.com/g, "");
}

// -----------------------------------------------------------------------
// Main
// -----------------------------------------------------------------------

let written = 0;
let errors = 0;

for (const [archiveSubPath, outputRoute] of PAGES) {
  const archiveFile = join(ARCHIVE, archiveSubPath, "index.html");

  // Read archived HTML
  let rawHtml;
  try {
    rawHtml = readFileSync(archiveFile, "utf8");
  } catch (err) {
    console.error(`ERROR reading ${archiveFile}: ${err.message}`);
    errors++;
    continue;
  }

  // Parse
  const root = parse(rawHtml);

  // --- Extract <head> metadata ---
  const titleEl = root.querySelector("title");
  const title = titleEl ? titleEl.text.trim() : "";

  const descEl = root.querySelector('meta[name="description"]');
  const description = descEl ? (descEl.getAttribute("content") || "") : "";

  const canonicalEl = root.querySelector('link[rel="canonical"]');
  let canonical = canonicalEl ? (canonicalEl.getAttribute("href") || "") : "";
  // Apply override if specified
  if (CANONICAL_OVERRIDES[outputRoute] !== undefined) {
    canonical = CANONICAL_OVERRIDES[outputRoute];
  }

  const ogImageEl = root.querySelector('meta[property="og:image"]');
  const ogImage = ogImageEl ? (ogImageEl.getAttribute("content") || "") : "";

  // --- Find main content element ---
  // Primary: <main id="main_content"> (standard SWELL pages)
  // Fallback: <main> (LP pages use <main class="lp-content__inner"> without an id)
  let mainEl = root.querySelector("#main_content");
  if (!mainEl) {
    mainEl = root.querySelector("main");
  }
  if (!mainEl) {
    console.error(`ERROR: NO #main_content or <main> in ${archiveFile}`);
    errors++;
    continue;
  }

  const mainClass = mainEl.getAttribute("class") || "l-mainContent";

  // --- Process content ---
  deLazyload(mainEl);
  stripChrome(mainEl);

  let innerHTML = mainEl.innerHTML;
  innerHTML = rewriteUrls(innerHTML);

  // --- Compute output path ---
  const outputFile = join(PAGES_DIR, `${outputRoute}.astro`);
  const outputDir = dirname(outputFile);
  mkdirSync(outputDir, { recursive: true });

  const layoutImport = baseLayoutImport(outputRoute);

  // --- Emit .astro file ---
  // Use JSON.stringify to safely embed strings (handles backticks, quotes, newlines).
  const astroContent = `---
import BaseLayout from "${layoutImport}";
const raw = ${JSON.stringify(innerHTML)};
---
<BaseLayout title=${JSON.stringify(title)} description=${JSON.stringify(description)} canonical=${JSON.stringify(canonical)} ogImage=${JSON.stringify(ogImage)} mainClass=${JSON.stringify(mainClass)}>
  <div set:html={raw} />
</BaseLayout>
`;

  try {
    writeFileSync(outputFile, astroContent, "utf8");
    console.log(`OK  ${outputRoute}  →  ${outputFile.replace(ROOT, "")}`);
    written++;
  } catch (err) {
    console.error(`ERROR writing ${outputFile}: ${err.message}`);
    errors++;
  }
}

console.log(`\nDone. Written: ${written}, Errors: ${errors}`);
if (errors > 0) {
  process.exit(1);
}
