// WP の category 名（/wp-json/wp/v2/categories 由来）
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

// WP category ID（SWELL のカテゴリー色分け data-cat-id 用）
export const CATEGORY_IDS: Record<string, number> = {
  dao: 9,
  event: 14,
  info: 7,
  project: 8,
  phx: 22,
  phs: 23,
  pcnh: 18,
  villans: 15,
};
