import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  Layers,
  Tag,
  Image,
  FileText,
  ShoppingBag,
  Users,
  MessageSquare,
  Settings,
  Ticket,
  Star,
  LogOut,
  ArrowUpRight,
  Plus,
  Search,
  Download,
  Upload,
  Trash2,
  Save,
  Menu,
  X,
  BarChart3,
} from "lucide-react";
import { api, useStore, money } from "./store";
import { Login } from "./Pages";
import { Button, Field, Modal } from "./ui";
const modules = [
  ["overview", "Overview", LayoutDashboard],
  ["products", "Products", Package],
  ["categories", "Categories", Layers],
  ["brands", "Brands", Tag],
  ["heroes", "Hero slideshow", Image],
  ["content", "Pages & playbook", FileText],
  ["orders", "Orders", ShoppingBag],
  ["customers", "Customers", Users],
  ["inquiries", "Inquiries", MessageSquare],
  ["reviews", "Reviews", Star],
  ["coupons", "Promo codes", Ticket],
  ["settings", "Store settings", Settings],
  ["reports", "Sales reports", BarChart3],
] as const;
const blank = (kind: string): any => {
  const id = crypto.randomUUID();
  return (
    {
      products: {
        id,
        name: "",
        slug: "",
        sku: "",
        category: "cricket",
        subcategory: "",
        brand: "generic",
        price: 0,
        salePrice: null,
        description: "",
        specifications: {},
        variants: [
          { id: "v1", label: "Standard", stock: 0, priceAdjustment: 0 },
        ],
        images: [],
        featured: false,
        new: false,
        published: false,
        demo: false,
        related: [],
        seoTitle: "",
        seoDescription: "",
        created: new Date().toISOString(),
      },
      categories: {
        id,
        name: "",
        slug: "",
        parent: "",
        description: "",
        image: "",
        order: 0,
        visible: true,
      },
      brands: {
        id,
        name: "",
        slug: "",
        description: "",
        visible: true,
        confirmed: false,
      },
      heroes: {
        id,
        word: "CRICKET",
        headline: "GEAR UP FOR",
        eyebrow: "FOR THE LOVE OF THE GAME",
        subtitle: "",
        image: "",
        alt: "",
        cta: "Shop now",
        link: "/shop",
        position: "60% 50%",
        mobilePosition: "50% 50%",
        visible: false,
        order: 0,
      },
      content: {
        id,
        kind: "page",
        title: "",
        body: "",
        excerpt: "",
        image: "",
        published: false,
      },
      coupons: {
        id,
        code: "",
        type: "percent",
        value: 10,
        min: 0,
        enabled: false,
        demo: false,
        expires: "2027-12-31",
        limit: 0,
        used: 0,
      },
    }[kind] || { id }
  );
};
export function Admin() {
  const { user, setUser, refresh, setToast, data } = useStore();
  const [module, setModule] = useState("overview"),
    [records, setRecords] = useState<{ module: string; rows: any[] }>({
      module: "",
      rows: [],
    }),
    [overview, setOverview] = useState<any>(null),
    [loading, setLoading] = useState(false),
    [error, setError] = useState(""),
    [query, setQuery] = useState(""),
    [edit, setEdit] = useState<any>(null),
    [mobile, setMobile] = useState(false),
    [importing, setImporting] = useState(false),
    [remove, setRemove] = useState<any>(null);
  async function load() {
    setLoading(true);
    setError("");
    try {
      if (module === "overview" || module === "reports")
        setOverview(await api("/admin/overview"));
      else setRecords({ module, rows: await api("/admin/" + module) });
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    if (user?.role === "admin") load();
  }, [user, module]);
  if (!user || user.role !== "admin")
    return (
      <div className="admin-login">
        <Link to="/">
          <img src="/logo.svg" width="190" alt="Stepon Sports" />
        </Link>
        <Login admin />
        <Link to="/" className="text-link">
          Return to storefront
          <ArrowUpRight size={16} />
        </Link>
      </div>
    );
  const title = modules.find((m) => m[0] === module)?.[1];
  const filtered = (records.module === module ? records.rows : []).filter((r) =>
    JSON.stringify(r).toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <div className="admin-shell">
      <aside className={"admin-sidebar " + (mobile ? "open" : "")}>
        <Link className="admin-logo" to="/">
          <img src="/logo-white.svg" width="166" alt="Stepon Sports" />
          <span>STORE MANAGEMENT</span>
        </Link>
        <nav>
          {modules.map(([id, name, Icon]) => (
            <button
              key={id}
              className={module === id ? "active" : ""}
              onClick={() => {
                setModule(id);
                setQuery("");
                setMobile(false);
              }}
            >
              <Icon size={18} />
              {name}
            </button>
          ))}
        </nav>
        <div className="admin-sidebar-bottom">
          <Link to="/" target="_blank">
            View storefront
            <ArrowUpRight size={16} />
          </Link>
          <button
            onClick={async () => {
              await api("/auth/logout", "POST");
              setUser(null);
            }}
          >
            <LogOut size={16} />
            Sign out
          </button>
        </div>
      </aside>
      <div className="admin-main">
        <header className="admin-top">
          <button
            className="icon-btn admin-menu"
            aria-label="Toggle admin menu"
            onClick={() => setMobile(!mobile)}
          >
            {mobile ? <X /> : <Menu />}
          </button>
          <span>STEPON / {title?.toUpperCase()}</span>
          <div>
            <span className="demo-chip">
              {data.settings.demo ? "PRIVATE DEMO" : "LIVE CATALOGUE"}
            </span>
            <span className="admin-avatar">{user.name.slice(0, 1)}</span>
          </div>
        </header>
        <div className="admin-body">
          <div className="admin-page-title">
            <div>
              <p className="eyebrow red">YOUR STORE, AT A GLANCE</p>
              <h1>{title}</h1>
            </div>
            {![
              "overview",
              "reports",
              "orders",
              "customers",
              "settings",
              "reviews",
              "inquiries",
            ].includes(module) && (
              <Button onClick={() => setEdit(blank(module))}>
                <Plus size={17} />
                Add{" "}
                {module === "heroes"
                  ? "slide"
                  : module === "content"
                    ? "page"
                    : module.slice(0, -1)}
              </Button>
            )}
          </div>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          {loading ? (
            <div className="loading">Loading store records…</div>
          ) : (module === "overview" || module === "reports") && overview ? (
            <>
              <div className="metric-grid">
                {[
                  [
                    "Order requests",
                    overview.orders,
                    `${overview.demoOrders} demo requests`,
                  ],
                  [
                    "Pending requests",
                    overview.pending,
                    "Awaiting shop confirmation",
                  ],
                  [
                    "Recorded paid revenue",
                    money(overview.revenue),
                    "Excludes demo and cancelled orders",
                  ],
                  [
                    "Catalogue products",
                    overview.products,
                    `${overview.lowStock.length} with low-stock options`,
                  ],
                ].map(([t, n, d]) => (
                  <div className="metric" key={t}>
                    <span>{t}</span>
                    <strong>{n}</strong>
                    <small>{d}</small>
                  </div>
                ))}
              </div>
              <div className="admin-two">
                <section className="panel">
                  <div className="row">
                    <h2>Recent order requests</h2>
                    <button
                      className="link-button"
                      onClick={() => setModule("orders")}
                    >
                      View all
                    </button>
                  </div>
                  {overview.recent.length ? (
                    overview.recent.map((o) => (
                      <button
                        className="admin-order-row"
                        key={o.id}
                        onClick={() => {
                          setModule("orders");
                          setEdit(o);
                        }}
                      >
                        <strong>
                          {o.id}
                          <small>{o.customer.name}</small>
                        </strong>
                        <span className="status">{o.status}</span>
                        <span>{money(o.total ?? o.beforeDelivery)}</span>
                      </button>
                    ))
                  ) : (
                    <div className="admin-empty">
                      <ShoppingBag size={30} />
                      <h3>Your first order starts here.</h3>
                      <p>New storefront requests will appear in this space.</p>
                    </div>
                  )}
                </section>
                <section className="panel">
                  <h2>Keep the game going</h2>
                  <p className="muted">Options at or below 3 units</p>
                  {overview.lowStock.slice(0, 7).map((p) => (
                    <button
                      className="stock-row"
                      key={p.id}
                      onClick={() => {
                        setModule("products");
                        setEdit(p);
                      }}
                    >
                      <img src={p.images[0]?.url} alt="" />
                      <div>
                        <strong>{p.name}</strong>
                        <small>
                          {p.variants
                            .filter((v) => v.stock <= 3)
                            .map((v) => `${v.label}: ${v.stock}`)
                            .join(" · ")}
                        </small>
                      </div>
                      <ArrowUpRight size={17} />
                    </button>
                  ))}
                </section>
              </div>
              <div className="admin-notice">
                <h3>A clear view of your store</h3>
                <p>
                  Revenue includes only non-demo orders explicitly marked paid.
                  Payment is never inferred from a WhatsApp click. Delivery
                  charges remain pending until configured or confirmed on an
                  order.
                </p>
                <Button
                  className="outline"
                  onClick={() => setModule("settings")}
                >
                  Review store settings
                </Button>
              </div>
            </>
          ) : (
            <>
              <div className="admin-toolbar">
                <div className="admin-search">
                  <Search size={17} />
                  <input
                    aria-label={"Search " + module}
                    placeholder={"Search " + title?.toLowerCase() + "…"}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </div>
                <span>{filtered.length} records</span>
                {["products", "orders"].includes(module) && (
                  <a
                    className="btn outline small"
                    href={"/api/admin/export/" + module}
                  >
                    <Download size={16} />
                    Export CSV
                  </a>
                )}
                {module === "products" && (
                  <Button
                    className="outline small"
                    onClick={() => setImporting(true)}
                  >
                    <Upload size={16} />
                    Import CSV
                  </Button>
                )}
              </div>
              {module === "settings" && (
                <div className="admin-notice">
                  <h3>Ready for the owner’s finishing touches</h3>
                  <p>
                    Manage contact details, home section order and visibility,
                    social links, delivery rates and offline payments. Online
                    providers stay unavailable until an official server
                    integration is installed. Turn on “hideDemo” before
                    disabling demo mode.
                  </p>
                </div>
              )}
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>{module === "orders" ? "Order" : "Record"}</th>
                      <th>Details</th>
                      <th>Status</th>
                      <th>Manage</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((r) => (
                      <tr key={r.id}>
                        <td>
                          <div className="record-title">
                            {r.images?.[0] && (
                              <img src={r.images[0].url} alt="" />
                            )}
                            <span>
                              <strong>
                                {r.name || r.title || r.word || r.code || r.id}
                              </strong>
                              <small>{r.sku || r.email || r.id}</small>
                            </span>
                          </div>
                        </td>
                        <td>
                          {module === "orders" ? (
                            <>
                              {r.customer.name}
                              <br />
                              {money(r.total ?? r.beforeDelivery)} ·{" "}
                              {r.paymentStatus}
                            </>
                          ) : module === "products" ? (
                            <>
                              {money(r.salePrice ?? r.price)}
                              <br />
                              {r.variants.reduce((n, v) => n + v.stock, 0)}{" "}
                              units
                            </>
                          ) : module === "customers" ? (
                            `${r.orders.length} orders · ${r.role}`
                          ) : module === "inquiries" ? (
                            `${r.type} · ${r.phone}`
                          ) : (
                            r.description?.slice(0, 70) ||
                            r.kind ||
                            r.subtitle ||
                            "Editable store record"
                          )}
                        </td>
                        <td>
                          <span className="status">
                            {r.status ||
                              (r.published === false
                                ? "Draft"
                                : r.visible === false
                                  ? "Hidden"
                                  : r.demo
                                    ? "Demo"
                                    : "Active")}
                          </span>
                        </td>
                        <td>
                          <button
                            className="link-button"
                            onClick={() => setEdit(r)}
                          >
                            {module === "customers" ? "View" : "Edit"}
                          </button>
                          {!["orders", "customers", "settings"].includes(
                            module,
                          ) && (
                            <button
                              className="icon-btn"
                              aria-label={"Delete " + (r.name || r.id)}
                              onClick={() => setRemove(r)}
                            >
                              <Trash2 size={15} />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {!filtered.length && (
                  <div className="admin-empty">
                    <Package size={28} />
                    <h3>No records yet.</h3>
                    <p>New items will appear here as the store grows.</p>
                  </div>
                )}
              </div>
            </>
          )}
          {edit && (
            <Editor
              kind={module}
              record={edit}
              onClose={() => setEdit(null)}
              onSave={async () => {
                setEdit(null);
                await load();
                await refresh();
                setToast("Changes saved to your store.");
              }}
            />
          )}
          {remove && (
            <Modal title="Delete this record?" onClose={() => setRemove(null)}>
              <p>
                {remove.name || remove.title || remove.id} will be removed.
                Orders retain their original item snapshots.
              </p>
              <Button
                onClick={async () => {
                  try {
                    await api("/admin/" + module + "/" + remove.id, "DELETE");
                    setRemove(null);
                    await load();
                    await refresh();
                    setToast("Record deleted.");
                  } catch (e) {
                    setToast(e.message);
                  }
                }}
              >
                Delete record
              </Button>
            </Modal>
          )}
          {importing && (
            <Modal
              title="Import product catalogue"
              onClose={() => setImporting(false)}
              wide
            >
              <p>
                Upload a UTF-8 CSV. All rows are validated before any are saved.
              </p>
              <a className="text-link" href="/catalogue-template.csv" download>
                Download starter template
                <Download size={16} />
              </a>
              <Field
                label="CSV file"
                type="file"
                accept=".csv"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  try {
                    const result = await api("/admin/import", "POST", {
                      csv: await file.text(),
                    });
                    setToast(`${result.imported} products imported.`);
                    setImporting(false);
                    await load();
                    await refresh();
                  } catch (e) {
                    setToast(e.message);
                  }
                }}
              />
              <p className="muted">
                Variants and images are JSON arrays inside quoted CSV fields.
                Export existing products to see complete examples. Importing a
                matching ID updates that product.
              </p>
            </Modal>
          )}
        </div>
      </div>
    </div>
  );
}
function Editor({ kind, record, onClose, onSave }: any) {
  const { data } = useStore();
  const [value, setValue] = useState<any>(() => ({
      ...(kind === "settings"
        ? {
            homeSports: [],
            homeBrands: [],
            collectionImage: "/media/hero/badminton.webp",
            collectionAlt: "Badminton player on an indoor court",
            collectionEyebrow: "THE COURT IS CALLING",
            collectionTitle: "SMALL MARGINS. BIG MOMENTS.",
            collectionCopy:
              "A sharper rally. A little more control. Find your next racket, and make your next move.",
            collectionLink: "/sports/badminton",
            collectionCta: "Explore badminton",
          }
        : {}),
      ...structuredClone(record),
    })),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [raw, setRaw] = useState<Record<string, string>>({}),
    [source, setSource] = useState(""),
    [licensed, setLicensed] = useState(false);
  const set = (k: string, v: any) => setValue((s) => ({ ...s, [k]: v }));
  async function upload(file: File) {
    if (!licensed || !source.trim()) {
      setError(
        "Record the image source and confirm you have permission to use it.",
      );
      return;
    }
    setBusy(true);
    try {
      const form = new FormData();
      form.append("image", file);
      form.append("source", source);
      form.append("licensed", "true");
      const r = await fetch("/api/admin/upload", {
        method: "POST",
        headers: { "X-Stepon-Request": "1" },
        body: form,
      });
      const result = await r.json();
      if (!r.ok) throw Error(result.error);
      if (kind === "products")
        set("images", [
          ...value.images,
          { url: result.url, alt: value.name || "Product photograph" },
        ]);
      else set(kind === "settings" ? "shopImage" : "image", result.url);
      setError("");
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  async function save(e: any) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const final = { ...value };
      for (const [key, text] of Object.entries(raw)) {
        try {
          final[key] = JSON.parse(text);
        } catch {
          throw Error(`${key}: enter valid JSON.`);
        }
      }
      await api("/admin/" + kind + "/" + value.id, "PUT", final);
      await onSave();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  if (kind === "customers")
    return (
      <Modal title={value.name} onClose={onClose} wide>
        <p>
          {value.email} · {value.role}
        </p>
        <h3>Order history</h3>
        {value.orders.map((o) => (
          <div className="order-line" key={o.id}>
            <strong>{o.id}</strong>
            <span>{o.status}</span>
            <span>{money(o.total ?? o.beforeDelivery)}</span>
          </div>
        ))}
        {!value.orders.length && <p>No order history.</p>}
        <p className="muted">
          Administrator access is provisioned through the server setup command.
        </p>
      </Modal>
    );
  if (kind === "orders")
    return (
      <Modal title={value.id} onClose={onClose} wide>
        <div className="notice">
          {value.demo ? "Demo request" : "Order request"} · Payment{" "}
          {value.paymentStatus}
        </div>
        <p>
          <strong>{value.customer.name}</strong> · {value.customer.phone}
          <br />
          {value.customer.address}, {value.customer.town},{" "}
          {value.customer.district}
          <br />
          {value.customer.email}
        </p>
        {value.items.map((i) => (
          <div className="order-line" key={i.productId + i.variantId}>
            <span>
              {i.quantity} × {i.name}
              <small>
                {i.sku} · {i.variant}
              </small>
            </span>
            <strong>{money(i.total)}</strong>
          </div>
        ))}
        <p>
          Subtotal {money(value.subtotal)} · Discount {money(value.discount)}
          <br />
          Delivery {value.delivery == null
            ? "pending"
            : money(value.delivery)}{" "}
          · {value.total == null ? "Subtotal before delivery" : "Total"}{" "}
          {money(value.total ?? value.beforeDelivery)}
        </p>
        <p>Customer notes: {value.customer.notes || "None"}</p>
        <form onSubmit={save}>
          <div className="form-grid">
            <Field label="Order stage">
              <select
                value={value.status}
                onChange={(e) => set("status", e.target.value)}
              >
                {[
                  "pending",
                  "confirmed",
                  "processing",
                  "dispatched",
                  "delivered",
                  "cancelled",
                ].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </Field>
            <Field label="Payment status">
              <select
                value={value.paymentStatus}
                onChange={(e) => set("paymentStatus", e.target.value)}
              >
                {["pending", "paid", "refunded"].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </Field>
            <Field
              label="Confirmed delivery charge (LKR)"
              type="number"
              min="0"
              step="0.01"
              value={value.delivery ?? ""}
              onChange={(e) =>
                set(
                  "delivery",
                  e.target.value === "" ? null : Number(e.target.value),
                )
              }
            />
            <Field
              label="Tracking information"
              value={value.tracking}
              onChange={(e) => set("tracking", e.target.value)}
            />
          </div>
          <Field label="Private staff notes">
            <textarea
              value={value.staffNotes}
              onChange={(e) => set("staffNotes", e.target.value)}
            />
          </Field>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <Button disabled={busy}>
            <Save size={16} />
            Save order
          </Button>
        </form>
      </Modal>
    );
  const skip = new Set([
    "id",
    "created",
    ...(kind === "products" ? ["variants", "images"] : []),
  ]);
  const checkboxKeys = Object.keys(value).filter(
    (k) => typeof value[k] === "boolean",
  );
  return (
    <Modal
      title={
        record.name ||
        record.title ||
        record.word ||
        record.code ||
        (kind === "settings" && "Store settings") ||
        "New " + kind
      }
      onClose={onClose}
      wide
    >
      <form onSubmit={save}>
        {kind === "settings" && (
          <p className="notice">
            Shipping: manual, fixed or district. Rates map district names to LKR
            amounts. Sections use sports, featured, collection, new, brands,
            offers, guides, store. Add section names to hiddenSections to hide
            them.
          </p>
        )}
        <div className="editor-grid">
          {Object.entries(value)
            .filter(([k, v]) => !skip.has(k) && typeof v !== "boolean")
            .map(([k, v]: any) => {
              if (
                k === "category" ||
                k === "brand" ||
                k === "parent" ||
                k === "subcategory"
              )
                return (
                  <Field key={k} label={k}>
                    <select value={v} onChange={(e) => set(k, e.target.value)}>
                      <option value="">None</option>
                      {(k === "brand" ? data.brands : data.categories)
                        .filter((c) => c.id !== value.id)
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.parent ? "↳ " : ""}
                            {c.name}
                          </option>
                        ))}
                    </select>
                  </Field>
                );
              if (k === "status" && kind === "reviews")
                return (
                  <Field key={k} label="Moderation">
                    <select value={v} onChange={(e) => set(k, e.target.value)}>
                      {["pending", "approved", "rejected"].map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  </Field>
                );
              if (k === "status" && kind === "inquiries")
                return (
                  <Field key={k} label="Follow-up status">
                    <select value={v} onChange={(e) => set(k, e.target.value)}>
                      {["new", "contacted", "closed"].map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  </Field>
                );
              if (typeof v === "object" && v !== null)
                return (
                  <label key={k} className="field full-field">
                    <span>{k} (JSON)</span>
                    <textarea
                      className="code-input"
                      rows={Math.min(
                        12,
                        JSON.stringify(v, null, 2).split("\n").length + 1,
                      )}
                      value={raw[k] ?? JSON.stringify(v, null, 2)}
                      onChange={(e) => setRaw({ ...raw, [k]: e.target.value })}
                    />
                  </label>
                );
              if (["description", "body", "message", "excerpt"].includes(k))
                return (
                  <label className="field full-field" key={k}>
                    <span>{k}</span>
                    <textarea
                      value={v || ""}
                      rows={k === "body" ? 10 : 3}
                      onChange={(e) => set(k, e.target.value)}
                    />
                  </label>
                );
              return (
                <Field
                  key={k}
                  label={k}
                  type={
                    typeof v === "number" || k === "salePrice"
                      ? "number"
                      : "text"
                  }
                  step="any"
                  value={v ?? ""}
                  onChange={(e) =>
                    set(
                      k,
                      typeof v === "number" || k === "salePrice"
                        ? e.target.value === "" && k === "salePrice"
                          ? null
                          : Number(e.target.value)
                        : e.target.value,
                    )
                  }
                />
              );
            })}
        </div>
        <div className="editor-checkboxes">
          {checkboxKeys.map((k) => (
            <label className="checkbox" key={k}>
              <input
                type="checkbox"
                checked={value[k]}
                onChange={(e) => set(k, e.target.checked)}
              />
              {k}
            </label>
          ))}
        </div>
        {kind === "products" && (
          <>
            <h3>Options & inventory</h3>
            {value.variants.map((v, i) => (
              <div className="variant-row" key={i}>
                <Field
                  label="Option ID"
                  value={v.id}
                  onChange={(e) =>
                    set(
                      "variants",
                      value.variants.map((x, j) =>
                        i === j ? { ...x, id: e.target.value } : x,
                      ),
                    )
                  }
                />
                <Field
                  label="Option label"
                  value={v.label}
                  onChange={(e) =>
                    set(
                      "variants",
                      value.variants.map((x, j) =>
                        i === j ? { ...x, label: e.target.value } : x,
                      ),
                    )
                  }
                />
                <Field
                  label="Stock"
                  type="number"
                  min="0"
                  value={v.stock}
                  onChange={(e) =>
                    set(
                      "variants",
                      value.variants.map((x, j) =>
                        i === j ? { ...x, stock: Number(e.target.value) } : x,
                      ),
                    )
                  }
                />
                <Field
                  label="Price adjustment"
                  type="number"
                  min="0"
                  value={v.priceAdjustment || 0}
                  onChange={(e) =>
                    set(
                      "variants",
                      value.variants.map((x, j) =>
                        i === j
                          ? { ...x, priceAdjustment: Number(e.target.value) }
                          : x,
                      ),
                    )
                  }
                />
                <button
                  className="icon-btn"
                  type="button"
                  aria-label="Remove option"
                  onClick={() =>
                    set(
                      "variants",
                      value.variants.filter((_, j) => i !== j),
                    )
                  }
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
            <Button
              type="button"
              className="outline small"
              onClick={() =>
                set("variants", [
                  ...value.variants,
                  {
                    id: crypto.randomUUID(),
                    label: "New option",
                    stock: 0,
                    priceAdjustment: 0,
                  },
                ])
              }
            >
              <Plus size={15} />
              Add option
            </Button>
            <h3 className="form-section-title">Product photographs</h3>
            {value.images.map((img, i) => (
              <div className="image-editor" key={i}>
                <img src={img.url} alt={img.alt} />
                <div>
                  <Field
                    label="Local image path"
                    value={img.url}
                    onChange={(e) =>
                      set(
                        "images",
                        value.images.map((x, j) =>
                          i === j ? { ...x, url: e.target.value } : x,
                        ),
                      )
                    }
                  />
                  <Field
                    label="Alternative text"
                    value={img.alt}
                    onChange={(e) =>
                      set(
                        "images",
                        value.images.map((x, j) =>
                          i === j ? { ...x, alt: e.target.value } : x,
                        ),
                      )
                    }
                  />
                </div>
                <button
                  className="icon-btn"
                  type="button"
                  aria-label="Remove photograph"
                  onClick={() =>
                    set(
                      "images",
                      value.images.filter((_, j) => i !== j),
                    )
                  }
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </>
        )}
        {["products", "heroes", "categories", "content", "settings"].includes(
          kind,
        ) && (
          <div className="upload-panel">
            <h3>Upload a real photograph</h3>
            <p>
              JPEG, PNG, WebP or AVIF · Up to 8 MB. Uploaded files are validated
              and converted to WebP.
            </p>
            <Field
              label="Original source URL or owner credit"
              value={source}
              onChange={(e) => setSource(e.target.value)}
            />
            <label className="checkbox">
              <input
                type="checkbox"
                checked={licensed}
                onChange={(e) => setLicensed(e.target.checked)}
              />
              I confirm permission to use this real photograph.
            </label>
            <input
              aria-label="Upload photograph"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              disabled={busy || !licensed || !source.trim()}
              onChange={(e) => {
                if (e.target.files?.[0]) upload(e.target.files[0]);
              }}
            />
          </div>
        )}
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <div className="editor-footer">
          <Button disabled={busy}>
            <Save size={17} />
            {busy ? "Saving…" : "Save changes"}
          </Button>
          <Button type="button" className="outline" onClick={onClose}>
            Cancel
          </Button>
        </div>
      </form>
    </Modal>
  );
}
