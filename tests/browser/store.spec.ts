import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
const errors: string[] = [];
async function capture(page: any, options: any) {
  await page
    .locator("img")
    .evaluateAll((images: HTMLImageElement[]) =>
      images.forEach((i) => (i.loading = "eager")),
    );
  await page.evaluate(() =>
    Promise.all([...document.images].map((i) => i.decode().catch(() => {}))),
  );
  await page.screenshot({ animations: "disabled", ...options });
}
test.beforeEach(async ({ page }) => {
  page.on("pageerror", (e) => errors.push(e.message));
});
test("desktop home has clean layout and automatically advances every three seconds", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await expect(page.locator(".hero-image")).toHaveAttribute(
    "src",
    "/media/hero/cricket.webp",
  );
  await expect(
    page.locator(
      ".header-main .search,.mobile-drawer .search,.hero-bottom,.manifesto-strip,.hero-copy .eyebrow,.section-intro,.section-note",
    ),
  ).toHaveCount(0);
  await expect(
    page.getByText("Suggested brand collections.", { exact: false }),
  ).toHaveCount(0);
  await page.locator(".hero").hover();
  await expect(page.locator(".hero-image")).toHaveAttribute(
    "src",
    "/media/hero/volleyball.webp",
    { timeout: 4500 },
  );
  await expect(
    page.getByRole("heading", { name: "GEAR UP FOR VOLLEYBALL." }),
  ).toBeVisible();
  await expect(page.locator(".hero-copy .btn")).toHaveAttribute(
    "href",
    "/sports/volleyball",
  );
  await expect(page.locator(".hero-image")).toHaveAttribute(
    "src",
    "/media/hero/football.webp",
    { timeout: 4000 },
  );
  await capture(page, {
    path: "docs/screenshots/home-desktop.png",
    fullPage: true,
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await capture(page, {
    path: "docs/screenshots/home-mobile.png",
    fullPage: true,
  });
  await page.goto("/shop?q=racket");
  await expect(page.locator(".product-card")).toHaveCount(2);
});
test("catalogue filters, price sorting, categories, empty results and wishlist persistence", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/shop");
  await expect(page.locator(".product-card")).toHaveCount(17);
  await capture(page, {
    path: "docs/screenshots/shop-desktop.png",
    fullPage: true,
  });
  await page.getByRole("spinbutton", { name: "Minimum" }).fill("6000");
  await page.getByRole("spinbutton", { name: "Maximum" }).fill("9000");
  await page.getByLabel("Sort products").selectOption("low");
  await expect(page).toHaveURL(/min=6000/);
  await expect(page.locator(".product-card")).toHaveCount(5);
  await page.goto("/sports/cricket");
  await expect(page.locator(".product-card")).toHaveCount(1);
  await capture(page, {
    path: "docs/screenshots/category-desktop.png",
    fullPage: true,
  });
  await page
    .getByRole("button", { name: "Add to wishlist: Cricket practice set" })
    .click();
  await page.goto("/wishlist");
  await expect(page.locator(".product-card")).toHaveCount(1);
  await page.reload();
  await expect(page.locator(".product-card")).toHaveCount(1);
  await page.goto("/shop?q=not-a-real-product");
  await expect(
    page.getByRole("heading", { name: "No matches this time." }),
  ).toBeVisible();
});
test("product options, stock blocking, cart persistence, coupon, WhatsApp preview and guest checkout", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/product/cricket-practice-set");
  await expect(
    page.getByRole("heading", { name: "Cricket practice set", exact: true }),
  ).toBeVisible();
  await page.getByLabel("Choose your option").selectOption("v2");
  await page.getByRole("spinbutton", { name: "Quantity" }).fill("2");
  await capture(page, {
    path: "docs/screenshots/product-desktop.png",
    fullPage: true,
  });
  await page
    .locator(".detail-info")
    .getByRole("button", { name: "Add to kit", exact: true })
    .click();
  await page.goto("/cart");
  await expect(page.locator(".cart-item")).toHaveCount(1);
  await page.reload();
  await expect(page.getByRole("spinbutton", { name: "Quantity" })).toHaveValue(
    "2",
  );
  await page.getByRole("textbox", { name: "Promo code" }).fill("DEMO10");
  await page.getByRole("button", { name: "Apply", exact: true }).click();
  await expect(page.locator(".order-summary")).toContainText("18,900.00");
  await capture(page, {
    path: "docs/screenshots/cart-desktop.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: "Order via WhatsApp" }).click();
  await page.getByRole("button", { name: "Preview WhatsApp message" }).click();
  await expect(page.locator(".message-preview")).toContainText("SKU: DEMO-001");
  await expect(page.locator(".message-preview")).toContainText(
    "Junior | Qty: 2",
  );
  const href = await page
    .getByRole("link", { name: "Open WhatsApp", exact: true })
    .getAttribute("href");
  expect(href).toContain("https://wa.me/94777235060?text=");
  expect(new URL(href!).searchParams.get("text")).toContain(
    "Subtotal before delivery: Rs. 18,900.00",
  );
  await page.getByRole("button", { name: "Close dialog" }).click();
  await page.getByRole("link", { name: "Continue to checkout" }).click();
  await page
    .getByRole("textbox", { name: "Full name *" })
    .fill("Demo Browser Player");
  await page.getByRole("textbox", { name: "Phone *" }).fill("0771234567");
  await page.getByLabel("District *").selectOption("Kegalle");
  await page.getByRole("textbox", { name: "Town *" }).fill("Kegalle");
  await page
    .getByRole("textbox", { name: "Delivery address *" })
    .fill("10 Test Street");
  await page.getByRole("checkbox").check();
  await expect(page.getByRole("radio", { name: /Visa/ })).toBeDisabled();
  await capture(page, {
    path: "docs/screenshots/checkout-desktop.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: "Submit order request" }).click();
  await expect(page).toHaveURL(/\/order\/STP-/);
  await expect(page.locator(".status-chips")).toContainText("Payment: pending");
  await expect(
    page.getByText("Your order request is saved.", { exact: false }),
  ).toBeVisible();
  await page.reload();
  await expect(page.locator(".status-chips")).toContainText("Order: pending");
  await page.goto("/product/practice-shuttlecock");
  await expect(
    page
      .locator(".detail-info")
      .getByRole("button", { name: "Add to kit", exact: true }),
  ).toBeDisabled();
  await page
    .getByRole("button", { name: "Request a back-in-stock update" })
    .click();
  await expect(page.getByRole("dialog")).toContainText(
    "Automatic notifications are not connected.",
  );
});
test("mobile layouts, menu, filters, product, cart and checkout stay within viewport", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.locator(".hero")).toBeVisible();
  await capture(page, {
    path: "docs/screenshots/home-mobile.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: "Open menu" }).click();
  await expect(page.locator(".mobile-drawer")).toBeVisible();
  await page
    .locator(".mobile-drawer")
    .getByRole("link", { name: "Shop", exact: true })
    .click();
  await expect(page).toHaveURL(/\/shop/);
  await page.getByRole("button", { name: "Filters", exact: true }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: /Badminton/ })
    .click();
  await page.getByRole("button", { name: /Show \d+ products/ }).click();
  await expect(page.locator(".product-card")).toHaveCount(2);
  await capture(page, {
    path: "docs/screenshots/shop-mobile.png",
    fullPage: true,
  });
  for (const route of [
    "/sports/football",
    "/product/badminton-racket-shuttle-set",
  ]) {
    await page.goto(route);
    await expect(page.locator("h1")).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    await capture(page, {
      path:
        "docs/screenshots/" +
        (route.includes("/product/") ? "product" : "category") +
        "-mobile.png",
      fullPage: true,
    });
  }
  await page
    .locator(".detail-info")
    .getByRole("button", { name: "Add to kit", exact: true })
    .click();
  await page.goto("/cart");
  await expect(page.locator(".order-summary")).toContainText("6,900.00");
  await capture(page, {
    path: "docs/screenshots/cart-mobile.png",
    fullPage: true,
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.goto("/checkout");
  await expect(
    page.getByRole("button", { name: "Submit order request" }),
  ).toBeVisible();
  await capture(page, {
    path: "docs/screenshots/checkout-mobile.png",
    fullPage: true,
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});
test("protected admin, product edits, image upload, order management and mobile dashboard", async ({
  page,
}) => {
  const request = await page.request.post("/api/orders", {
    headers: { "X-Stepon-Request": "1" },
    data: {
      items: [{ productId: "demo-3", variantId: "v1", quantity: 1 }],
      customer: {
        name: "Test Order Player",
        phone: "0771234567",
        district: "Kegalle",
        town: "Kegalle",
        address: "10 Test Street",
        payment: "cod",
      },
      idempotency: randomUUID(),
    },
  });
  expect(request.status()).toBe(201);
  const order = await request.json();
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/admin");
  await expect(
    page.getByRole("heading", { name: "WELCOME BACK." }),
  ).toBeVisible();
  await page
    .getByRole("textbox", { name: "Email", exact: true })
    .fill("owner@example.test");
  await page
    .getByLabel("Password", { exact: true })
    .fill(process.env.E2E_ADMIN_PASSWORD!);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Overview", exact: true }),
  ).toBeVisible();
  await capture(page, {
    path: "docs/screenshots/admin-desktop.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: "Products", exact: true }).click();
  await page
    .locator("tr")
    .filter({ hasText: "Training football" })
    .getByRole("button", { name: "Edit", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("textbox", { name: "name", exact: true })
    .fill("Training football â€” edited");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.goto("/product/training-football");
  await expect(
    page.getByRole("heading", {
      name: "Training football â€” edited",
      exact: true,
    }),
  ).toBeVisible();
  await page.goto("/admin");
  await page.getByRole("button", { name: "Products", exact: true }).click();
  await page
    .locator("tr")
    .filter({ hasText: "Training football â€” edited" })
    .getByRole("button", { name: "Edit", exact: true })
    .click();
  await page
    .getByRole("textbox", { name: "Original source URL or owner credit" })
    .fill(
      "https://www.pexels.com/photo/soccer-ball-on-green-field-close-up-37234016/ â€” Hasnain Ali, Pexels License",
    );
  await page
    .getByRole("checkbox", {
      name: "I confirm permission to use this real photograph.",
    })
    .check();
  await page
    .getByLabel("Upload photograph")
    .setInputFiles("public/media/products/football.webp");
  await expect(
    page.getByRole("textbox", { name: "Alternative text" }),
  ).toHaveCount(2);
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: "Orders", exact: true }).click();
  await page
    .locator("tbody tr")
    .filter({ hasText: order.id })
    .getByRole("button", { name: "Edit", exact: true })
    .click();
  await page.getByLabel("Order stage").selectOption("confirmed");
  await page.getByLabel("Confirmed delivery charge (LKR)").fill("450");
  await page.getByRole("button", { name: "Save order" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(
    page.locator("tbody tr").filter({ hasText: order.id }),
  ).toContainText("confirmed");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Toggle admin menu" }).click();
  await page.getByRole("button", { name: "Overview", exact: true }).click();
  await capture(page, {
    path: "docs/screenshots/admin-mobile.png",
    fullPage: true,
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.getByRole("button", { name: "Toggle admin menu" }).click();
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "WELCOME BACK." }),
  ).toBeVisible();
});
test("all public routes render, images resolve and there are no application exceptions", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const route of [
    "/sports",
    "/brands",
    "/brands/yonex",
    "/new-arrivals",
    "/offers",
    "/wishlist",
    "/compare",
    "/account",
    "/track",
    "/about",
    "/contact",
    "/faq",
    "/delivery",
    "/returns",
    "/privacy",
    "/terms",
    "/blog",
    "/blog/choosing-a-cricket-bat",
    "/bulk-order",
    "/credits",
  ]) {
    await page.goto(route);
    await expect(page.locator("h1,h2").first()).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
      route,
    ).toBe(true);
  }
  await page.goto("/");
  await page.locator("footer").scrollIntoViewIfNeeded();
  await page.waitForTimeout(700);
  const broken = await page
    .locator("img")
    .evaluateAll((imgs) =>
      imgs
        .filter(
          (img: HTMLImageElement) => img.complete && img.naturalWidth === 0,
        )
        .map((img: HTMLImageElement) => img.src),
    );
  expect(broken).toEqual([]);
  expect(errors).toEqual([]);
});
