import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";

import cloudflare from "@astrojs/cloudflare";

export default defineConfig({
  site: "https://www.pixelheroes-dao.com",
  trailingSlash: "always",
  build: { format: "directory" },
  integrations: [sitemap()],
  output: "hybrid",
  adapter: cloudflare()
});