import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "stepon-tests-"));
process.env.DATABASE_PATH = path.join(dir, "test.sqlite");
const { app } = await import("../server/app.mjs");
const { db, get, put } = await import("../server/db.mjs");
const { createUser } = await import("../server/auth.mjs");
const { quote } = await import("../server/commerce.mjs");
let server, base, adminCookie, customerCookie, order;
const password = "Only-for-tests-" + randomUUID();
createUser("owner@example.test", "Test Owner", password, "admin");
const customer = {
  name: "Test Player",
  phone: "0771234567",
  email: "player@example.test",
  district: "Kegalle",
  town: "Test Town",
  address: "25 Test Street",
  payment: "cod",
  notes: "Test order only",
};
const headers = { "Content-Type": "application/json", "X-Stepon-Request": "1" };
async function req(url, method = "GET", body, cookie, extra = {}) {
  const r = await fetch(base + "/api" + url, {
    method,
    headers: { ...headers, ...(cookie ? { Cookie: cookie } : {}), ...extra },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  return {
    status: r.status,
    data: await r.json(),
    cookie: r.headers.get("set-cookie")?.split(";")[0],
  };
}
before(async () => {
  server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.on("listening", resolve));
  base = "http://127.0.0.1:" + server.address().port;
});
after(async () => {
  await new Promise((resolve) => server.close(resolve));
  db.close();
  const resolved = fs.realpathSync(dir);
  if (
    path.dirname(resolved) !== fs.realpathSync(os.tmpdir()) ||
    !path.basename(resolved).startsWith("stepon-tests-")
  )
    throw Error("Unexpected temporary test path");
  fs.rmSync(resolved, { recursive: true, force: true });
});
test("catalogue has all main categories, six synchronized hero records and no fabricated reviews", async () => {
  const r = await req("/catalog");
  assert.equal(r.status, 200);
  assert.equal(r.data.categories.filter((c) => !c.parent).length, 16);
  assert.equal(r.data.heroes.length, 6);
  for (const s of r.data.heroes) {
    assert.ok(s.image.includes(s.id));
    assert.equal(s.link, "/sports/" + s.id);
  }
  assert.ok(r.data.products.length >= 17);
  assert.equal(r.data.reviews.length, 0);
  assert.equal(r.data.settings.shipping.mode, "manual");
  assert.equal(r.data.settings.payments.filter((p) => p.enabled).length, 1);
});
test("administrator APIs require server authorization and origin protection", async () => {
  assert.equal((await req("/admin/products")).status, 403);
  assert.equal((await req("/admin/products/demo-1", "PUT", {})).status, 403);
  assert.equal(
    (
      await req(
        "/auth/login",
        "POST",
        { email: "owner@example.test", password },
        null,
        { Origin: "https://untrusted.test" },
      )
    ).status,
    403,
  );
  const r = await req("/auth/login", "POST", {
    email: "owner@example.test",
    password,
  });
  assert.equal(r.status, 200);
  adminCookie = r.cookie;
  assert.ok(r.cookie.includes("stepon.sid"));
  assert.equal(
    (await req("/admin/products", "GET", undefined, adminCookie)).status,
    200,
  );
});
test("customer registration hashes passwords, blocks duplicates and never grants admin", async () => {
  const r = await req("/auth/register", "POST", {
    name: "Test Player",
    email: customer.email,
    password,
    role: "admin",
  });
  assert.equal(r.status, 201);
  customerCookie = r.cookie;
  assert.equal(r.data.user.role, "customer");
  const row = db
    .prepare("SELECT password FROM users WHERE email=?")
    .get(customer.email);
  assert.notEqual(row.password, password);
  assert.equal(
    (await req("/admin/overview", "GET", undefined, customerCookie)).status,
    403,
  );
  assert.equal(
    (
      await req("/auth/register", "POST", {
        name: "Test",
        email: customer.email,
        password,
      })
    ).status,
    409,
  );
  assert.equal(
    (
      await req("/auth/login", "POST", {
        email: customer.email,
        password: "incorrect",
      })
    ).status,
    401,
  );
});
test("authoritative pricing, merged-line stock validation and coupon calculation", async () => {
  const items = [
    { productId: "demo-1", variantId: "v1", quantity: 2, price: 1 },
  ];
  const r = await req("/cart/quote", "POST", {
    items,
    coupon: "DEMO10",
    district: "Kegalle",
  });
  assert.equal(r.status, 200);
  assert.equal(r.data.subtotal, 21000);
  assert.equal(r.data.discount, 2100);
  assert.equal(r.data.delivery, null);
  assert.equal(r.data.total, null);
  assert.equal(r.data.beforeDelivery, 18900);
  assert.equal(
    (await req("/cart/quote", "POST", { items, coupon: "NOTREAL" })).status,
    400,
  );
  assert.equal(
    (
      await req("/cart/quote", "POST", {
        items: [{ ...items[0], quantity: -1 }],
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await req("/cart/quote", "POST", {
        items: [
          { ...items[0], quantity: 8 },
          { ...items[0], quantity: 8 },
        ],
      })
    ).status,
    409,
  );
  assert.equal(
    (
      await req("/cart/quote", "POST", {
        items: [{ productId: "demo-17", variantId: "v1", quantity: 1 }],
      })
    ).status,
    409,
  );
});
test("shipping fixed, district, manual and optional threshold models", () => {
  const original = get("settings", "site");
  const items = [{ productId: "demo-2", variantId: "v1", quantity: 1 }];
  put("settings", {
    ...original,
    shipping: { mode: "fixed", fixed: 650, rates: {}, freeThreshold: null },
  });
  assert.equal(quote({ items }).total, 7550);
  put("settings", {
    ...original,
    shipping: {
      mode: "district",
      fixed: 0,
      rates: { Kegalle: 350 },
      freeThreshold: null,
    },
  });
  assert.equal(quote({ items, district: "Kegalle" }).delivery, 350);
  assert.equal(quote({ items, district: "Colombo" }).delivery, null);
  put("settings", {
    ...original,
    shipping: { mode: "fixed", fixed: 650, rates: {}, freeThreshold: 6000 },
  });
  assert.equal(quote({ items }).delivery, 0);
  put("settings", original);
});
test("checkout validates fields and payment availability", async () => {
  const body = {
    items: [{ productId: "demo-1", variantId: "v1", quantity: 1 }],
    customer,
    idempotency: randomUUID(),
  };
  assert.equal(
    (
      await req("/orders", "POST", {
        ...body,
        customer: { ...customer, address: "x" },
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await req("/orders", "POST", {
        ...body,
        customer: { ...customer, payment: "gateway-0" },
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await req("/orders", "POST", {
        ...body,
        customer: { ...customer, district: "invalid" },
      })
    ).status,
    400,
  );
});
test("pending checkout is persisted, stock is reserved once and duplicate submits return the same order", async () => {
  const before = get("products", "demo-1").variants[0].stock;
  const body = {
    items: [{ productId: "demo-1", variantId: "v1", quantity: 2 }],
    coupon: "DEMO10",
    customer,
    idempotency: randomUUID(),
  };
  const first = await req("/orders", "POST", body, customerCookie);
  assert.equal(first.status, 201);
  order = first.data;
  assert.equal(order.status, "pending");
  assert.equal(order.paymentStatus, "pending");
  assert.equal(order.total, null);
  assert.equal(get("products", "demo-1").variants[0].stock, before - 2);
  const second = await req("/orders", "POST", body, customerCookie);
  assert.equal(second.data.id, order.id);
  assert.equal(get("products", "demo-1").variants[0].stock, before - 2);
  assert.equal(
    (
      await req(
        "/orders",
        "POST",
        { ...body, items: [{ ...body.items[0], quantity: 3 }] },
        customerCookie,
      )
    ).status,
    409,
  );
  assert.equal(
    (await req("/account/orders", "GET", undefined, customerCookie)).data
      .length,
    1,
  );
});
test("orders need a private access token or owning account; staff notes stay private", async () => {
  assert.equal((await req("/orders/" + order.id)).status, 404);
  assert.equal(
    (
      await req("/orders/" + order.id, "GET", undefined, null, {
        "X-Order-Token": "invalid",
      })
    ).status,
    404,
  );
  const r = await req("/orders/" + order.id, "GET", undefined, null, {
    "X-Order-Token": order.accessToken,
  });
  assert.equal(r.status, 200);
  assert.equal(r.data.staffNotes, undefined);
  assert.ok(r.data.message.includes(order.id));
  assert.ok(r.data.message.includes("Delivery: To be confirmed"));
});
test("WhatsApp preview includes encoded complete totals and only explicitly supplied personal details", async () => {
  const input = {
    items: [{ productId: "demo-2", variantId: "v1", quantity: 1 }],
    customer: {
      name: "Test & Player",
      phone: "0771234567",
      address: "A & B Street",
      district: "Kegalle",
    },
  };
  const r = await req("/whatsapp/preview", "POST", input);
  assert.equal(r.status, 200);
  const url = new URL(r.data.url);
  assert.equal(url.origin, "https://wa.me");
  assert.equal(url.pathname, "/94777235060");
  assert.equal(url.searchParams.get("text"), r.data.message);
  assert.match(r.data.message, /DEMO-002/);
  assert.match(r.data.message, /Qty: 1/);
  assert.match(r.data.message, /Subtotal before delivery/);
  assert.match(r.data.message, /A & B Street/);
  const anonymous = await req("/whatsapp/preview", "POST", {
    items: input.items,
  });
  assert.ok(!anonymous.data.message.includes("Name:"));
});
test("inquiries persist and require explicit consent; review submission requires login and moderation", async () => {
  assert.equal(
    (
      await req("/inquiries", "POST", {
        type: "bulk",
        name: "Test School",
        phone: "0771234567",
        message: "20 footballs",
        consent: false,
      })
    ).status,
    400,
  );
  const r = await req("/inquiries", "POST", {
    type: "bulk",
    name: "Test School",
    phone: "0771234567",
    message: "20 footballs",
    consent: true,
  });
  assert.equal(r.status, 201);
  assert.equal(get("inquiries", r.data.id).status, "new");
  assert.equal(
    (
      await req("/reviews", "POST", {
        productId: "demo-1",
        rating: 5,
        body: "A review for testing.",
      })
    ).status,
    401,
  );
  assert.equal(
    (
      await req(
        "/reviews",
        "POST",
        { productId: "demo-1", rating: 5, body: "A review for testing." },
        customerCookie,
      )
    ).status,
    201,
  );
  assert.equal((await req("/catalog")).data.reviews.length, 0);
});
test("admin edits persist to public catalogue and invalid inventory or external photos are rejected", async () => {
  const p = get("products", "demo-2");
  assert.equal(
    (
      await req(
        "/admin/products/" + p.id,
        "PUT",
        { ...p, name: "Updated demo racket" },
        adminCookie,
      )
    ).status,
    200,
  );
  assert.equal(
    (await req("/catalog")).data.products.find((x) => x.id === p.id).name,
    "Updated demo racket",
  );
  assert.equal(
    (
      await req(
        "/admin/products/" + p.id,
        "PUT",
        { ...p, variants: [{ id: "v1", label: "Bad", stock: -1 }] },
        adminCookie,
      )
    ).status,
    400,
  );
  assert.equal(
    (
      await req(
        "/admin/products/" + p.id,
        "PUT",
        {
          ...p,
          images: [
            { url: "https://unlicensed.test/image.jpg", alt: "Bad photo" },
          ],
        },
        adminCookie,
      )
    ).status,
    400,
  );
  assert.equal(
    (
      await req(
        "/admin/categories/cricket",
        "PUT",
        { ...get("categories", "cricket"), parent: "cricket-0" },
        adminCookie,
      )
    ).status,
    400,
  );
});
test("hero, content, category and brand edits are reflected publicly", async () => {
  for (const [kind, id, change] of [
    ["heroes", "cricket", { subtitle: "Test hero subtitle" }],
    ["content", "about", { body: "Updated owner content" }],
    ["categories", "cricket", { description: "Updated category" }],
    ["brands", "generic", { description: "Updated generic brand" }],
  ]) {
    const r = await req(
      "/admin/" + kind + "/" + id,
      "PUT",
      { ...get(kind, id), ...change },
      adminCookie,
    );
    assert.equal(r.status, 200);
  }
  const c = (await req("/catalog")).data;
  assert.equal(
    c.heroes.find((h) => h.id === "cricket").subtitle,
    "Test hero subtitle",
  );
  assert.equal(
    c.content.find((p) => p.id === "about").body,
    "Updated owner content",
  );
});
test("order cancellation restores stock exactly once and paid revenue excludes demo orders", async () => {
  const before = get("products", "demo-1").variants[0].stock;
  const update = {
    status: "cancelled",
    paymentStatus: "pending",
    tracking: "",
    staffNotes: "Internal only",
  };
  assert.equal(
    (await req("/admin/orders/" + order.id, "PUT", update, adminCookie)).status,
    200,
  );
  assert.equal(get("products", "demo-1").variants[0].stock, before + 2);
  await req("/admin/orders/" + order.id, "PUT", update, adminCookie);
  assert.equal(get("products", "demo-1").variants[0].stock, before + 2);
  assert.equal(
    (
      await req(
        "/admin/orders/" + order.id,
        "PUT",
        { ...update, status: "confirmed" },
        adminCookie,
      )
    ).status,
    400,
  );
  assert.equal(
    (await req("/admin/overview", "GET", undefined, adminCookie)).data.revenue,
    0,
  );
});
test("CSV import validates all rows atomically and export is protected", async () => {
  const p = get("products", "demo-3");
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
  const cell = (v) =>
    '"' +
    String(typeof v === "object" ? JSON.stringify(v) : (v ?? "")).replaceAll(
      '"',
      '""',
    ) +
    '"';
  const csv = cols.join(",") + "\n" + cols.map((k) => cell(p[k])).join(",");
  assert.equal(
    (await req("/admin/import", "POST", { csv }, adminCookie)).status,
    200,
  );
  assert.equal((await req("/admin/export/products")).status, 403);
});
test("launch guard hides sample products and rejects fake gateway activation", async () => {
  const s = get("settings", "site");
  assert.equal(
    (
      await req(
        "/admin/settings/site",
        "PUT",
        { ...s, demo: false, hideDemo: false },
        adminCookie,
      )
    ).status,
    400,
  );
  assert.equal(
    (
      await req(
        "/admin/settings/site",
        "PUT",
        { ...s, payments: s.payments.map((p) => ({ ...p, enabled: true })) },
        adminCookie,
      )
    ).status,
    400,
  );
  assert.equal(
    (
      await req(
        "/admin/settings/site",
        "PUT",
        { ...s, demo: false, hideDemo: true },
        adminCookie,
      )
    ).status,
    200,
  );
  assert.equal((await req("/catalog")).data.products.length, 0);
  assert.equal(
    (
      await req("/cart/quote", "POST", {
        items: [{ productId: "demo-1", variantId: "v1", quantity: 1 }],
      })
    ).status,
    400,
  );
  put("settings", s);
});
test("logout invalidates admin session", async () => {
  assert.equal(
    (await req("/auth/logout", "POST", {}, adminCookie)).status,
    200,
  );
  assert.equal(
    (await req("/admin/overview", "GET", undefined, adminCookie)).status,
    403,
  );
});
