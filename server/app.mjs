import express from "express";
import session from "express-session";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import multer from "multer";
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";
import { randomUUID, randomBytes } from "node:crypto";
import { parse } from "csv-parse/sync";
import { z } from "zod";
import { db, dbPath, get, list, put, remove, transaction } from "./db.mjs";
import { createUser, verifyPassword } from "./auth.mjs";
import { districts } from "./seed.mjs";
import {
  fail,
  quote,
  placeOrder,
  orderMessage,
  visibleProduct,
} from "./commerce.mjs";
const app = express();
app.disable("x-powered-by");
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: [
          "'self'",
          ...(process.env.NODE_ENV === "production" ? [] : ["'unsafe-inline'"]),
        ],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", "data:"],
        fontSrc: ["'self'"],
        connectSrc: ["'self'", "ws://localhost:*", "ws://127.0.0.1:*"],
        upgradeInsecureRequests:
          process.env.COOKIE_SECURE === "true" ? [] : null,
      },
    },
    crossOriginEmbedderPolicy: false,
  }),
);
app.use(express.json({ limit: "2mb" }));
class SQLiteStore extends session.Store {
  get(sid, cb) {
    try {
      const row = db
        .prepare("SELECT data FROM sessions WHERE sid=? AND expires>?")
        .get(sid, Date.now());
      cb(null, row ? JSON.parse(row.data) : null);
    } catch (e) {
      cb(e);
    }
  }
  set(sid, data, cb = () => {}) {
    try {
      db.prepare(
        "INSERT INTO sessions VALUES(?,?,?) ON CONFLICT(sid) DO UPDATE SET data=excluded.data,expires=excluded.expires",
      ).run(sid, JSON.stringify(data), Date.now() + 7 * 86400000);
      cb();
    } catch (e) {
      cb(e);
    }
  }
  destroy(sid, cb = () => {}) {
    db.prepare("DELETE FROM sessions WHERE sid=?").run(sid);
    cb();
  }
}
const secretFile = path.join(path.dirname(dbPath), ".session-secret");
if (!process.env.SESSION_SECRET && !fs.existsSync(secretFile))
  fs.writeFileSync(secretFile, randomBytes(48).toString("hex"), {
    mode: 0o600,
  });
app.use(
  session({
    name: "stepon.sid",
    secret: process.env.SESSION_SECRET || fs.readFileSync(secretFile, "utf8"),
    store: new SQLiteStore(),
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.COOKIE_SECURE === "true",
      maxAge: 7 * 86400000,
    },
  }),
);
app.use("/api", (req, res, next) => {
  res.set("Cache-Control", "no-store");
  if (!["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    if (req.get("X-Stepon-Request") !== "1")
      return res
        .status(403)
        .json({ error: "Missing request protection header." });
    const origin = req.get("origin");
    if (
      origin &&
      origin !== `${req.protocol}://${req.get("host")}` &&
      origin !== process.env.PUBLIC_URL
    )
      return res.status(403).json({ error: "Origin not allowed." });
  }
  next();
});
app.use(
  "/api",
  rateLimit({
    windowMs: 60000,
    limit: 600,
    standardHeaders: "draft-8",
    legacyHeaders: false,
  }),
);
const authLimit = rateLimit({
  windowMs: 15 * 60000,
  limit: 30,
  standardHeaders: "draft-8",
  legacyHeaders: false,
});
const submissionLimit = rateLimit({ windowMs: 60000, limit: 30 });
const currentUser = (req) =>
  req.session.userId
    ? db
        .prepare("SELECT id,email,name,role,created FROM users WHERE id=?")
        .get(req.session.userId)
    : null;
const admin = (req, res, next) => {
  if (currentUser(req)?.role !== "admin")
    return res.status(403).json({ error: "Administrator sign-in required." });
  next();
};
const signedIn = (req, res, next) => {
  if (!currentUser(req))
    return res.status(401).json({ error: "Please sign in." });
  next();
};
const asyncRoute = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
const safeOrder = (o) => {
  const { staffNotes, userId, ...safe } = o;
  return safe;
};
app.get("/api/catalog", (req, res) => {
  const settings = get("settings", "site");
  res.json({
    settings,
    categories: list("categories")
      .filter((x) => x.visible)
      .sort((a, b) => (a.order || 0) - (b.order || 0)),
    brands: list("brands").filter((x) => x.visible),
    products: list("products").filter((p) => visibleProduct(p, settings)),
    heroes: list("heroes")
      .filter((x) => x.visible)
      .sort((a, b) => a.order - b.order),
    content: list("content")
      .filter((x) => x.published)
      .sort((a, b) => (a.order || 0) - (b.order || 0)),
    reviews: list("reviews")
      .filter((x) => x.status === "approved")
      .map(({ contact, userId, ...r }) => r),
    districts,
  });
});
app.get("/api/credits", (req, res) => {
  const original = JSON.parse(
    fs.readFileSync("public/asset-credits.json", "utf8"),
  );
  res.json([...original, ...list("media")]);
});
app.get("/api/auth/me", (req, res) => res.json({ user: currentUser(req) }));
app.post(
  "/api/auth/register",
  authLimit,
  asyncRoute(async (req, res) => {
    const data = z
      .object({
        name: z.string().trim().min(2).max(120),
        email: z.email().max(200),
        password: z.string().min(12).max(200),
      })
      .parse(req.body);
    if (
      db
        .prepare("SELECT id FROM users WHERE email=?")
        .get(data.email.toLowerCase())
    )
      fail("This email is already registered.", 409);
    const user = createUser(data.email, data.name, data.password);
    await new Promise((resolve, reject) =>
      req.session.regenerate((e) => (e ? reject(e) : resolve())),
    );
    req.session.userId = user.id;
    res.status(201).json({ user });
  }),
);
app.post(
  "/api/auth/login",
  authLimit,
  asyncRoute(async (req, res) => {
    const data = z
      .object({ email: z.email(), password: z.string().max(200) })
      .parse(req.body);
    const user = db
      .prepare("SELECT * FROM users WHERE email=?")
      .get(data.email.toLowerCase());
    if (!user || !verifyPassword(data.password, user.password))
      fail("Email or password is incorrect.", 401);
    await new Promise((resolve, reject) =>
      req.session.regenerate((e) => (e ? reject(e) : resolve())),
    );
    req.session.userId = user.id;
    res.json({ user: currentUser(req) });
  }),
);
app.post("/api/auth/logout", (req, res) =>
  req.session.destroy(() => {
    res.clearCookie("stepon.sid");
    res.json({ ok: true });
  }),
);
app.put("/api/account", signedIn, (req, res) => {
  const name = z.string().trim().min(2).max(120).parse(req.body.name);
  db.prepare("UPDATE users SET name=? WHERE id=?").run(
    name,
    req.session.userId,
  );
  res.json({ user: currentUser(req) });
});
app.get("/api/account/orders", signedIn, (req, res) =>
  res.json(
    db
      .prepare("SELECT data FROM orders WHERE user_id=? ORDER BY created DESC")
      .all(req.session.userId)
      .map((x) => safeOrder(JSON.parse(x.data))),
  ),
);
app.get("/api/account/saved", signedIn, (req, res) =>
  res.json(get("saved", req.session.userId) || { cart: [], wishlist: [] }),
);
app.put("/api/account/saved", signedIn, (req, res) => {
  const data = z
    .object({
      cart: z
        .array(
          z.object({
            productId: z.string(),
            variantId: z.string(),
            quantity: z.number().int().min(1).max(100),
          }),
        )
        .max(100),
      wishlist: z.array(z.string()).max(500),
    })
    .parse(req.body);
  put("saved", { id: req.session.userId, ...data });
  res.json({ ok: true });
});
app.post("/api/cart/quote", (req, res) => res.json(quote(req.body)));
app.post("/api/whatsapp/preview", (req, res) => {
  const totals = quote(req.body);
  const c = z
    .object({
      name: z.string().max(120).optional(),
      phone: z.string().max(30).optional(),
      address: z.string().max(500).optional(),
      town: z.string().max(100).optional(),
      district: z.string().max(100).optional(),
      notes: z.string().max(2000).optional(),
      payment: z.string().max(50).optional(),
    })
    .parse(req.body.customer || {});
  const message = orderMessage(totals, c);
  res.json({
    message,
    url: `https://wa.me/${get("settings", "site").whatsapp}?text=${encodeURIComponent(message)}`,
  });
});
app.post("/api/orders", submissionLimit, (req, res) =>
  res.status(201).json(placeOrder(req.body, req.session.userId)),
);
app.get("/api/orders/:id", (req, res) => {
  const row = db.prepare("SELECT * FROM orders WHERE id=?").get(req.params.id);
  if (
    !row ||
    (row.access_token !== req.get("X-Order-Token") &&
      !(row.user_id && row.user_id === req.session.userId) &&
      currentUser(req)?.role !== "admin")
  )
    fail("Order not found or access key is incorrect.", 404);
  const order = JSON.parse(row.data);
  res.json({
    ...safeOrder(order),
    message: orderMessage(order, order.customer),
  });
});
app.post("/api/inquiries", submissionLimit, (req, res) => {
  const data = z
    .object({
      type: z.enum(["bulk", "stock", "contact"]),
      name: z.string().trim().min(2).max(120),
      phone: z.string().min(9).max(30),
      email: z.union([z.email(), z.literal("")]).optional(),
      message: z.string().trim().min(3).max(5000),
      productId: z.string().optional(),
      consent: z.literal(true),
    })
    .parse(req.body);
  const row = put("inquiries", {
    ...data,
    id: randomUUID(),
    created: new Date().toISOString(),
    status: "new",
  });
  res.status(201).json({ id: row.id });
});
app.post("/api/reviews", signedIn, submissionLimit, (req, res) => {
  const data = z
    .object({
      productId: z.string(),
      rating: z.number().int().min(1).max(5),
      body: z.string().trim().min(10).max(2000),
    })
    .parse(req.body);
  if (!get("products", data.productId)) fail("Product not found.", 404);
  if (
    list("reviews").some(
      (r) => r.userId === req.session.userId && r.productId === data.productId,
    )
  )
    fail("You have already submitted a review for this product.", 409);
  put("reviews", {
    ...data,
    id: randomUUID(),
    name: currentUser(req).name,
    userId: req.session.userId,
    status: "pending",
    created: new Date().toISOString(),
  });
  res.status(201).json({ ok: true });
});
const kinds = [
  "products",
  "categories",
  "brands",
  "heroes",
  "content",
  "coupons",
  "settings",
  "reviews",
  "inquiries",
];
const localImage = z
  .string()
  .regex(/^\/media\/[a-zA-Z0-9/_\-.]+\.(webp|png|jpe?g|avif)$/);
const base = z.object({
  id: z
    .string()
    .regex(/^[a-zA-Z0-9_-]+$/)
    .max(100),
});
const nonnegative = z.number().min(0).max(100000000);
const productSchema = base
  .extend({
    name: z.string().trim().min(2).max(200),
    slug: z.string().regex(/^[a-z0-9-]+$/),
    sku: z.string().min(1).max(80),
    category: z.string(),
    brand: z.string(),
    price: nonnegative,
    salePrice: nonnegative.nullable().optional(),
    description: z.string().max(20000),
    variants: z
      .array(
        z.object({
          id: z.string().min(1),
          label: z.string().min(1),
          stock: z.number().int().min(0).max(100000),
          priceAdjustment: nonnegative.optional(),
        }),
      )
      .min(1)
      .max(100),
    images: z
      .array(z.object({ url: localImage, alt: z.string().min(3).max(300) }))
      .min(1)
      .max(12),
    published: z.boolean(),
    demo: z.boolean(),
  })
  .passthrough();
function validate(kind, data) {
  base.parse(data);
  if (kind === "products") {
    productSchema.parse(data);
    if (data.salePrice != null && data.salePrice >= data.price)
      fail("Sale price must be lower than regular price.");
    if (!get("categories", data.category) || !get("brands", data.brand))
      fail("Choose an existing category and brand.");
    if (new Set(data.variants.map((v) => v.id)).size !== data.variants.length)
      fail("Variant IDs must be unique.");
    if (
      list(kind).some(
        (x) => x.id !== data.id && (x.slug === data.slug || x.sku === data.sku),
      )
    )
      fail("SKU and slug must be unique.");
  }
  if (kind === "categories" || kind === "brands") {
    z.object({
      name: z.string().min(1),
      slug: z.string().regex(/^[a-z0-9-]+$/),
      visible: z.boolean(),
    }).parse(data);
    if (list(kind).some((x) => x.id !== data.id && x.slug === data.slug))
      fail("Slug must be unique.");
    if (data.image) localImage.parse(data.image);
    if (data.parent) {
      let parent = data.parent;
      const visited = new Set([data.id]);
      while (parent) {
        if (visited.has(parent))
          fail("Category nesting cannot contain a cycle.");
        visited.add(parent);
        const p = get("categories", parent);
        if (!p) fail("Parent category does not exist.");
        parent = p.parent;
      }
    }
  }
  if (kind === "heroes") {
    z.object({
      word: z.string().min(1),
      headline: z.string().min(1),
      subtitle: z.string(),
      image: localImage,
      alt: z.string().min(3),
      link: z.string().regex(/^\/(?!\/)/),
      cta: z.string().min(1),
      visible: z.boolean(),
      order: z.number(),
    }).parse(data);
  }
  if (kind === "coupons")
    z.object({
      code: z.string().regex(/^[A-Z0-9_-]{2,30}$/),
      type: z.enum(["percent", "fixed"]),
      value: nonnegative,
      min: nonnegative,
      enabled: z.boolean(),
      expires: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      limit: z.number().int().min(0),
      used: z.number().int().min(0),
    })
      .refine(
        (c) => c.type !== "percent" || c.value <= 100,
        "Percentage cannot exceed 100",
      )
      .parse(data);
  if (kind === "settings") {
    const secretFields = /secret|password|privatekey|apikey|token|credential/i;
    const inspect = (value) => {
      if (!value || typeof value !== "object") return;
      for (const [key, child] of Object.entries(value)) {
        if (secretFields.test(key))
          fail(
            "Provider secrets belong in server environment variables, not public store settings.",
          );
        inspect(child);
      }
    };
    inspect(data);
    for (const key of ["shopImage", "collectionImage"]) {
      if (data[key]) localImage.parse(data[key]);
    }
    for (const key of ["logo", "favicon", "collectionLink"]) {
      if (data[key])
        z.string()
          .regex(/^\/(?!\/)[^\\]*$/)
          .parse(data[key]);
    }
    for (const key of [
      "homeSports",
      "homeBrands",
      "sections",
      "hiddenSections",
    ]) {
      if (data[key]) z.array(z.string()).max(30).parse(data[key]);
    }
    z.object({
      id: z.literal("site"),
      whatsapp: z.string().regex(/^[1-9][0-9]{8,14}$/),
      name: z.string().min(1),
      demo: z.boolean(),
      hideDemo: z.boolean(),
      shipping: z.object({
        mode: z.enum(["manual", "fixed", "district"]),
        fixed: nonnegative,
        rates: z.record(z.string(), nonnegative),
        freeThreshold: nonnegative.nullable(),
      }),
      payments: z.array(
        z.object({
          id: z.string(),
          name: z.string(),
          enabled: z.boolean(),
          offline: z.boolean(),
        }),
      ),
    }).parse(data);
    for (const p of data.payments) {
      if (p.enabled && (!p.offline || !["cod", "bank"].includes(p.id)))
        fail(
          "Online providers require a verified server-side adapter and cannot be activated in this demo.",
        );
    }
    for (const key of ["facebook", "instagram", "tiktok", "map"])
      if (data[key] && !/^https:\/\//.test(data[key]))
        fail("External links must use HTTPS.");
    if (!data.demo && !data.hideDemo)
      fail("Hide sample products before leaving demo mode.");
  }
  if (kind === "content")
    z.object({
      title: z.string().min(1).max(300),
      body: z.string().max(50000),
      kind: z.enum(["page", "policy", "blog"]),
      published: z.boolean(),
    }).parse(data);
  if (kind === "reviews")
    z.object({ status: z.enum(["pending", "approved", "rejected"]) }).parse(
      data,
    );
  if (kind === "inquiries")
    z.object({ status: z.enum(["new", "contacted", "closed"]) }).parse(data);
  if (Buffer.byteLength(JSON.stringify(data)) > 200000)
    fail("Record too large.");
  return data;
}
app.get("/api/admin/overview", admin, (req, res) => {
  const orders = db
    .prepare("SELECT data FROM orders ORDER BY created DESC")
    .all()
    .map((x) => JSON.parse(x.data));
  const products = list("products");
  res.json({
    orders: orders.length,
    pending: orders.filter((x) => x.status === "pending").length,
    demoOrders: orders.filter((x) => x.demo).length,
    revenue: orders
      .filter(
        (x) =>
          !x.demo && x.paymentStatus === "paid" && x.status !== "cancelled",
      )
      .reduce((a, o) => a + (o.total ?? o.beforeDelivery), 0),
    products: products.length,
    lowStock: products.filter((p) => p.variants.some((v) => v.stock <= 3)),
    recent: orders.slice(0, 8),
    inquiries: list("inquiries").filter((i) => i.status === "new").length,
  });
});
app.get("/api/admin/customers", admin, (req, res) =>
  res.json(
    db
      .prepare("SELECT id,email,name,role,created FROM users")
      .all()
      .map((u) => ({
        ...u,
        orders: db
          .prepare("SELECT data FROM orders WHERE user_id=?")
          .all(u.id)
          .map((o) => JSON.parse(o.data)),
      })),
  ),
);
app.get("/api/admin/orders", admin, (req, res) =>
  res.json(
    db
      .prepare("SELECT data FROM orders ORDER BY created DESC")
      .all()
      .map((x) => JSON.parse(x.data)),
  ),
);
app.put("/api/admin/orders/:id", admin, (req, res) => {
  const update = z
    .object({
      status: z.enum([
        "pending",
        "confirmed",
        "processing",
        "dispatched",
        "delivered",
        "cancelled",
      ]),
      paymentStatus: z.enum(["pending", "paid", "refunded"]),
      tracking: z.string().max(1000),
      staffNotes: z.string().max(10000),
    })
    .parse(req.body);
  const result = transaction(() => {
    const row = db
      .prepare("SELECT data FROM orders WHERE id=?")
      .get(req.params.id);
    if (!row) fail("Order not found.", 404);
    const o = JSON.parse(row.data);
    if (o.status === "cancelled" && update.status !== "cancelled")
      fail("Cancelled orders cannot be reopened; create a new request.");
    if (req.body.delivery != null) {
      nonnegative.parse(req.body.delivery);
      o.delivery = req.body.delivery;
      o.total = +(o.beforeDelivery + o.delivery).toFixed(2);
    }
    if (update.status === "cancelled" && o.status !== "cancelled")
      for (const item of o.items) {
        const p = get("products", item.productId);
        const v = p?.variants.find((v) => v.id === item.variantId);
        if (v) {
          v.stock += item.quantity;
          put("products", p);
        }
      }
    if (update.paymentStatus === "paid" && o.total == null)
      fail("Confirm a delivery charge before recording payment.");
    Object.assign(o, update);
    db.prepare("UPDATE orders SET data=? WHERE id=?").run(
      JSON.stringify(o),
      o.id,
    );
    return o;
  });
  res.json(result);
});
const csvCell = (x) =>
  '"' +
  String(x ?? "")
    .replace(/^[=+@\-\t\r]/, "'$&")
    .replaceAll('"', '""') +
  '"';
app.get("/api/admin/export/:kind", admin, (req, res) => {
  const rows =
    req.params.kind === "orders"
      ? db
          .prepare("SELECT data FROM orders")
          .all()
          .map((x) => JSON.parse(x.data))
      : list("products");
  const keys =
    req.params.kind === "orders"
      ? [
          "id",
          "status",
          "paymentStatus",
          "subtotal",
          "discount",
          "delivery",
          "total",
          "demo",
          "created",
        ]
      : [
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
  res
    .type("text/csv")
    .attachment(req.params.kind + ".csv")
    .send(
      keys.join(",") +
        "\n" +
        rows
          .map((r) =>
            keys
              .map((k) =>
                csvCell(typeof r[k] === "object" ? JSON.stringify(r[k]) : r[k]),
              )
              .join(","),
          )
          .join("\n"),
    );
});
app.post("/api/admin/import", admin, (req, res) => {
  const rows = parse(z.string().max(1000000).parse(req.body.csv), {
    columns: true,
    skip_empty_lines: true,
    trim: true,
    bom: true,
  });
  if (rows.length > 1000) fail("Import up to 1000 products at once.");
  const products = rows.map((row) => {
    const old = get("products", row.id) || {};
    const p = {
      ...old,
      ...row,
      price: Number(row.price),
      salePrice: row.salePrice ? Number(row.salePrice) : null,
      published: row.published === "true",
      demo: row.demo === "true",
      variants: JSON.parse(row.variants || "[]"),
      images: JSON.parse(row.images || "[]"),
      created: old.created || new Date().toISOString(),
    };
    return validate("products", p);
  });
  if (
    new Set(products.map((p) => p.id)).size !== products.length ||
    new Set(products.map((p) => p.sku)).size !== products.length ||
    new Set(products.map((p) => p.slug)).size !== products.length
  )
    fail("Duplicate IDs, SKUs or slugs in CSV.");
  transaction(() => products.forEach((p) => put("products", p)));
  res.json({ imported: products.length });
});
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024, files: 1 },
});
app.post(
  "/api/admin/upload",
  admin,
  upload.single("image"),
  asyncRoute(async (req, res) => {
    if (
      req.body.licensed !== "true" ||
      typeof req.body.source !== "string" ||
      req.body.source.trim().length < 3 ||
      req.body.source.length > 2000
    )
      fail(
        "Confirm publication rights and provide an image source or owner credit.",
      );
    if (
      !req.file ||
      !["image/jpeg", "image/png", "image/webp", "image/avif"].includes(
        req.file.mimetype,
      )
    )
      fail("Upload a JPEG, PNG, WebP or AVIF image, up to 8 MB.");
    const image = sharp(req.file.buffer, { limitInputPixels: 40000000 });
    const meta = await image.metadata();
    if (!["jpeg", "png", "webp", "avif", "heif"].includes(meta.format))
      fail("Unsupported image.");
    const id = randomUUID();
    const name = id + ".webp";
    fs.mkdirSync("public/media/uploads", { recursive: true });
    await image
      .rotate()
      .resize({
        width: 2000,
        height: 2000,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 85 })
      .toFile("public/media/uploads/" + name);
    await sharp(req.file.buffer, { limitInputPixels: 40000000 })
      .rotate()
      .resize({ width: 600, withoutEnlargement: true })
      .webp({ quality: 80 })
      .toFile("public/media/uploads/" + id + "-small.webp");
    put("media", {
      id,
      file: "/media/uploads/" + name,
      source: req.body.source.trim(),
      author: "Owner uploaded",
      license: "Publication rights confirmed by uploader",
      alt: "Owner-supplied photograph",
    });
    res.status(201).json({ url: "/media/uploads/" + name });
  }),
);
app.get("/api/admin/:kind", admin, (req, res) => {
  if (!kinds.includes(req.params.kind)) fail("Module not found.", 404);
  res.json(list(req.params.kind));
});
app.put("/api/admin/:kind/:id", admin, (req, res) => {
  const { kind, id } = req.params;
  if (!kinds.includes(kind)) fail("Module not found.", 404);
  const value = validate(kind, { ...req.body, id });
  put(kind, value);
  db.prepare("INSERT INTO audit(user_id,action,created) VALUES(?,?,?)").run(
    req.session.userId,
    `Saved ${kind}/${id}`,
    new Date().toISOString(),
  );
  res.json(value);
});
app.delete("/api/admin/:kind/:id", admin, (req, res) => {
  const { kind, id } = req.params;
  if (!kinds.includes(kind) || kind === "settings")
    fail("This record cannot be deleted.");
  if (
    kind === "categories" &&
    (list("categories").some((c) => c.parent === id) ||
      list("products").some((p) => p.category === id || p.subcategory === id))
  )
    fail("Move dependent products and subcategories before deleting.");
  if (kind === "brands" && list("products").some((p) => p.brand === id))
    fail("Move products to another brand first.");
  remove(kind, id);
  res.json({ ok: true });
});
app.use("/api", (req, res) =>
  res.status(404).json({ error: "API route not found." }),
);
app.use((err, req, res, next) => {
  const validation = err instanceof z.ZodError;
  const status =
    err.status || (validation || err instanceof multer.MulterError ? 400 : 500);
  if (status >= 500) console.error(err.message);
  res.status(status).json({
    error: validation
      ? err.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")
      : status >= 500
        ? "Something went wrong. Please try again."
        : err.message,
  });
});
export { app };
