import fs from "node:fs";
import { list, get, put, transaction } from "./db.mjs";
const brands = JSON.parse(
  fs.readFileSync(new URL("./brands.json", import.meta.url), "utf8"),
);
export function installBrandCatalogue() {
  if (get("migrations", "sports-brand-logos-v1")) return;
  transaction(() => {
    const existing = list("brands");
    const ids = brands.map((brand) => {
      const old = existing.find((b) => b.slug === brand.slug);
      const record = {
        visible: true,
        confirmed: false,
        description: "Explore this brand's collection.",
        ...old,
        id: old?.id || "brand-" + brand.slug,
        ...brand,
      };
      put("brands", record);
      return record.id;
    });
    const settings = get("settings", "site");
    if (settings) put("settings", { ...settings, homeBrands: ids });
    put("migrations", { id: "sports-brand-logos-v1", applied: true });
  });
}
