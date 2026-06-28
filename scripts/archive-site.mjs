// scripts/archive-site.mjs
// 現行 WordPress サイトを丸ごと取得して _archive/ に保存する。
// Node 22 のグローバル fetch のみ使用（追加依存なし）。
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

const ORIGIN = "https://www.pixelheroes-dao.com";
const OUT = "_archive";

const PAGES = [
  "/", "/dao-work/", "/road-map/", "/faq/", "/derived-work/",
  "/ph-link/", "/external-lins/", "/kijiitiran/", "/sitemap/", "/contact/",
];
const POSTS = [
  "pcnh-returns","pixel-heroes-game3","phxname02","fin2ndgame","2ndcoremember",
  "game-tournament2nd","battleheroes","1st_fanart","dao-vote","phx-name",
  "phvillains-start","nft-color7-9-10","pcnh-picturebook","phx-picturebook",
  "pixel-heroes-picturebook","ph-dao-sticker","roles","pcnh-sale-info",
  "2022-1st-dao-mvp","phninja","hero-general-election","general-election1","kitasin-ehon",
].map((s) => `/${s}/`);

const urlToFile = (pathname) => {
  const clean = pathname.replace(/^\/+|\/+$/g, "");
  return join(OUT, "pages", clean || "index", "index.html");
};

const assetSet = new Set();
const ASSET_RE = /(?:href|src|content)=["']([^"']+\.(?:css|js|png|jpe?g|gif|webp|svg|ico|pdf|woff2?|ttf))(?:\?[^"']*)?["']/gi;

async function save(path, data) {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, data);
}

async function fetchText(url) {
  const res = await fetch(url, { redirect: "follow" });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.text();
}

for (const p of [...PAGES, ...POSTS]) {
  try {
    const html = await fetchText(ORIGIN + p);
    await save(urlToFile(p), html);
    console.log("page  ok:", p);
    let m;
    while ((m = ASSET_RE.exec(html))) {
      let a = m[1];
      if (a.startsWith("//")) a = "https:" + a;
      if (a.startsWith("http") && !a.includes("pixelheroes-dao.com")) continue;
      const abs = a.startsWith("http") ? a : ORIGIN + (a.startsWith("/") ? a : "/" + a);
      assetSet.add(abs);
    }
  } catch (e) {
    console.error("page ERR:", p, e.message);
  }
}

for (const url of assetSet) {
  try {
    const res = await fetch(url, { redirect: "follow" });
    if (!res.ok) throw new Error(`${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    const rel = new URL(url).pathname.replace(/^\/+/, "");
    await save(join(OUT, "assets", rel), buf);
    console.log("asset ok:", rel);
  } catch (e) {
    console.error("asset ERR:", url, e.message);
  }
}

console.log(`\nDone. pages=${PAGES.length + POSTS.length} assets=${assetSet.size}`);
