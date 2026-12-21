import React, { useState } from "react";
import {
  Link,
  useParams,
  useSearchParams,
  useLocation,
} from "react-router-dom";
import {
  SlidersHorizontal,
  X,
  ArrowUpRight,
  Heart,
  ShoppingBag,
  MessageCircle,
  ZoomIn,
  Scale,
} from "lucide-react";
import { useStore, api, money } from "./store";
import {
  PageTitle,
  ProductGrid,
  Empty,
  Button,
  Modal,
  Field,
  Heading,
} from "./ui";
import { WhatsApp, InquiryForm } from "./Shopping";
export function Shop() {
  const { data } = useStore(),
    { slug } = useParams(),
    location = useLocation();
  const [params, setParams] = useSearchParams(),
    [mobile, setMobile] = useState(false);
  const category = location.pathname.startsWith("/sports/")
    ? data.categories.find((c) => c.slug === slug)
    : null;
  const brand = location.pathname.startsWith("/brands/")
    ? data.brands.find((b) => b.slug === slug)
    : null;
  const isNew = location.pathname === "/new-arrivals",
    isOffer = location.pathname === "/offers";
  const selected = params.get("category") || category?.id;
  const set = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    value ? next.set(key, value) : next.delete(key);
    setParams(next);
  };
  const descendants = (id: string): string[] => [
    id,
    ...data.categories
      .filter((c) => c.parent === id)
      .flatMap((c) => descendants(c.id)),
  ];
  let products = data.products.filter(
    (p) =>
      (!selected ||
        descendants(selected).includes(p.category) ||
        descendants(selected).includes(p.subcategory)) &&
      (!brand || p.brand === brand.id) &&
      (!params.get("brand") || p.brand === params.get("brand")) &&
      (!isNew || p.new) &&
      (!isOffer || p.salePrice != null) &&
      (!params.get("q") ||
        (p.name + " " + p.sku + " " + p.description + " " + p.category)
          .toLowerCase()
          .includes(params.get("q")!.toLowerCase())) &&
      (!params.get("min") ||
        (p.salePrice ?? p.price) >= Number(params.get("min"))) &&
      (!params.get("max") ||
        (p.salePrice ?? p.price) <= Number(params.get("max"))) &&
      (!params.get("stock") || p.variants.some((v) => v.stock > 0)) &&
      (!params.get("variant") ||
        p.variants.some((v) => v.label === params.get("variant"))),
  );
  const sort = params.get("sort") || "relevance";
  products.sort((a, b) =>
    sort === "low"
      ? (a.salePrice ?? a.price) - (b.salePrice ?? b.price)
      : sort === "high"
        ? (b.salePrice ?? b.price) - (a.salePrice ?? a.price)
        : sort === "new"
          ? b.created.localeCompare(a.created)
          : Number(b.featured) - Number(a.featured),
  );
  const filters = (
    <>
      <div className="row">
        <h3>Refine your game</h3>
        <button className="link-button" onClick={() => setParams({})}>
          Reset
        </button>
      </div>
      <div className="filter-group">
        <h4>SPORT</h4>
        <button
          className={!selected ? "active" : ""}
          onClick={() => set("category", "")}
        >
          All sports <span>{data.products.length}</span>
        </button>
        {data.categories
          .filter((c) => !c.parent)
          .map((c) => (
            <button
              key={c.id}
              className={selected === c.id ? "active" : ""}
              onClick={() => set("category", c.id)}
            >
              {c.name}
              <span>
                {data.products.filter((p) => p.category === c.id).length}
              </span>
            </button>
          ))}
      </div>
      <div className="filter-group">
        <h4>PRICE RANGE · LKR</h4>
        <div className="range-inputs">
          <Field
            label="Minimum"
            type="number"
            min="0"
            placeholder="0"
            value={params.get("min") || ""}
            onChange={(e) => set("min", e.target.value)}
          />
          <Field
            label="Maximum"
            type="number"
            min="0"
            placeholder="Any"
            value={params.get("max") || ""}
            onChange={(e) => set("max", e.target.value)}
          />
        </div>
      </div>
      <Field label="Brand">
        <select
          value={params.get("brand") || ""}
          onChange={(e) => set("brand", e.target.value)}
        >
          <option value="">All brands</option>
          {data.brands.map((b) => (
            <option value={b.id} key={b.id}>
              {b.name}
              {b.confirmed ? "" : " (unconfirmed)"}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Option">
        <select
          value={params.get("variant") || ""}
          onChange={(e) => set("variant", e.target.value)}
        >
          <option value="">All options</option>
          {[
            ...new Set(
              data.products.flatMap((p) => p.variants.map((v) => v.label)),
            ),
          ].map((v: string) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </Field>
      <label className="checkbox">
        <input
          type="checkbox"
          checked={!!params.get("stock")}
          onChange={(e) => set("stock", e.target.checked ? "1" : "")}
        />{" "}
        In stock only
      </label>
    </>
  );
  return (
    <div className="page-wrap">
      <div className="breadcrumbs">
        <Link to="/">Home</Link>
        <span>/</span>
        <span>{category?.name || brand?.name || "Shop"}</span>
      </div>
      <PageTitle
        eyebrow={category ? "FIND YOUR GAME" : "THE STEPON COLLECTION"}
        title={(
          category?.name ||
          brand?.name ||
          (isNew
            ? "NEW ARRIVALS"
            : isOffer
              ? "SPECIAL OFFERS"
              : "GEAR FOR YOUR GAME.")
        ).toUpperCase()}
        text={
          brand && !brand.confirmed
            ? "Suggested brand collection. Stock has not yet been confirmed by the owner."
            : data.settings.demo
              ? "Explore our sample catalogue. Prices, stock and offers are for demonstration."
              : "Find the equipment for your next session."
        }
      />
      {category && (
        <div className="category-pills">
          {data.categories
            .filter((c) => c.parent === category.id)
            .map((c) => (
              <button
                key={c.id}
                onClick={() => set("category", c.id)}
                className={selected === c.id ? "active" : ""}
              >
                {c.name}
              </button>
            ))}
        </div>
      )}
      <div className="shop-layout">
        <aside className="filters">{filters}</aside>
        <div className="shop-results">
          <div className="results-top">
            <p>
              <strong>{products.length}</strong> products{" "}
              {params.get("q") && `for “${params.get("q")}”`}
            </p>
            <button
              className="btn outline mobile-filter"
              onClick={() => setMobile(true)}
            >
              <SlidersHorizontal size={16} />
              Filters
            </button>
            <label>
              Sort by{" "}
              <select
                aria-label="Sort products"
                value={sort}
                onChange={(e) => set("sort", e.target.value)}
              >
                <option value="relevance">Featured</option>
                <option value="new">Newest</option>
                <option value="low">Price: low to high</option>
                <option value="high">Price: high to low</option>
              </select>
            </label>
          </div>
          {params.size > 0 && (
            <div className="active-filters">
              {[...params]
                .filter(([k]) => k !== "sort")
                .map(([k, v]) => (
                  <button key={k} onClick={() => set(k, "")}>
                    {k}:{" "}
                    {data.categories.find((c) => c.id === v)?.name ||
                      data.brands.find((b) => b.id === v)?.name ||
                      v}
                    <X size={12} />
                  </button>
                ))}
            </div>
          )}
          {products.length ? (
            <ProductGrid products={products} />
          ) : (
            <Empty
              title="No matches this time."
              text="Try a different search or clear your filters."
              to={null}
            />
          )}
        </div>
      </div>
      {mobile && (
        <Modal title="Filter the collection" onClose={() => setMobile(false)}>
          <div className="mobile-filter-content">{filters}</div>
          <Button onClick={() => setMobile(false)}>
            Show {products.length} products
          </Button>
        </Modal>
      )}
    </div>
  );
}
export function Collections({ brands = false }: any) {
  const { data } = useStore();
  const rows = brands ? data.brands : data.categories.filter((c) => !c.parent);
  return (
    <div className="page-wrap">
      <PageTitle
        title={brands ? "FIND YOUR BRAND." : "FIND YOUR GAME."}
        text={
          brands
            ? "Suggested catalogue brands. Product availability and dealership status are not implied."
            : "From the pitch to the pool. There’s a sport for everyone."
        }
      />
      <div className={brands ? "brand-collections" : "collection-grid"}>
        {rows.map((c) => (
          <Link key={c.id} to={(brands ? "/brands/" : "/sports/") + c.slug}>
            {brands && c.logo && (
              <img
                className="collection-brand-logo"
                src={c.logo}
                alt={c.name + " logo"}
              />
            )}
            {!brands && <img src={c.image} alt={c.name} loading="lazy" />}
            <div>
              <h2>{c.name}</h2>
              <ArrowUpRight />
            </div>
            {brands && (
              <p>
                {c.confirmed
                  ? "Generic sample equipment"
                  : "Availability to be confirmed"}
              </p>
            )}
          </Link>
        ))}
      </div>
    </div>
  );
}
export function Product() {
  const { slug } = useParams(),
    { data, add, wishlist, wish, toggleCompare, user, setToast } = useStore();
  const p = data.products.find((p) => p.slug === slug);
  const [variant, setVariant] = useState(""),
    [qty, setQty] = useState(1),
    [gallery, setGallery] = useState(0),
    [zoom, setZoom] = useState(false),
    [whatsapp, setWhatsapp] = useState(false),
    [stock, setStock] = useState(false);
  if (!p)
    return (
      <Empty
        title="This product isn’t available."
        text="It may be unpublished or hidden from this catalogue."
      />
    );
  const v = p.variants.find((v) => v.id === variant) || p.variants[0],
    price = (p.salePrice ?? p.price) + (v.priceAdjustment || 0),
    reviews = data.reviews.filter((r) => r.productId === p.id);
  const related = data.products
    .filter(
      (x) =>
        x.id !== p.id &&
        (p.related?.includes(x.id) || x.category === p.category),
    )
    .slice(0, 4);
  return (
    <div className="page-wrap">
      <div className="breadcrumbs">
        <Link to="/shop">Shop</Link>
        <span>/</span>
        <Link to={"/sports/" + p.category}>
          {data.categories.find((c) => c.id === p.category)?.name}
        </Link>
        <span>/</span>
        <span>{p.name}</span>
      </div>
      <div className="product-detail">
        <div>
          <button
            className="detail-image"
            aria-label="Zoom product photograph"
            onClick={() => setZoom(true)}
          >
            <img
              src={p.images[gallery]?.url || p.images[0]?.url}
              alt={p.images[gallery]?.alt || p.name}
            />
            <ZoomIn />
          </button>
          <div className="gallery-thumbs">
            {p.images.map((img, i) => (
              <button
                key={i}
                aria-label={"View photograph " + (i + 1)}
                onClick={() => setGallery(i)}
                className={gallery === i ? "active" : ""}
              >
                <img src={img.url} alt={img.alt} />
              </button>
            ))}
          </div>
          <small className="muted">
            {p.demo
              ? "Licensed generic photograph. Exact shop product not confirmed."
              : ""}
          </small>
        </div>
        <div className="detail-info">
          <p className="eyebrow red">
            {data.brands.find((b) => b.id === p.brand)?.name} · {p.sku}
          </p>
          <h1>{p.name}</h1>
          <p className="detail-price">
            {money(price)}
            {p.salePrice != null && (
              <del>{money(p.price + (v.priceAdjustment || 0))}</del>
            )}
          </p>
          {p.demo && (
            <p className="notice">
              Demo product · Sample price, options and inventory.
            </p>
          )}
          <p>{p.description}</p>
          <Field label="Choose your option">
            <select
              value={v.id}
              onChange={(e) => {
                setVariant(e.target.value);
                setQty(1);
              }}
            >
              {p.variants.map((v) => (
                <option value={v.id} key={v.id}>
                  {v.label}
                  {v.stock ? "" : " — out of stock"}
                </option>
              ))}
            </select>
          </Field>
          <p className={v.stock ? "stock" : "red"}>
            {v.stock
              ? `${v.stock} available in ${p.demo ? "demo " : ""}stock`
              : "This option is out of stock"}
          </p>
          <div className="buy-row">
            <Field
              label="Quantity"
              type="number"
              min="1"
              max={v.stock || 1}
              value={qty}
              onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))}
            />
            <Button
              disabled={!v.stock || qty > v.stock}
              onClick={() => add(p, v.id, qty)}
            >
              <ShoppingBag size={18} />
              Add to kit
            </Button>
            <button
              className="btn outline"
              aria-label="Save to wishlist"
              onClick={() => wish(p.id)}
            >
              <Heart
                size={19}
                fill={wishlist.includes(p.id) ? "currentColor" : "none"}
              />
            </button>
          </div>
          {v.stock ? (
            <Button
              className="outline full"
              onClick={() => setWhatsapp(true)}
              disabled={qty > v.stock}
            >
              <MessageCircle size={18} />
              Ask about this on WhatsApp
            </Button>
          ) : (
            <Button className="outline full" onClick={() => setStock(true)}>
              Request a back-in-stock update
            </Button>
          )}
          <button
            className="text-link compare-link"
            onClick={() => toggleCompare(p)}
          >
            <Scale size={16} /> Add to compare
          </button>
          <div className="detail-service">
            Island-wide delivery · Charges to be confirmed
            <br />
            Questions? Call {data.settings.phone}
          </div>
        </div>
      </div>
      <div className="detail-tabs">
        <section>
          <h2>The details</h2>
          <dl>
            {Object.entries(p.specifications || {}).map(([k, v]: any) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section>
          <h2>From the players</h2>
          {reviews.length ? (
            reviews.map((r) => (
              <article key={r.id}>
                <strong>
                  {r.name} · {r.rating}/5
                </strong>
                <p>{r.body}</p>
              </article>
            ))
          ) : (
            <p className="muted">
              No reviews yet. Only authentic submitted reviews appear after
              moderation.
            </p>
          )}
          {user ? (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                try {
                  await api("/reviews", "POST", {
                    productId: p.id,
                    rating: Number(fd.get("rating")),
                    body: fd.get("body"),
                  });
                  setToast("Thank you. Your review is awaiting moderation.");
                  e.currentTarget?.reset();
                } catch (e) {
                  setToast(e.message);
                }
              }}
            >
              <Field label="Your rating">
                <select name="rating">
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n} / 5
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Your experience">
                <textarea
                  name="body"
                  minLength={10}
                  maxLength={2000}
                  required
                />
              </Field>
              <Button className="outline">Submit review</Button>
            </form>
          ) : (
            <Link className="text-link" to="/account">
              Sign in to leave a review <ArrowUpRight size={15} />
            </Link>
          )}
        </section>
      </div>
      {related.length > 0 && (
        <section className="related">
          <Heading title="KEEP YOUR KIT READY" />
          <ProductGrid products={related} />
        </section>
      )}
      {zoom && (
        <Modal title={p.name} onClose={() => setZoom(false)} wide>
          <img
            className="zoom-image"
            src={p.images[gallery]?.url}
            alt={p.images[gallery]?.alt}
          />
        </Modal>
      )}
      {whatsapp && (
        <WhatsApp
          items={[{ productId: p.id, variantId: v.id, quantity: qty }]}
          onClose={() => setWhatsapp(false)}
        />
      )}{" "}
      {stock && (
        <Modal title="First to know" onClose={() => setStock(false)}>
          <p>
            Leave your details for staff follow-up. Automatic notifications are
            not connected.
          </p>
          <InquiryForm
            type="stock"
            productId={p.id}
            defaultMessage={`Please let me know when ${p.name} (${v.label}) is available.`}
          />
        </Modal>
      )}
    </div>
  );
}
export function Wishlist() {
  const { data, wishlist } = useStore();
  const products = data.products.filter((p) => wishlist.includes(p.id));
  return (
    <div className="page-wrap">
      <PageTitle
        title="SAVED FOR YOUR NEXT GAME."
        text={`${products.length} items in your wishlist`}
      />
      {products.length ? (
        <ProductGrid products={products} />
      ) : (
        <Empty title="Your wishlist is warming up." />
      )}
    </div>
  );
}
export function Compare() {
  const { data, compare, setCompare } = useStore();
  const products = data.products.filter((p) => compare.includes(p.id));
  return (
    <div className="page-wrap">
      <PageTitle
        title="FIND YOUR FIT."
        text="Compare up to three products from the same sport."
      />
      {products.length ? (
        <div className="compare-grid">
          {products.map((p) => (
            <article key={p.id}>
              <img src={p.images[0].url} alt={p.name} />
              <h2>{p.name}</h2>
              <p>{money(p.salePrice ?? p.price)}</p>
              <p>{p.variants.map((v) => v.label).join(" · ")}</p>
              {Object.entries(p.specifications || {}).map(([k, v]: any) => (
                <p key={k}>
                  <strong>{k}:</strong> {v}
                </p>
              ))}
              <Button to={"/product/" + p.slug}>View product</Button>
              <button
                className="link-button"
                onClick={() => setCompare(compare.filter((id) => id !== p.id))}
              >
                Remove
              </button>
            </article>
          ))}
        </div>
      ) : (
        <Empty
          title="Choose your contenders."
          text="Use the compare control on products from the same sport."
        />
      )}
    </div>
  );
}
