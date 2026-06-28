# Pixel Heroes DAO — 公式サイト

[Pixel Heroes DAO](https://www.pixelheroes-dao.com/) の公式サイトです。
WordPress（SWELL テーマ）から **[Astro](https://astro.build/) 製の静的サイト**へ移行し、
**Cloudflare Pages** の無料枠で配信しています。更新は **Git ベース**（Markdown + コミット）で行います。

- 🎯 **目的**: レンタルサーバー / WordPress を廃止し、固定費をドメイン代のみに
- 🖥️ **構成**: Astro（SSG） + Cloudflare Pages + GitHub
- ✍️ **更新**: 管理画面なし。Markdown を追加してコミット／プッシュするだけ
- 🔁 **自動デプロイ**: `main` への push で Cloudflare Pages が自動ビルド・公開

---

## 技術スタック

| 項目 | 内容 |
|---|---|
| フレームワーク | Astro `^4.16`（静的サイト生成 / SSG）+ `@astrojs/cloudflare` アダプタ（`output: "hybrid"`） |
| サイトマップ | `@astrojs/sitemap`（`sitemap-index.xml` 自動生成） |
| ホスティング | **Cloudflare（Workers + 静的アセット）**。無料枠・無料SSL・CDN。`wrangler.jsonc` で設定 |
| Node | **v22**（`.nvmrc` で固定） |
| デザイン | 旧 WordPress(SWELL) を忠実再現（CSS/アセットを移植） |

> 全ページが静的に事前レンダリングされ（`getStaticPaths`）、`dist/` の静的アセットとして配信されます。
> Cloudflare の自動連携によりアダプタ構成（Workers デプロイ）になっていますが、動的なサーバー処理は持ちません。

---

## 必要環境

- Node.js **v22**（`nvm use` で `.nvmrc` のバージョンに合わせられます）
- npm v10 以上

## ローカル開発

```bash
npm install        # 依存をインストール
npm run dev        # 開発サーバー（http://localhost:4321、高速・ホットリロード）
npm run build      # 本番ビルド（dist/ に出力）
npm run preview    # build + wrangler dev（本番に近い Cloudflare ランタイムで確認）
npm run check      # Astro の型/診断チェック
```

スマホ実機で確認したいときは開発サーバーを LAN 公開:

```bash
npm run dev -- --host    # 表示された Network URL をスマホ（同一Wi-Fi）で開く
```

---

## ディレクトリ構成

```
.
├ src/
│  ├ pages/                 … 固定ページ(.astro) と動的ルート
│  │  ├ index.astro          … トップ
│  │  ├ faq.astro / road-map.astro / dao-work.astro / …  … 固定ページ
│  │  ├ [slug].astro         … ニュース個別ページ（スラッグ = URL）
│  │  ├ kijiitiran/[...page].astro          … ニュース一覧（10件/ページ）
│  │  ├ category/[category]/[...page].astro … カテゴリーアーカイブ
│  │  └ lp/ , <slug>/<n>.astro …  LP・複数ページ投稿の続き
│  ├ content/news/*.md      … ニュース記事（Markdown）★更新はここ
│  ├ content/config.ts      … ニュースのスキーマ定義
│  ├ layouts/BaseLayout.astro … 共通レイアウト（ヘッダ/フッタ/サイドバー/SEO）
│  ├ components/            … ヘッダー/フッター/カード等の共通パーツ
│  ├ data/                  … カテゴリー名/ID、投稿更新日などのデータ
│  └ styles/site-additions.css … 自前の最小追加スタイル
├ public/
│  ├ wp-content/            … 画像/CSS/JS/動画など現行サイトの実アセット
│  ├ _redirects            … Cloudflare Pages の 301 リダイレクト
│  └ robots.txt
├ scripts/                  … 移行・検証用スクリプト（下記参照）
├ docs/superpowers/         … 設計書・実装計画・移行チェックリスト
├ astro.config.mjs          … site / trailingSlash / sitemap / Cloudflare アダプタ
├ wrangler.jsonc            … Cloudflare（Workers + 静的アセット）設定
└ .nvmrc                    … Node バージョン(22)
```

---

## コンテンツの更新方法（Git ベース）

### 📰 ニュース記事を追加する

`src/content/news/` に Markdown ファイルを追加します。**ファイル名がそのまま URL のスラッグ**になります
（例: `my-event.md` → `https://www.pixelheroes-dao.com/my-event/`）。

```markdown
---
title: "イベント開催のお知らせ"
date: 2026-07-01
thumbnail: "/wp-content/uploads/2026/07/eyecatch.jpg"   # 省略可
categories: ["event", "info"]                            # 下記スラッグから
draft: false                                             # true で非公開（下書き）
---

本文を Markdown で書きます。

![画像の説明](/wp-content/uploads/2026/07/photo.jpg)
```

**カテゴリースラッグ**: `dao` / `event` / `info` / `project` / `phx` / `phs` / `pcnh` / `villans`
（表示名は `src/data/categories.ts` で管理）

追加後、コミット＆プッシュすれば Cloudflare Pages が自動でビルド・公開します。
一覧（`/kijiitiran/`）・該当カテゴリー・トップの最新記事に自動で反映されます。

### 📝 固定ページを編集する

`src/pages/*.astro`（`faq.astro`, `road-map.astro` など）を直接編集します。
本文は HTML（SWELL のブロックマークアップ）で記述されています。

### 🖼️ 画像・PDF を追加する

`public/wp-content/uploads/` 配下に置き、`/wp-content/uploads/...` のパスで参照します
（`public/` 配下はそのまま公開ルートに配信されます）。

### 🔀 URL を変える・ページを消すとき

`public/_redirects` に 301 を追記します（SEO 維持のため URL 変更時は必ず設定）:

```
/old-path/    /new-path/    301
```

---

## デプロイ（Cloudflare）

GitHub 連携により、**`main` への push で自動ビルド・デプロイ**されます。
ブランチ/PR ごとにプレビューURLが発行され、本番は独自ドメイン `pixelheroes-dao.com`（無料SSL）に配信されます。

- ビルド設定: Build command `npm run build` / 出力 `dist` / `NODE_VERSION=22`
- ランタイム設定: `wrangler.jsonc`（`dist` を静的アセットとして配信）
- リダイレクト: `public/_redirects`（ビルドで `dist/_redirects` に出力）

手動デプロイ（要 Cloudflare 認証）:

```bash
npm run deploy     # npm run build && wrangler deploy
```

---

## 移行・検証用スクリプト

> いずれもローカル運用専用。`_archive/`（現行サイトのスナップショット）は `.gitignore` 済みで、
> 通常の更新作業では不要です。WordPress からの再取得・再生成が必要なときだけ使います。

| スクリプト | 用途 |
|---|---|
| `scripts/archive-site.mjs` | 現行サイトをクロールして `_archive/` に保存（移植の「正」） |
| `scripts/posts-to-markdown.mjs` | アーカイブHTMLからニュース記事を Markdown 化 |
| `scripts/extract-extra-pages.mjs` | 複数ページ投稿・LP 等の隠れページを生成 |
| `scripts/linkcheck.mjs` | `dist/` の内部リンク・アセット切れを検査（`npm run build` 後に実行） |

```bash
npm run build && node scripts/linkcheck.mjs    # リンク切れチェック
```

---

## ドキュメント

- 設計書: [`docs/superpowers/specs/`](docs/superpowers/specs/)
- 実装計画: [`docs/superpowers/plans/`](docs/superpowers/plans/)
- 移行チェックリスト（URL/SEO 突き合わせ表）: [`docs/superpowers/migration-checklist.md`](docs/superpowers/migration-checklist.md)

## 外部リンク

- 公式サイト: https://www.pixelheroes-dao.com/
- Discord: https://discord.com/invite/psZpxxybcY
- X (Twitter): https://twitter.com/pixelheroes_nft
