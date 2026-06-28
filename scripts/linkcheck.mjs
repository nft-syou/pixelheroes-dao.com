// scripts/linkcheck.mjs — dist 配下の内部リンク/アセット参照の存在を検査する。
// 内部 href（ページ）と src（画像等）が dist 内に実在するかを確認し、壊れている参照を報告する。
import { readdir, readFile, access } from "node:fs/promises";
import { join, normalize } from "node:path";

const DIST = "dist";

const walk = async (d) =>
  (
    await Promise.all(
      (await readdir(d, { withFileTypes: true })).map((e) =>
        e.isDirectory() ? walk(join(d, e.name)) : Promise.resolve([join(d, e.name)])
      )
    )
  ).flat();

const exists = async (p) => {
  try {
    await access(normalize(p));
    return true;
  } catch {
    return false;
  }
};

const htmls = (await walk(DIST)).filter((f) => f.endsWith(".html"));
const brokenPages = new Map(); // ref -> Set(files)
const brokenAssets = new Map();

for (const f of htmls) {
  const html = await readFile(f, "utf8");
  // root-relative href/src only (internal). strip query/hash.
  const refs = [...html.matchAll(/(?:href|src)=["'](\/[^"'>]*)["']/g)].map((m) => m[1]);
  for (const raw of refs) {
    if (raw.startsWith("//")) continue; // protocol-relative external URL
    const ref = raw.split("#")[0].split("?")[0];
    if (!ref || ref === "/") continue;
    if (/\.(xml|txt)$/.test(ref)) continue;
    const isAsset = /\.[a-z0-9]{2,5}$/i.test(ref) && !ref.endsWith("/");
    const target = ref.endsWith("/") ? join(DIST, ref, "index.html") : join(DIST, ref);
    if (!(await exists(target))) {
      const map = isAsset ? brokenAssets : brokenPages;
      if (!map.has(ref)) map.set(ref, new Set());
      map.get(ref).add(f.replace(/\\/g, "/"));
    }
  }
}

const report = (label, map) => {
  console.log(`\n=== ${label}: ${map.size} broken ===`);
  for (const [ref, files] of [...map.entries()].sort()) {
    console.log(`  ${ref}\n     ← ${[...files].slice(0, 3).join(", ")}${files.size > 3 ? ` (+${files.size - 3} more)` : ""}`);
  }
};

report("BROKEN INTERNAL PAGE LINKS", brokenPages);
report("BROKEN LOCAL ASSET REFS", brokenAssets);

const total = brokenPages.size + brokenAssets.size;
console.log(`\n${total === 0 ? "OK: no broken internal links/assets" : `FOUND ${total} broken refs (${brokenPages.size} pages, ${brokenAssets.size} assets)`}`);
process.exit(total === 0 ? 0 : 1);
