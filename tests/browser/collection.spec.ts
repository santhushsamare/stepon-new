import { test, expect } from "@playwright/test";

test("sport collection rotates matching photos, labels and category destinations", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const feature = page.locator(".collection-feature");
  await feature.scrollIntoViewIfNeeded();
  for (const sport of [
    "cricket",
    "volleyball",
    "football",
    "rugby",
    "badminton",
    "basketball",
  ]) {
    await expect(feature.locator("img")).toHaveAttribute(
      "src",
      `/media/hero/${sport}.webp`,
      { timeout: 5000 },
    );
    await expect(
      feature.getByRole("link", { name: `Explore ${sport}` }),
    ).toHaveAttribute("href", `/sports/${sport}`);
    await expect(feature.locator(".eyebrow")).toHaveText(sport.toUpperCase());
  }
  await expect(
    feature.getByRole("link", { name: "Explore rugby" }),
  ).toBeVisible({ timeout: 14000 });
  await feature.getByRole("link", { name: "Explore rugby" }).click();
  await expect(page).toHaveURL(/\/sports\/rugby$/);
  await expect(page.locator(".product-card")).toContainText(
    "Practice rugby ball",
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await feature.scrollIntoViewIfNeeded();
  await expect(feature.getByRole("link", { name: /Explore/ })).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
