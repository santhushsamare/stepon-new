import fs from "node:fs/promises";
import { get, put, list } from "../server/db.mjs";
const cricket = get("heroes", "cricket");
if (cricket && cricket.position === "65% 50%")
  put("heroes", { ...cricket, position: "65% 0%" });
const cols = [
  "id",
  "name",
  "slug",
  "sku",
  "category",
  "brand",
  "price",
  "salePrice",
  "description",
  "published",
  "demo",
  "variants",
  "images",
];
const product = list("products").find((p) => p.id === "demo-2");
const cell = (v) =>
  '"' +
  String(typeof v === "object" ? JSON.stringify(v) : (v ?? "")).replaceAll(
    '"',
    '""',
  ) +
  '"';
await fs.writeFile(
  "public/catalogue-template.csv",
  cols.join(",") + "\n" + cols.map((k) => cell(product[k])).join(",") + "\n",
);
await fs.mkdir("public/fonts", { recursive: true });
await fs.copyFile(
  "node_modules/@fontsource/inter/LICENSE",
  "public/fonts/Inter-OFL.txt",
);
await fs.copyFile(
  "node_modules/@fontsource/barlow-condensed/LICENSE",
  "public/fonts/Barlow-Condensed-OFL.txt",
);
console.log("CSV template, font licenses and hero crop prepared.");
