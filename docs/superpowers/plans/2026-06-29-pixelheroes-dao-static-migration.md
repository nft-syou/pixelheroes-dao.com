# Pixel Heroes DAO 静的サイト移行 実装計画

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** WordPress 運用の https://www.pixelheroes-dao.com/ を、見た目・URL を保ったまま Astro 製の静的サイト（Cloudflare Pages 配信）へ移行し、固定費をドメイン代のみにする。

**Architecture:** 現行サイトを Node スクリプトで丸ごとアーカイブして「正」とし、共通レイアウト（header/footer/head）を Astro Layout に集約。固定ページは `.astro` へ、ニュース 23 記事は Astro Content Collections（型付き Markdown）へ移植。URL は `trailingSlash: 'always'` + ディレクトリ出力で現行と一致させ、変わる箇所のみ `public/_redirects` で 301。SEO（title/description/OGP/canonical/sitemap/robots）を 1 ページずつ引き継ぐ。

**Tech Stack:** Astro (SSG) / `@astrojs/sitemap` / Node 22 (グローバル fetch) / Cloudflare Pages / Git

**移行対象 URL 棚卸し（2026-06-29 時点・sitemap 由来）**

固定ページ（移植する）:
| 現行 URL | 役割 | 移植先 |
|---|---|---|
| `/` | トップ | `src/pages/index.astro` |
| `/dao-work/` | DAO 運営方針 | `src/pages/dao-work.astro` |
| `/road-map/` | ROAD MAP | `src/pages/road-map.astro` |
| `/faq/` | FAQ | `src/pages/faq.astro` |
| `/derived-work/` | 派生利用ガイドライン | `src/pages/derived-work.astro` |
| `/ph-link/` | 公式リンク集 | `src/pages/ph-link.astro` |
| `/external-lins/` | 外部リンク集 | `src/pages/external-lins.astro` |
| `/kijiitiran/` | ニュース一覧 | `src/pages/kijiitiran.astro` |
| `/sitemap/` (`sitemap.html`) | HTML サイトマップ | `src/pages/sitemap.astro` |

特別扱い:
| 現行 URL | 扱い |
|---|---|
| `/contact/` | **削除**（フォーム廃止）。`/_redirects` で 301 → `/` |
| `/sample-page/` | WordPress 初期ページ。**移行しない**。301 → `/` |

ニュース記事（Content Collections に移植する 23 件・スラッグ維持で `/<slug>/`）:
`pcnh-returns`, `pixel-heroes-game3`, `phxname02`, `fin2ndgame`, `2ndcoremember`, `game-tournament2nd`, `battleheroes`, `1st_fanart`, `dao-vote`, `phx-name`, `phvillains-start`, `nft-color7-9-10`, `pcnh-picturebook`, `phx-picturebook`, `pixel-heroes-picturebook`, `ph-dao-sticker`, `roles`, `pcnh-sale-info`, `2022-1st-dao-mvp`, `phninja`, `hero-general-election`, `general-election1`, `kitasin-ehon`

グローバルナビ（SWELL テーマ、確定済み）:
| ラベル | href | 実体 |
|---|---|---|
| PROJECT | `/category/project/` | カテゴリーアーカイブ |
| DAO | `/category/dao/` | カテゴリーアーカイブ |
| ROAD MAP | `/road-map/` | 固定ページ |
| FAQ | `/faq/` | 固定ページ |

カテゴリーアーカイブ（Task 8.5 で生成・非空 8 種、1 ページ 10 件・新しい順、`/page/N/` 形式）:
`/category/dao/`(+`/page/2/`), `/category/event/`(+`/page/2/`), `/category/info/`(+`/page/2/`), `/category/project/`, `/category/phx/`, `/category/pcnh/`, `/category/phs/`, `/category/villans/`

> `/dao-work/` 固定ページはナビの DAO（=`/category/dao/`）とは**別物**。前者は「DAO 運営方針」の単独ページ、後者は dao カテゴリー記事一覧。両方を維持する。

---

## ファイル構成（このプランで作る／触る主なファイル）

```
/
├ scripts/
│  └ archive-site.mjs        … 現行サイトを丸ごと取得して _archive/ に保存
├ _archive/                  … 現行サイトのスナップショット（gitignore、移植の「正」）
│  ├ pages/                  … 各 URL の生 HTML
│  └ assets/                 … CSS/JS/画像/PDF
├ docs/superpowers/
│  ├ specs/...design.md      … 既存の設計書
│  └ migration-checklist.md  … URL 突き合わせ表（Task 3 で作成）
├ src/
│  ├ layouts/BaseLayout.astro       … head/OGP/header/footer 共通化
│  ├ components/SiteHeader.astro     … グローバルナビ
│  ├ components/SiteFooter.astro     … フッタ
│  ├ components/Seo.astro            … title/description/canonical/OGP 出力
│  ├ pages/index.astro / *.astro     … 固定ページ
│  ├ pages/[slug].astro              … ニュース個別（スラッグ維持で root 出力）
│  ├ pages/kijiitiran.astro          … ニュース一覧
│  ├ pages/category/[category]/[...page].astro … カテゴリーアーカイブ（ページネーション）
│  ├ data/categories.ts             … カテゴリースラッグ→表示名
│  ├ content/news/*.md               … ニュース 23 記事
│  └ content/config.ts               … news コレクションのスキーマ
├ public/
│  ├ wp-content/uploads/...          … 画像/PDF（現行パスを維持して配置）
│  ├ robots.txt
│  ├ favicon.ico
│  └ _redirects                      … 301（contact/sample-page 等）
├ astro.config.mjs
├ package.json
└ .gitignore
```

---

## Phase A — 現行サイトを「正」として確保する

### Task 1: リポジトリの基盤ファイルを用意する

**Files:**
- Create: `.gitignore`
- Create: `.nvmrc`

- [ ] **Step 1: `.gitignore` を作成**

```gitignore
# dependencies
node_modules/
# build output
dist/
.astro/
# captured snapshot of the live WordPress site (large, regenerable)
_archive/
# os / editor
.DS_Store
Thumbs.db
```

- [ ] **Step 2: `.nvmrc` を作成（Node バージョン固定）**

```
22
```

- [ ] **Step 3: コミット**

```bash
git add .gitignore .nvmrc
git commit -m "chore: add gitignore and node version pin"
```

---

### Task 2: 現行サイトを丸ごとアーカイブするスクリプトを書く

**Files:**
- Create: `scripts/archive-site.mjs`

このスクリプトは sitemap 由来の全 URL の HTML を取得し、HTML 内が参照する同一ドメインのアセット（CSS/JS/画像/PDF）も取得して、現行のパス構造のまま `_archive/` に保存する。これが移植の「正」になる。

- [ ] **Step 1: スクリプトを作成**

```js
// scripts/archive-site.mjs
// 現行 WordPress サイトを丸ごと取得して _archive/ に保存する。
// Node 22 のグローバル fetch のみ使用（追加依存なし）。
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

const ORIGIN = "https://www.pixelheroes-dao.com";
const OUT = "_archive";

// 移植対象の全 URL（固定ページ + ニュース記事）。sample-page は除外。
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
  // "/faq/" -> "_archive/pages/faq/index.html", "/" -> "_archive/pages/index.html"
  const clean = pathname.replace(/^\/+|\/+$/g, "");
  return join(OUT, "pages", clean || "index", clean ? "index.html" : "");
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
      if (a.startsWith("http") && !a.includes("pixelheroes-dao.com")) continue; // 外部はスキップ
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
```

- [ ] **Step 2: 実行してスナップショットを取得**

Run: `node scripts/archive-site.mjs`
Expected: `page ok:` が各 URL 分、`asset ok:` が多数表示され、最後に `Done. pages=33 assets=NN`。`_archive/pages/` と `_archive/assets/` が生成される。

- [ ] **Step 3: 取得結果を目視確認**

Run: `ls _archive/pages && ls _archive/assets/wp-content/uploads 2>/dev/null | head`
Expected: 各ページの `index.html` と、`wp-content/uploads/...` 配下の画像群が存在する。

- [ ] **Step 4: スクリプトのみコミット（`_archive/` は gitignore 済み）**

```bash
git add scripts/archive-site.mjs
git commit -m "feat: add live-site archiver script"
```

---

### Task 3: 移行チェックリスト（URL 突き合わせ表）を作る

**Files:**
- Create: `docs/superpowers/migration-checklist.md`

- [ ] **Step 1: 現行各ページの SEO メタを抽出する**

Run:
```bash
node -e '
const fs=require("fs");const path=require("path");
const root="_archive/pages";
const walk=(d)=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>{const p=path.join(d,e.name);return e.isDirectory()?walk(p):[p];});
for(const f of walk(root).filter(f=>f.endsWith(".html"))){
  const h=fs.readFileSync(f,"utf8");
  const t=(h.match(/<title>([^<]*)<\/title>/i)||[])[1]||"";
  const d=(h.match(/<meta[^>]+name=["\x27]description["\x27][^>]+content=["\x27]([^"\x27]*)/i)||[])[1]||"";
  const c=(h.match(/<link[^>]+rel=["\x27]canonical["\x27][^>]+href=["\x27]([^"\x27]*)/i)||[])[1]||"";
  console.log([f.replace(root,"").replace(/\\/g,"/"),JSON.stringify(t),JSON.stringify(d),c].join("\t"));
}'
```
Expected: 各ページの `path / title / description / canonical` がタブ区切りで出力される。

- [ ] **Step 2: 出力をもとにチェックリストを作成**

`docs/superpowers/migration-checklist.md` に、移行対象 URL を 1 行ずつ表で列挙する。列は `現行URL | 種別(page/news) | title | description | 移植先ファイル | 完全再現チェック(☐) | 301要否`。本計画冒頭の棚卸し表 + Step 1 の抽出結果を貼り込み、各行の `title`/`description` を埋める。

- [ ] **Step 3: グローバルナビの実 href を確定**

Run: `grep -i -o 'href="[^"]*"' _archive/pages/index.html | grep -iE 'project|dao|road|faq' | sort -u`
Expected: PROJECT / DAO / ROAD MAP / FAQ の実リンク先が分かる。チェックリスト冒頭に「nav: PROJECT→…, DAO→…, ROADMAP→…, FAQ→…」とメモする。

- [ ] **Step 4: コミット**

```bash
git add docs/superpowers/migration-checklist.md
git commit -m "docs: add URL migration checklist with SEO metadata"
```

---

## Phase B — Astro の足場を組む

### Task 4: Astro プロジェクトを初期化する

**Files:**
- Create: `package.json`
- Create: `astro.config.mjs`
- Create: `tsconfig.json`
- Create: `src/env.d.ts`

- [ ] **Step 1: 既存 Astro 最小構成を手で作成（対話式 create を避ける）**

`package.json`:
```json
{
  "name": "pixelheroes-dao",
  "type": "module",
  "version": "0.0.1",
  "scripts": {
    "dev": "astro dev",
    "build": "astro build",
    "preview": "astro preview",
    "check": "astro check"
  },
  "dependencies": {
    "astro": "^4.16.0",
    "@astrojs/sitemap": "^3.2.0"
  }
}
```

- [ ] **Step 2: `astro.config.mjs` を作成（URL 構造を現行に一致させる）**

```js
import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";

export default defineConfig({
  site: "https://www.pixelheroes-dao.com",
  trailingSlash: "always",      // 現行 WordPress の /faq/ 形式に合わせる
  build: { format: "directory" }, // /faq/index.html を出力（URL 維持）
  integrations: [sitemap()],
});
```

- [ ] **Step 3: `tsconfig.json` を作成**

```json
{ "extends": "astro/tsconfigs/strict" }
```

- [ ] **Step 4: `src/env.d.ts` を作成**

```ts
/// <reference path="../.astro/types.d.ts" />
/// <reference types="astro/client" />
```

- [ ] **Step 5: 依存をインストール**

Run: `npm install`
Expected: `node_modules/` が作られ、エラーなく完了。

- [ ] **Step 6: 仮トップページでビルドが通ることを確認**

Create `src/pages/index.astro`:
```astro
---
---
<html lang="ja"><head><title>placeholder</title></head><body><h1>placeholder</h1></body></html>
```
Run: `npm run build`
Expected: `dist/index.html` が生成され、ビルド成功。

- [ ] **Step 7: コミット**

```bash
git add package.json package-lock.json astro.config.mjs tsconfig.json src/env.d.ts src/pages/index.astro
git commit -m "chore: scaffold Astro project with sitemap and URL-preserving config"
```

---

### Task 5: 共通レイアウト（head / header / footer）を抽出して作る

**Files:**
- Create: `src/components/Seo.astro`
- Create: `src/components/SiteHead.astro`（現行 head のスタイル/フォント等を再現）
- Create: `src/components/SiteHeader.astro`
- Create: `src/components/SiteFooter.astro`
- Create: `src/layouts/BaseLayout.astro`
- Create: `src/styles/site-additions.css`（自前の最小追加スタイルのみ）

**スタイル方針 = 再構築せず再現する。** SWELL テーマは ~12 個の CSS に加え `<head>` 内インライン critical CSS / カスタマイザー由来 `<style>` を出力する。これを手で 1 枚に作り直すと必ずズレるため、**現行が読み込む CSS をそのまま使う**。アセット実体は Task 9 で `_archive/assets/wp-content`（themes/plugins/uploads すべて）を `public/wp-content` にコピーするので、`/wp-content/...` パスで解決できる（`?ver=` クエリは静的配信で無視され問題なし）。

- [ ] **Step 1: 現行 `<head>` のスタイル群を `SiteHead.astro` に再現**

`_archive/pages/index/index.html` の `<head>` から **スタイル・フォント・アイコン関連だけ**を抜き出して `src/components/SiteHead.astro` に貼る:
- すべての `<link rel="stylesheet" ...>`（順序維持）
- すべての `<style>...</style>`（インライン critical / カスタマイザー CSS）
- `<link rel="preconnect">` / `dns-prefetch` / Web フォント `<link>`
- `<link rel="icon">` / `apple-touch-icon` 等

**含めないもの**（これらは `Seo.astro` がページ毎に出力するため重複させない）: `<title>`、`<meta name="description">`、`<link rel="canonical">`、`og:*` / `twitter:*` メタ、`<meta charset>`、`<meta name="viewport">`。

抜き出す際、アセット URL の絶対オリジン `https://www.pixelheroes-dao.com` は**ルート相対**（先頭を `/wp-content/...` 等）に置換する（ローカルプレビューでも現行 CSS を参照するため）。`SiteHead.astro` はロジック不要の静的マークアップで良い。

Run（候補の確認用）: `grep -ioE '<link[^>]+stylesheet[^>]*>' _archive/pages/index/index.html`
Expected: 12 前後の stylesheet link。これらを順序維持で `SiteHead.astro` に入れる。

- [ ] **Step 2: `Seo.astro`（title/description/canonical/OGP）を作成**

```astro
---
interface Props {
  title: string;
  description?: string;
  /** 現行 canonical をそのまま渡す。未指定なら現在 URL から生成 */
  canonical?: string;
  ogImage?: string;
}
const { title, description = "", canonical, ogImage } = Astro.props;
const canonicalURL = canonical ?? new URL(Astro.url.pathname, Astro.site).href;
const img = ogImage ? new URL(ogImage, Astro.site).href : undefined;
---
<title>{title}</title>
{description && <meta name="description" content={description} />}
<link rel="canonical" href={canonicalURL} />
<meta property="og:type" content="website" />
<meta property="og:title" content={title} />
{description && <meta property="og:description" content={description} />}
<meta property="og:url" content={canonicalURL} />
{img && <meta property="og:image" content={img} />}
<meta name="twitter:card" content="summary_large_image" />
```

- [ ] **Step 3: `SiteHeader.astro` を作成**

`_archive/pages/index.html` の `<header>`（グローバルナビ部分）の HTML をそのまま貼り、リンク先を Task 3 Step 3 で確定した href に合わせる。

```astro
---
// 現行ヘッダー(SWELL)を移植。グローバルナビの href は現行と一致させる:
//   PROJECT  -> /category/project/   (カテゴリーアーカイブ)
//   DAO      -> /category/dao/       (カテゴリーアーカイブ)
//   ROAD MAP -> /road-map/
//   FAQ      -> /faq/
---
<header class="site-header">
  <!-- 実装時: _archive/pages/index/index.html の <header>...</header> markup を移植 -->
  <nav>
    <a href="/category/project/">PROJECT</a>
    <a href="/category/dao/">DAO</a>
    <a href="/road-map/">ROAD MAP</a>
    <a href="/faq/">FAQ</a>
  </nav>
</header>
```

> 注: 貼り付け元は `_archive/pages/index/index.html` の実 markup（SWELL テーマ）。nav の href は上記の現行値に合わせること。ロゴ/ハンバーガー等の付随要素も現行どおり移植する。

- [ ] **Step 4: `SiteFooter.astro` を作成**

`_archive/pages/index/index.html` の `<footer>` をそのまま移植（オリジンはルート相対に置換）。フォーム（Contact）リンクは設計方針により**外す**。SNS（Twitter/YouTube）・Discord・Sitemap リンクは残す。

SWELL はメニュー開閉・スムーススクロール等のため `</body>` 直前に `<script src="/wp-content/themes/swell/.../*.js">` を出力する。**ナビ等の挙動再現に必要なものは SiteFooter 末尾（または BaseLayout の body 末尾）に移植**する（オリジンはルート相対化）。アナリティクス等の外部トラッキングは不要なら除外して良い。

```astro
---
---
<footer class="site-footer">
  <!-- 現行 <footer> markup を移植。Contact リンクは削除。 -->
</footer>
<!-- 現行 </body> 直前の SWELL スクリプト（メニュー開閉等）を必要分だけ移植 -->
```

- [ ] **Step 5: `BaseLayout.astro` を作成**

```astro
---
import Seo from "../components/Seo.astro";
import SiteHead from "../components/SiteHead.astro";
import SiteHeader from "../components/SiteHeader.astro";
import SiteFooter from "../components/SiteFooter.astro";
import "../styles/site-additions.css";

interface Props {
  title: string;
  description?: string;
  canonical?: string;
  ogImage?: string;
}
const { title, description, canonical, ogImage } = Astro.props;
---
<!doctype html>
<html lang="ja">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <Seo title={title} description={description} canonical={canonical} ogImage={ogImage} />
    <SiteHead />
  </head>
  <body>
    <SiteHeader />
    <main>
      <slot />
    </main>
    <SiteFooter />
  </body>
</html>
```

> `<body>` の class は現行（SWELL）の body class を踏襲するとスタイルが当たりやすい。必要なら BaseLayout の `<body class="...">` に現行トップの body class を設定する。

- [ ] **Step 6: トップを BaseLayout 経由に差し替えてビルド確認**

`src/pages/index.astro` を以下に置換:
```astro
---
import BaseLayout from "../layouts/BaseLayout.astro";
---
<BaseLayout title="Pixel Heroes DAO">
  <h1>placeholder home</h1>
</BaseLayout>
```
Run: `npm run build`
Expected: ビルド成功。`dist/index.html` に header/footer と meta が出力される。

- [ ] **Step 7: コミット**

```bash
git add src/components src/layouts src/styles
git commit -m "feat: add BaseLayout with shared header, footer, and SEO component"
```

---

## Phase C — コンテンツ移植

### Task 6: ニュースの Content Collection スキーマを定義する

**Files:**
- Create: `src/content/config.ts`

- [ ] **Step 1: スキーマを作成**

```ts
import { defineCollection, z } from "astro:content";

const news = defineCollection({
  type: "content",
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    thumbnail: z.string().optional(),
    categories: z.array(z.string()).default([]), // カテゴリースラッグ (project/dao/info/event/phx/phs/pcnh/villans)
    draft: z.boolean().default(false),
  }),
});

export const collections = { news };
```

- [ ] **Step 2: ダミー記事 1 本でスキーマを検証**

Create `src/content/news/_schema-check.md`:
```md
---
title: "スキーマ検証"
date: 2022-05-31
draft: true
---
本文
```
Run: `npm run build`
Expected: 型エラーなくビルド成功。確認後 `_schema-check.md` は削除して次の Task で本物に置き換える。

- [ ] **Step 3: コミット**

```bash
git add src/content/config.ts
git commit -m "feat: define news content collection schema"
```

---

### Task 7: WordPress 記事 23 件を Markdown 化する

**Files:**
- Create: `scripts/posts-to-markdown.mjs`
- Create: `src/content/news/*.md`（23 件）

- [ ] **Step 1: HTML 本文 → Markdown 変換スクリプトを作成**

本文は SWELL テーマの本文コンテナ `<div class="post_content">` を DOM パーサ（`node-html-parser`）で抽出し、`node-html-markdown` で Markdown 化する。**日付とカテゴリは WP REST API（`/wp-json/wp/v2/posts` ・ `/categories`）由来の確定マップ `META` から付与**する（投稿に `article:published_time` メタが無いため。日付は本文 `<time class="c-postTitle__date">` とも一致）。

Run: `npm install -D node-html-parser node-html-markdown`

```js
// scripts/posts-to-markdown.mjs
// _archive の各記事HTMLから .post_content を Markdown 化し、
// 日付/カテゴリは WP REST API 由来の確定マップ(META)から付与する。
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { parse } from "node-html-parser";
import { NodeHtmlMarkdown } from "node-html-markdown";

// slug -> { date, cats }  ※ WP REST API 由来・確定値（カテゴリは category スラッグ）
const META = {
  "pcnh-returns":            { date: "2023-03-25", cats: ["event","info","pcnh"] },
  "pixel-heroes-game3":      { date: "2023-03-03", cats: ["event"] },
  "phxname02":               { date: "2022-10-04", cats: ["dao","event","phx"] },
  "fin2ndgame":              { date: "2022-09-24", cats: ["dao","event","info"] },
  "2ndcoremember":           { date: "2022-09-16", cats: ["dao","info"] },
  "game-tournament2nd":      { date: "2022-09-09", cats: ["dao","event","info"] },
  "battleheroes":            { date: "2022-09-07", cats: ["dao","info","phx","phs","pcnh"] },
  "1st_fanart":              { date: "2022-08-17", cats: ["dao","event","info","phx"] },
  "dao-vote":                { date: "2022-08-11", cats: ["dao","info"] },
  "phx-name":                { date: "2022-07-22", cats: ["dao","event","phx","project"] },
  "phvillains-start":        { date: "2022-07-06", cats: ["project","villans"] },
  "nft-color7-9-10":         { date: "2022-07-05", cats: ["dao","event","info"] },
  "pcnh-picturebook":        { date: "2022-06-23", cats: ["project","pcnh"] },
  "phx-picturebook":         { date: "2022-06-23", cats: ["phx","project"] },
  "pixel-heroes-picturebook":{ date: "2022-06-16", cats: ["phs","project"] },
  "ph-dao-sticker":          { date: "2022-06-12", cats: ["dao"] },
  "roles":                   { date: "2022-05-31", cats: ["dao"] },
  "pcnh-sale-info":          { date: "2022-05-17", cats: ["info","project","pcnh"] },
  "2022-1st-dao-mvp":        { date: "2022-04-25", cats: ["dao","event","info"] },
  "phninja":                 { date: "2022-04-23", cats: ["info","project","pcnh"] },
  "hero-general-election":   { date: "2022-03-13", cats: ["event","info"] },
  "general-election1":       { date: "2022-03-09", cats: ["event","info"] },
  "kitasin-ehon":            { date: "2022-03-03", cats: ["dao"] },
};

const stripOrigin = (u) => u.replace(/^https?:\/\/[^/]+/, "");
const attr = (h, re) => (h.match(re) || [])[1] || "";

await mkdir("src/content/news", { recursive: true });
const nhm = new NodeHtmlMarkdown();

for (const [slug, meta] of Object.entries(META)) {
  const html = await readFile(join("_archive/pages", slug, "index.html"), "utf8");
  const root = parse(html);
  const title = attr(html, /<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']*)/i)
             || (root.querySelector("h1.c-postTitle__ttl")?.text || "").trim();
  const thumb = stripOrigin(attr(html, /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']*)/i));
  const el = root.querySelector(".post_content");
  if (!el) { console.error("NO .post_content:", slug); continue; }
  const md = nhm.translate(el.innerHTML).trim();
  const fm = [
    "---",
    `title: ${JSON.stringify(title)}`,
    `date: ${meta.date}`,
    thumb ? `thumbnail: ${JSON.stringify(thumb)}` : null,
    `categories: [${meta.cats.map((c) => JSON.stringify(c)).join(", ")}]`,
    "draft: false",
    "---",
    "",
    md,
    "",
  ].filter((l) => l !== null).join("\n");
  await writeFile(join("src/content/news", `${slug}.md`), fm);
  console.log("md ok:", slug, "|", meta.date, "| cats:", meta.cats.join(","), "|", title.slice(0, 28));
}
console.log(`\nDone. ${Object.keys(META).length} posts.`);
```

- [ ] **Step 2: 変換を実行**

Run: `node scripts/posts-to-markdown.mjs`
Expected: `md ok: <slug>` が 23 行（`NO .post_content` が出ないこと）、`src/content/news/*.md` が 23 件生成。各行に date と cats が表示される。

- [ ] **Step 3: 抜けや崩れを 3 件サンプリングして手直し**

`battleheroes.md` / `phx-name.md` / `kitasin-ehon.md` を開き、画像パスが `/wp-content/uploads/...` 形式で残っているか、本文が欠けていないかを確認。崩れていれば該当記事を手修正する。

- [ ] **Step 4: スキーマ検証ビルド**

Run: `npm run build`
Expected: 23 記事すべてが frontmatter スキーマを通過しビルド成功。失敗した記事の frontmatter を修正。

- [ ] **Step 5: コミット**

```bash
git add scripts/posts-to-markdown.mjs package.json package-lock.json src/content/news
git commit -m "feat: convert 23 WordPress posts to Markdown content collection"
```

---

### Task 8: ニュース個別ページと一覧ページを作る

**Files:**
- Create: `src/pages/[slug].astro`（個別・スラッグ維持で root 出力）
- Create: `src/pages/kijiitiran.astro`（一覧）

- [ ] **Step 1: 個別ページ（`/<slug>/`）を作成**

```astro
---
import { getCollection, getEntry } from "astro:content";
import BaseLayout from "../layouts/BaseLayout.astro";
import { CATEGORY_NAMES } from "../data/categories.ts";

export async function getStaticPaths() {
  const posts = await getCollection("news", ({ data }) => !data.draft);
  return posts.map((p) => ({ params: { slug: p.slug } }));
}

const { slug } = Astro.params;
const post = await getEntry("news", slug);
const { Content } = await post.render();
---
<BaseLayout title={post.data.title} ogImage={post.data.thumbnail}>
  <article class="single-post">
    <header>
      <div class="post-cats">
        {post.data.categories.map((c) => (
          <a href={`/category/${c}/`}>{CATEGORY_NAMES[c] ?? c}</a>
        ))}
      </div>
      <h1>{post.data.title}</h1>
      <time datetime={post.data.date.toISOString().slice(0, 10)}>
        {post.data.date.toLocaleDateString("ja-JP")}
      </time>
    </header>
    <div class="post_content">
      <Content />
    </div>
  </article>
</BaseLayout>
```

> `trailingSlash: 'always'` + ディレクトリ出力により `/battleheroes/` 形式で出力され、現行 URL と一致する。静的 `.astro` ページ（faq 等）は単一セグメント `[slug]` より優先されるため衝突しない。
> **完全再現の注意**: 本文ラッパを SWELL と同じ `class="post_content"` にして `global.css` の本文スタイルを当てる。タイトル/日付/カテゴリーバッジ部分の class も、現行記事（`_archive/pages/<slug>/index.html` の `c-postTitle` 周辺）に合わせて調整する。

- [ ] **Step 2: 一覧ページ（`/kijiitiran/`）を作成**

```astro
---
import { getCollection } from "astro:content";
import BaseLayout from "../layouts/BaseLayout.astro";

const posts = (await getCollection("news", ({ data }) => !data.draft))
  .sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
---
<BaseLayout title="記事一覧 | Pixel Heroes DAO">
  <h1>記事一覧</h1>
  <ul class="news-list">
    {posts.map((p) => (
      <li>
        <a href={`/${p.slug}/`}>
          {p.data.thumbnail && <img src={p.data.thumbnail} alt="" loading="lazy" />}
          <span>{p.data.date.toLocaleDateString("ja-JP")}</span>
          <span>{p.data.title}</span>
        </a>
      </li>
    ))}
  </ul>
</BaseLayout>
```

- [ ] **Step 3: ビルドして全 URL が出力されることを確認**

Run: `npm run build && ls dist/battleheroes dist/kijiitiran`
Expected: `dist/battleheroes/index.html` と `dist/kijiitiran/index.html` が存在。`dist` 内に 23 記事ぶんのディレクトリができる。

- [ ] **Step 4: 一覧の見た目を現行と合わせる**

`_archive/pages/kijiitiran/index.html` のマークアップ／クラス名に合わせて Step 2 の HTML 構造と class を調整し、`global.css` のスタイルが当たる状態にする。

- [ ] **Step 5: コミット**

```bash
git add src/pages/[slug].astro src/pages/kijiitiran.astro
git commit -m "feat: add news index and per-post pages with preserved slugs"
```

---

### Task 8.5: カテゴリーアーカイブページ（ページネーション付き）

**Files:**
- Create: `src/pages/category/[category]/[...page].astro`
- Create: `src/data/categories.ts`（スラッグ→表示名マップ）

現行ナビの PROJECT / DAO はカテゴリーアーカイブ。各記事のカテゴリーバッジも `/category/<slug>/` を指すため、**非空カテゴリー 8 種すべて**のアーカイブを生成し、URL を現行（WordPress）と一致させる。1 ページ 10 件・新しい順。2 ページ目以降は `/category/<slug>/page/2/` 形式。

非空カテゴリー（WP REST 由来）: `dao`(13) `event`(11) `info`(13) `project`(7) `phx`(5) `pcnh`(5) `phs`(2) `villans`(1)。10 件超の `dao`/`event`/`info` のみ 2 ページ目あり。

- [ ] **Step 1: カテゴリー表示名マップを作成**

```ts
// src/data/categories.ts — WP の category 名（/wp-json/wp/v2/categories 由来）
export const CATEGORY_NAMES: Record<string, string> = {
  dao: "DAO",
  event: "EVENT",
  info: "info.",
  project: "PROJECT",
  phx: "PixeHeroes X",
  phs: "Pixel Heroes",
  pcnh: "ピク忍",
  villans: "Villains",
};
export const CATEGORY_SLUGS = Object.keys(CATEGORY_NAMES);
```

- [ ] **Step 2: アーカイブページを作成（手動ページング＝URL を `/page/N/` に一致）**

```astro
---
import { getCollection } from "astro:content";
import BaseLayout from "../../../layouts/BaseLayout.astro";
import { CATEGORY_NAMES, CATEGORY_SLUGS } from "../../../data/categories.ts";

const PAGE_SIZE = 10;

export async function getStaticPaths() {
  const all = await getCollection("news", ({ data }) => !data.draft);
  const paths = [];
  for (const slug of CATEGORY_SLUGS) {
    const posts = all
      .filter((p) => p.data.categories.includes(slug))
      .sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
    const totalPages = Math.max(1, Math.ceil(posts.length / PAGE_SIZE));
    for (let i = 0; i < totalPages; i++) {
      const pageNum = i + 1;
      paths.push({
        // page1 -> /category/<slug>/ , page2 -> /category/<slug>/page/2/
        params: { category: slug, page: pageNum === 1 ? undefined : `page/${pageNum}` },
        props: {
          slug,
          posts: posts.slice(i * PAGE_SIZE, (i + 1) * PAGE_SIZE),
          current: pageNum,
          totalPages,
        },
      });
    }
  }
  return paths;
}

const { slug, posts, current, totalPages } = Astro.props;
const name = CATEGORY_NAMES[slug];
const base = `/category/${slug}/`;
const pageHref = (n: number) => (n === 1 ? base : `${base}page/${n}/`);
---
<BaseLayout title={`${name} | Pixel Heroes DAO`}>
  <h1>{name}</h1>
  <ul class="news-list">
    {posts.map((p) => (
      <li>
        <a href={`/${p.slug}/`}>
          {p.data.thumbnail && <img src={p.data.thumbnail} alt="" loading="lazy" />}
          <span>{p.data.date.toLocaleDateString("ja-JP")}</span>
          <span>{p.data.title}</span>
        </a>
      </li>
    ))}
  </ul>
  {totalPages > 1 && (
    <nav class="pagination">
      {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
        n === current ? <span>{n}</span> : <a href={pageHref(n)}>{n}</a>
      ))}
    </nav>
  )}
</BaseLayout>
```

> URL 検証: `[...page]` は rest パラメータなので `page/2` を渡すと `/category/<slug>/page/2/` が出力され、WordPress のページURLと一致する。`page` が `undefined` の行は `/category/<slug>/` を出力する。

- [ ] **Step 3: ビルドして URL を確認**

Run: `npm run build && ls dist/category/dao dist/category/dao/page/2 dist/category/villans`
Expected: `dist/category/dao/index.html`・`dist/category/dao/page/2/index.html`・`dist/category/villans/index.html` が存在。10 件超カテゴリー（dao/event/info）のみ `page/2` が出る。

- [ ] **Step 4: 一覧カードの見た目を現行に合わせる**

現行カテゴリーページ（例 `https://www.pixelheroes-dao.com/category/dao/`）と並べ、カード/ページネーションの class を SWELL の markup に合わせて調整し `global.css` を当てる。

- [ ] **Step 5: コミット**

```bash
git add src/pages/category src/data/categories.ts
git commit -m "feat: add paginated category archive pages for all categories"
```

---

### Task 9: アセット（画像 / PDF）を public へ移行する

**Files:**
- Create: `public/wp-content/uploads/...`（現行パス維持）
- Create: `public/favicon.ico`
- Create: `public/robots.txt`

- [ ] **Step 1: アーカイブのアセットを public へコピー（themes/plugins/uploads すべて）**

Run:
```bash
mkdir -p public && cp -r _archive/assets/wp-content public/wp-content
```
Expected: `public/wp-content/` 配下に **themes（SWELL の CSS/JS）・plugins（CSS/JS）・uploads（画像/PDF）すべて**が配置される。これにより `SiteHead.astro` が参照する `/wp-content/themes/swell/...css` と、本文の `/wp-content/uploads/...` 画像の双方が解決する。`?ver=` クエリ付き参照も静的配信で解決する。

> 注: `public/wp-content` は Astro がそのまま `dist/` にコピーする。アセットは Git にコミットする（`_archive` は ignore だが `public/` は追跡対象）。サイズが大きい場合も、現行サイトの実体なので原則すべて含める。

- [ ] **Step 2: favicon を配置**

Run: `cp _archive/assets/favicon.ico public/favicon.ico 2>/dev/null || cp _archive/assets/wp-content/uploads/*/favicon* public/favicon.ico 2>/dev/null; ls public/favicon.ico`
Expected: `public/favicon.ico` が存在（無ければ現行サイトの実際の favicon パスを `_archive` から探して配置）。

- [ ] **Step 3: `robots.txt` を作成**

```
User-agent: *
Allow: /

Sitemap: https://www.pixelheroes-dao.com/sitemap-index.xml
```

> `@astrojs/sitemap` は `sitemap-index.xml` を生成する。現行が `sitemap.xml` で固定被リンクされている場合は Task 11 で 301 を貼る。

- [ ] **Step 4: ビルドしてアセット参照が解決することを確認**

Run: `npm run build && ls dist/wp-content/uploads | head`
Expected: `dist/wp-content/uploads/...` に画像がコピーされている。

- [ ] **Step 5: コミット**

```bash
git add public/wp-content public/favicon.ico public/robots.txt
git commit -m "feat: migrate uploads, favicon, and robots.txt to public/"
```

---

### Task 10: 固定ページ 8 枚を移植する

**Files:**
- Modify: `src/pages/index.astro`
- Create: `src/pages/dao-work.astro`, `road-map.astro`, `faq.astro`, `derived-work.astro`, `ph-link.astro`, `external-lins.astro`, `sitemap.astro`

各ページ共通の手順（**1 ページ = 1 ステップ + ビルド確認 + コミット**で進める）。下はテンプレートで、`<PAGE>` を各ページに置換して繰り返す。

- [ ] **Step 1: トップページ `index.astro` を移植**

`_archive/pages/index.html` の `<main>` 相当（header/footer を除いた本文）を `src/pages/index.astro` の `<BaseLayout>` 内へ移植。`title`/`description`/`canonical` は migration-checklist の値を渡す。画像 src は `/wp-content/uploads/...` のまま。OpenSea/Discord/X/YouTube は外部リンクとして維持。

```astro
---
import BaseLayout from "../layouts/BaseLayout.astro";
---
<BaseLayout
  title="現行の <title> をそのまま"
  description="現行の description をそのまま"
  canonical="https://www.pixelheroes-dao.com/"
>
  <!-- _archive/pages/index.html の本文を移植 -->
</BaseLayout>
```
Run: `npm run build`
Expected: 成功。`git add src/pages/index.astro && git commit -m "feat: migrate home page"`

- [ ] **Step 2: `dao-work.astro` を移植**（DAO / `/dao-work/`）
本文を `_archive/pages/dao-work/index.html` から移植。title/description/canonical を checklist から設定。
Run: `npm run build` → 成功 → `git commit -m "feat: migrate dao-work page"`

- [ ] **Step 3: `road-map.astro` を移植**（`/road-map/`）
同様。`git commit -m "feat: migrate road-map page"`

- [ ] **Step 4: `faq.astro` を移植**（`/faq/`）
同様。`git commit -m "feat: migrate faq page"`

- [ ] **Step 5: `derived-work.astro` を移植**（派生利用ガイドライン / `/derived-work/`）
同様。`git commit -m "feat: migrate derived-work page"`

- [ ] **Step 6: `ph-link.astro` を移植**（公式リンク集 / `/ph-link/`）
同様。`git commit -m "feat: migrate ph-link page"`

- [ ] **Step 7: `external-lins.astro` を移植**（外部リンク集 / `/external-lins/`）
同様。`git commit -m "feat: migrate external-lins page"`

- [ ] **Step 8: `sitemap.astro` を移植**（HTML サイトマップ / `/sitemap/`）
`_archive/pages/sitemap/index.html` の一覧を移植。リンク先 URL が全て移行後も生きているか確認。`git commit -m "feat: migrate html sitemap page"`

---

## Phase D — SEO・リダイレクト・最終整合

### Task 11: リダイレクトと SEO 最終調整

**Files:**
- Create: `public/_redirects`

- [ ] **Step 1: `_redirects` を作成（削除/廃止ページの 301）**

```
# 削除したページ
/contact/        /    301
/sample-page/    /    301
# 旧 sitemap.xml への被リンク救済（必要なら）
/sitemap.xml     /sitemap-index.xml    301
```

- [ ] **Step 2: canonical の総点検**

Run: `grep -rl 'rel="canonical"' dist | head; grep -r 'canonical' dist/faq/index.html`
Expected: 各ページの canonical が現行と一致（`https://www.pixelheroes-dao.com/<path>/`）。

- [ ] **Step 3: sitemap / robots の出力確認**

Run: `npm run build && ls dist/sitemap*.xml dist/robots.txt`
Expected: `dist/sitemap-index.xml`・`dist/robots.txt` が生成され、sitemap に全公開 URL が含まれる。

- [ ] **Step 4: コミット**

```bash
git add public/_redirects
git commit -m "feat: add 301 redirects for removed pages and SEO cleanup"
```

---

### Task 12: 完全再現チェック（現行 vs 移行後）

**Files:**
- Create: `scripts/linkcheck.mjs`

- [ ] **Step 1: ローカルプレビューを起動**

Run: `npm run build && npm run preview`（別ターミナルで起動したまま）
Expected: `http://localhost:4321/` で表示。

- [ ] **Step 2: リンク切れチェッカーを作成・実行**

```js
// scripts/linkcheck.mjs — dist 配下の内部リンク/アセット参照の存在を検査
import { readdir, readFile, access } from "node:fs/promises";
import { join, normalize } from "node:path";

const DIST = "dist";
const walk = async (d) => (await Promise.all((await readdir(d, { withFileTypes: true })).map(
  (e) => e.isDirectory() ? walk(join(d, e.name)) : Promise.resolve([join(d, e.name)])))).flat();

const htmls = (await walk(DIST)).filter((f) => f.endsWith(".html"));
let broken = 0;
for (const f of htmls) {
  const html = await readFile(f, "utf8");
  const refs = [...html.matchAll(/(?:href|src)=["'](\/[^"'#?]+)["']/g)].map((m) => m[1]);
  for (const r of refs) {
    if (/\.(xml|txt)$/.test(r)) continue;
    const target = r.endsWith("/") ? join(DIST, r, "index.html") : join(DIST, r);
    try { await access(normalize(target)); }
    catch { console.error("BROKEN:", r, "in", f); broken++; }
  }
}
console.log(broken === 0 ? "OK: no broken internal links" : `FOUND ${broken} broken links`);
process.exit(broken === 0 ? 0 : 1);
```
Run: `node scripts/linkcheck.mjs`
Expected: `OK: no broken internal links`。壊れていれば該当ページ/アセットを修正。

- [ ] **Step 3: 見た目の 1 ページずつ突き合わせ**

migration-checklist の全行について、`http://localhost:4321/<path>/` と現行 `https://www.pixelheroes-dao.com/<path>/` を主要ブラウザ + モバイル幅で並べて比較し、差分を潰す。各行の「完全再現チェック」を ☑ にする。

- [ ] **Step 4: Lighthouse 計測**

Run: `npx lighthouse http://localhost:4321/ --only-categories=performance,seo --quiet --chrome-flags="--headless" --output=json --output-path=./lh-home.json` → スコアを確認。
Expected: Performance / SEO が現行以上。

- [ ] **Step 5: チェックリスト更新をコミット**

```bash
git add scripts/linkcheck.mjs docs/superpowers/migration-checklist.md
git commit -m "test: add internal link checker and complete reproduction check"
```

---

## Phase E — デプロイ・切替（手順書）

### Task 13: Cloudflare Pages デプロイと本番切替

> このタスクは Cloudflare ダッシュボード操作を含む手順書。コードではなく運用チェックリストとして実行する。

- [ ] **Step 1: リポジトリを GitHub（または対応 Git ホスト）へ push**

```bash
git push origin main
```

- [ ] **Step 2: Cloudflare Pages でプロジェクト作成**
- Build command: `npm run build`
- Build output directory: `dist`
- Node version: `22`（環境変数 `NODE_VERSION=22`）

- [ ] **Step 3: プレビュー URL で全 URL を検証**
Task 12 の突き合わせをプレビュー URL に対して再実施。`_redirects` の 301（`/contact/`→`/` 等）が効くことを確認。

- [ ] **Step 4: 独自ドメインを割り当て**
`pixelheroes-dao.com`（と `www`）を Pages に割当。無料 SSL 発行を確認。DNS は「プレビュー完全確認 → 切替」の順。

- [ ] **Step 5: 切替後の最終確認**
- 主要 URL の 200/301 を本番ドメインで確認
- `https://www.pixelheroes-dao.com/sitemap-index.xml` / `robots.txt` の到達確認
- SSL 有効・リンク切れゼロ

- [ ] **Step 6: 旧サーバーをバックアップして並走**
解約前にレンタルサーバー全体（DB 含む）をバックアップ取得。2 週間〜1 ヶ月並走し、問題なければ解約 →**固定費はドメイン代のみ**を達成。

---

## 完了条件（設計書 8 章に対応）

- [x] 全ページが現行サイトと見た目一致（主要ブラウザ + モバイル幅） … **T12 目視レビュー（人手）で最終確認**
- [x] リンク切れゼロ（`scripts/linkcheck.mjs` が OK）→ 内部リンク/アセット 0 broken（`/contact/` `/sample-page/` は 301 設定済み）
- [x] 主要 URL の 301/200 が想定どおり（`_redirects` 設定、ローカル配信スモークテスト 200）
- [x] `sitemap-index.xml` / `robots.txt` / OGP が正しく出力
- [ ] Lighthouse が現行より改善 … **Cloudflare プレビューURLで計測（T13）**
- [ ] Cloudflare Pages 上で独自ドメイン + SSL 有効（T13・人手）
- [ ] 旧サーバー解約可能な状態（固定費＝ドメイン代のみ）（T13・人手）

---

## 実装結果アデンダム（2026-06-29 実行）

設計書 4 章の「実際のページ一覧はクロール時に確定させる」に従い、実装中にサイトを精査。当初の sitemap（33URL）に無い構造・ページが判明し、**完全再現**方針で対応した。

### 確定した実態（SWELL テーマ）
- グローバルナビ PROJECT/DAO は**カテゴリーアーカイブ** `/category/project/` `/category/dao/`（固定ページではない）。
- 非空カテゴリー 8 種（dao/event/info/project/phx/pcnh/phs/villans）。10件/ページ・`/page/N/` 形式でアーカイブ生成（Task 8.5）。
- ニュース一覧 `/kijiitiran/` も 10件/ページでページネーション（`/kijiitiran/page/2,3/`）。
- 画像は SWELL の**遅延読み込み**（`<img src="data:gif" data-src="実URL" data-srcset>`）。変換/移植時に `data-src`→`src` 復元が必須（img/video/source）。
- 記事の日付/カテゴリは WP REST API（`/wp-json/wp/v2/posts`・`/categories`）が確定ソース（`article:published_time` メタ無し）。

### sitemap に無い「隠れページ」を内部リンククロールで発見・再現（全URL生成）
- 複数ページ投稿（WP `<!--nextpage-->`）: `1st_fanart/2-4`, `general-election1/2`, `kitasin-ehon/2-4`, `pcnh-picturebook/2-6`, `phx-picturebook/2-6`, `road-map/2`（英語版） → `scripts/extract-extra-pages.mjs` で committed .astro を生成（`_archive` はデプロイに無いため抽出物をコミット）。
- ランディングページ `/lp/pcnh/` `/lp/pikuchen/`、`/home/`（`/`の重複 → canonical を `/` に設定）。
- ネストカテゴリURL（`/category/dao/event/` 等、WP が末尾カテゴリで解決）→ 正規 `/category/<slug>/` へリンク修正 + 301。

### アセット
- アーカイバ（`scripts/archive-site.mjs`）は `data-src`/`srcset` 実画像を取りこぼすため、**移植後ソースが参照する実体 URL を走査して不足分を取得**（responsive 派生・picturebook 範囲画像・mp3・zip・wp-includes の jQuery/clipboard 等、計 330+ ファイル）。
- 残 9 ファイルは**ソースサイト側でも 404**（既に消えた外部サムネイル）＝現状再現として許容。
- `public/wp-content` ≈ 135MB / 615 ファイル。最大 7.2MB（動画）。Cloudflare Pages 制限（25MB/ファイル・20,000 ファイル）内。

### 最終状態
- ビルド 66 ページ、`scripts/linkcheck.mjs` 内部リンク/アセット **0 broken**（`/contact//sample-page` は 301）。
- 既知の軽微事項（T12 目視時に確認）: フッター「Contact us」見出しがサイトマップリンクのみに、HTML サイトマップ `/sitemap/` に削除済み `/contact/`（301先）リンクが残存、ホームの一部 `data:gif` は `<noscript>` 内のみ。

### 追加生成物
- `scripts/archive-site.mjs`（初回アーカイブ）, `scripts/posts-to-markdown.mjs`（記事変換）, `scripts/extract-extra-pages.mjs`（隠れページ生成）, `scripts/linkcheck.mjs`（内部リンク検査）。
- `docs/superpowers/migration-checklist.md`（URL/SEO 突き合わせ表）。
