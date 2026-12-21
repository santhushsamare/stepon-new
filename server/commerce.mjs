import { get, list, put, db, transaction } from "./db.mjs";
import { randomUUID, randomBytes, createHash } from "node:crypto";
import { districts } from "./seed.mjs";
export const money = (n) =>
  "Rs. " +
  Number(n).toLocaleString("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
export const fail = (message, status = 400) => {
  throw Object.assign(new Error(message), { status });
};
export function visibleProduct(p, s = get("settings", "site")) {
  if (!p?.published || (s.hideDemo && p.demo)) return false;
  const brand = get("brands", p.brand);
  if (!brand?.visible || (!p.demo && !brand.confirmed)) return false;
  let category = get("categories", p.subcategory || p.category);
  if (!category) return false;
  while (category) {
    if (!category.visible) return false;
    category = category.parent ? get("categories", category.parent) : null;
  }
  return true;
}
export function quote(input) {
  const settings = get("settings", "site");
  if (
    !Array.isArray(input?.items) ||
    !input.items.length ||
    input.items.length > 100
  )
    fail("Your cart must contain between 1 and 100 items.");
  const combined = new Map();
  for (const item of input.items) {
    if (
      !item ||
      typeof item.productId !== "string" ||
      typeof item.variantId !== "string"
    )
      fail("Every line must include a product and option.");
    if (
      !Number.isInteger(item.quantity) ||
      item.quantity < 1 ||
      item.quantity > 100
    )
      fail("Quantity must be a whole number between 1 and 100.");
    const key = item.productId + ":" + item.variantId;
    const old = combined.get(key);
    combined.set(key, {
      ...item,
      quantity: (old?.quantity || 0) + item.quantity,
    });
  }
  const items = [...combined.values()].map((item) => {
    const p = get("products", item.productId);
    if (!visibleProduct(p, settings)) fail("An item is no longer available.");
    const v = p.variants.find((v) => v.id === item.variantId);
    if (!v || item.quantity > v.stock)
      fail(
        `Not enough stock for ${p.name} (${v?.label || "unknown option"}).`,
        409,
      );
    const price = +(
      Number(p.salePrice ?? p.price) + Number(v.priceAdjustment || 0)
    ).toFixed(2);
    return {
      productId: p.id,
      variantId: v.id,
      name: p.name,
      sku: p.sku,
      variant: v.label,
      quantity: item.quantity,
      price,
      total: +(price * item.quantity).toFixed(2),
      image: p.images[0]?.url,
      demo: p.demo,
    };
  });
  const subtotal = +items.reduce((a, b) => a + b.total, 0).toFixed(2);
  let discount = 0,
    coupon = null;
  if (input.coupon) {
    coupon = list("coupons").find(
      (c) => c.code.toUpperCase() === String(input.coupon).trim().toUpperCase(),
    );
    if (
      !coupon ||
      !coupon.enabled ||
      (coupon.demo && !settings.demo) ||
      new Date(coupon.expires + "T23:59:59Z") < new Date() ||
      subtotal < coupon.min ||
      (coupon.limit && coupon.used >= coupon.limit)
    )
      fail(
        "This promo code is unavailable or its minimum spend has not been reached.",
      );
    discount = +Math.min(
      subtotal,
      coupon.type === "percent"
        ? (subtotal * coupon.value) / 100
        : coupon.value,
    ).toFixed(2);
  }
  const shipping = settings.shipping;
  let delivery = null;
  if (shipping.mode === "fixed") delivery = shipping.fixed;
  if (
    shipping.mode === "district" &&
    input.district &&
    shipping.rates[input.district] != null
  )
    delivery = shipping.rates[input.district];
  if (
    shipping.freeThreshold != null &&
    subtotal - discount >= shipping.freeThreshold
  )
    delivery = 0;
  return {
    items,
    subtotal,
    discount,
    coupon: coupon?.code || "",
    delivery,
    total:
      delivery == null ? null : +(subtotal - discount + delivery).toFixed(2),
    beforeDelivery: +(subtotal - discount).toFixed(2),
  };
}
export function orderMessage(order, customer = {}) {
  const s = get("settings", "site");
  return [
    `Hello ${s.name}, I would like to place an order.`,
    order.id ? `Order: ${order.id}` : "Cart inquiry",
    ...order.items.map(
      (i, n) =>
        `${n + 1}. ${i.name} | SKU: ${i.sku} | ${i.variant} | Qty: ${i.quantity} | ${money(i.price)} each | ${money(i.total)}`,
    ),
    `Subtotal: ${money(order.subtotal)}`,
    order.discount
      ? `Discount (${order.coupon}): -${money(order.discount)}`
      : "",
    `Delivery: ${order.delivery == null ? "To be confirmed" : money(order.delivery)}`,
    `${order.total == null ? "Subtotal before delivery" : "Total"}: ${money(order.total ?? order.beforeDelivery)}`,
    customer.payment
      ? `Payment: ${s.payments.find((p) => p.id === customer.payment)?.name || customer.payment}`
      : "Payment: To be confirmed",
    customer.name ? `Name: ${customer.name}` : "",
    customer.phone ? `Phone: ${customer.phone}` : "",
    customer.address
      ? `Delivery: ${customer.address}, ${customer.town || ""}, ${customer.district || ""}`
      : "",
    customer.notes ? `Notes: ${customer.notes}` : "",
    "Please confirm availability and the final total.",
  ]
    .filter(Boolean)
    .join("\n");
}
export function placeOrder(input, userId) {
  const customer = input?.customer;
  if (
    !customer ||
    typeof customer.name !== "string" ||
    customer.name.trim().length < 2 ||
    customer.name.length > 120 ||
    !/^\+?[\d ()-]{9,20}$/.test(customer.phone || "") ||
    !districts.includes(customer.district) ||
    typeof customer.address !== "string" ||
    customer.address.trim().length < 5 ||
    customer.address.length > 500 ||
    typeof customer.town !== "string" ||
    !customer.town.trim() ||
    customer.town.length > 100 ||
    String(customer.notes || "").length > 2000
  )
    fail(
      "Please provide a valid name, phone, district, town and delivery address.",
    );
  if (customer.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email))
    fail("Enter a valid email address.");
  const method = get("settings", "site").payments.find(
    (p) => p.id === customer.payment,
  );
  if (!method?.enabled || !method.offline)
    fail("Select an enabled offline payment method.");
  if (!/^[\w-]{16,100}$/.test(input.idempotency || ""))
    fail("A valid checkout request key is required.");
  const fingerprint = createHash("sha256")
    .update(
      JSON.stringify({
        items: input.items,
        coupon: input.coupon || "",
        customer,
        userId: userId || null,
      }),
    )
    .digest("hex");
  return transaction(() => {
    const prior = db
      .prepare("SELECT * FROM orders WHERE idempotency=?")
      .get(input.idempotency);
    if (prior) {
      if (prior.fingerprint !== fingerprint)
        fail("This request key was already used for a different order.", 409);
      return { ...JSON.parse(prior.data), accessToken: prior.access_token };
    }
    const totals = quote({ ...input, district: customer.district });
    const id = "STP-" + randomBytes(5).toString("hex").toUpperCase();
    const accessToken = randomBytes(24).toString("hex");
    const created = new Date().toISOString();
    const order = {
      ...totals,
      id,
      customer,
      status: "pending",
      paymentStatus: "pending",
      payment: method.name,
      demo: get("settings", "site").demo || totals.items.some((i) => i.demo),
      created,
      tracking: "",
      staffNotes: "",
      userId: userId || null,
    };
    for (const item of totals.items) {
      const p = get("products", item.productId);
      p.variants.find((v) => v.id === item.variantId).stock -= item.quantity;
      put("products", p);
    }
    if (totals.coupon) {
      const c = list("coupons").find((c) => c.code === totals.coupon);
      c.used++;
      put("coupons", c);
    }
    db.prepare("INSERT INTO orders VALUES(?,?,?,?,?,?,?)").run(
      id,
      userId || null,
      accessToken,
      input.idempotency,
      fingerprint,
      JSON.stringify(order),
      created,
    );
    return { ...order, accessToken };
  });
}
