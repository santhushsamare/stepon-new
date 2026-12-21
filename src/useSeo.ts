import { useEffect } from "react";
export function useSeo(path: string, data: any) {
  useEffect(() => {
    const p = path.startsWith("/product/")
      ? data.products.find((p) => p.slug === path.split("/")[2])
      : null;
    const page = data.content.find((p) => p.id === path.split("/").pop());
    const category = path.startsWith("/sports/")
      ? data.categories.find((c) => c.slug === path.split("/")[2])
      : null;
    const title =
      p?.seoTitle ||
      p?.name ||
      page?.title ||
      category?.name ||
      (path === "/" ? "Gear Up. Play On." : path.slice(1).replaceAll("-", " "));
    const description =
      p?.seoDescription ||
      page?.excerpt ||
      category?.description ||
      "Stepon Sports, Kegalle. Explore sports equipment and request an order with island-wide delivery in Sri Lanka.";
    document.title = title + " | Stepon Sports";
    for (const [name, content] of [
      ["description", description],
      ["og:title", document.title],
      ["og:description", description],
      ["og:type", p ? "product" : "website"],
      ["og:url", window.location.href],
      [
        "og:image",
        window.location.origin +
          (p?.images[0]?.url || "/media/hero/cricket.webp"),
      ],
    ]) {
      const attr = name.startsWith("og:") ? "property" : "name";
      let el = document.querySelector(`meta[${attr}="${name}"]`);
      if (!el) {
        el = document.createElement("meta");
        el.setAttribute(attr, name);
        document.head.append(el);
      }
      el.setAttribute("content", content);
    }
    document.getElementById("product-schema")?.remove();
    if (p && !p.demo) {
      const el = document.createElement("script");
      el.id = "product-schema";
      el.type = "application/ld+json";
      el.textContent = JSON.stringify({
        "@context": "https://schema.org",
        "@type": "Product",
        name: p.name,
        sku: p.sku,
        description: p.description,
        image: p.images.map((i) => window.location.origin + i.url),
      });
      document.head.append(el);
    }
    return () => document.getElementById("product-schema")?.remove();
  }, [path, data]);
}
