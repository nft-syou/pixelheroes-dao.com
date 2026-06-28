// scripts/posts-to-markdown.mjs
// _archive の各記事HTMLから .post_content を Markdown 化し、
// 日付/カテゴリは WP REST API 由来の確定マップ(META)から付与する。
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { parse } from "node-html-parser";
import { NodeHtmlMarkdown } from "node-html-markdown";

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
  // SWELL のテンプレート由来チャンク(目次/関連記事リスト)を本文DOMから除去。
  // - 目次: アーカイブで内部リンクが剥がれ見出し「目次」だけ残るため .p-toc を丸ごと削除。
  // - 関連記事: 本文埋め込みの投稿リスト(.p-postListWrap/.p-postList)と関連記事(.p-relatedPosts)を削除。
  el.querySelectorAll(".p-toc, .p-postListWrap, .p-postList, .p-relatedPosts").forEach((n) => n.remove());
  // SWELL lazyload を解除: プレースホルダ src(data:gif)を実URL(data-src)へ戻す。
  // これをしないと本文画像がすべて欠落する。data-srcset も実URLへ。
  el.querySelectorAll("img").forEach((img) => {
    const ds = img.getAttribute("data-src");
    if (ds) img.setAttribute("src", ds);
    const dss = img.getAttribute("data-srcset");
    if (dss) img.setAttribute("srcset", dss);
  });
  const rawMd = nhm.translate(el.innerHTML).trim();
  const md = rawMd.replace(/https?:\/\/www\.pixelheroes-dao\.com/g, "");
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
