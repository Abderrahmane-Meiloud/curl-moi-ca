import { expect, test } from "@playwright/test";

/**
 * Verifies the home hero's GSAP-driven animations actually run in a real
 * browser (not just that the static HTML/CSS is correct) — and, just as
 * importantly, that they correctly do NOT run under
 * `prefers-reduced-motion: reduce`. Desktop-only where an effect depends
 * on a real mouse (magnetic button, continuous float); those are skipped
 * on the mobile project, same convention as pages.spec.ts.
 */

test.describe("Home hero animations", () => {
  test("headline is split into animated lines by SplitText", async ({ page }) => {
    await page.goto("/");
    const lines = page.locator("h1 .hero-headline-line");
    await expect(lines.first()).toBeAttached();
    expect(await lines.count()).toBeGreaterThan(0);
    // Every split line must end up fully visible, not stuck mid-animation.
    await expect(async () => {
      const opacities = await lines.evaluateAll((els) =>
        els.map((el) => Number(getComputedStyle(el).opacity))
      );
      for (const o of opacities) expect(o).toBeCloseTo(1, 1);
    }).toPass({ timeout: 3000 });
  });

  test("stat counters land on the real final value, not 0", async ({ page }) => {
    await page.goto("/");
    const firstStatValue = page.locator("dl dd span").first();
    await expect(async () => {
      const text = (await firstStatValue.textContent())?.trim();
      expect(text).toMatch(/^\d+$/);
      expect(Number(text)).toBeGreaterThan(0);
    }).toPass({ timeout: 3000 });
  });

  test("resource cards reveal on scroll via ScrollTrigger", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    const firstCard = page.locator("section", { hasText: "Ressources" }).locator("li").first();
    await firstCard.scrollIntoViewIfNeeded();
    await expect(async () => {
      const opacity = await firstCard.evaluate((el) => Number(getComputedStyle(el).opacity));
      expect(opacity).toBeCloseTo(1, 1);
    }).toPass({ timeout: 3000 });
  });

  test("magnetic CTA shifts toward the pointer and resets on leave", async ({ page, isMobile }) => {
    test.skip(isMobile, "magnetic hover only applies on fine-pointer (desktop) devices");
    await page.goto("/");
    const cta = page.getByRole("link", { name: /voir depuis un terminal/i });
    const wrapper = cta.locator("xpath=..");
    // Give the dynamically-imported GSAP module time to resolve and attach
    // the mousemove/mouseleave listeners before we start moving the mouse.
    await page.waitForFunction(
      (el) => el !== null && (el as HTMLElement).dataset.magneticReady === "true",
      await wrapper.elementHandle()
    );
    const box = await cta.boundingBox();
    if (!box) throw new Error("CTA not found");

    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    // Stay inside the button's own bounds (near one edge) — our mousemove
    // handler is bound to the button itself, so moving past its edge in
    // one jump would fire mouseleave instead of the magnetic pull.
    await page.mouse.move(box.x + box.width * 0.85, box.y + box.height * 0.85, { steps: 5 });
    await expect(async () => {
      const transform = await wrapper.evaluate((el) => getComputedStyle(el).transform);
      expect(transform).not.toBe("none");
    }).toPass({ timeout: 2000 });

    await page.mouse.move(10, 10);
    await expect(async () => {
      const matrix = await wrapper.evaluate((el) => getComputedStyle(el).transform);
      // Resting state: either untransformed, or a matrix whose translate
      // component has eased back near (0, 0).
      if (matrix === "none") return;
      const values = matrix.match(/matrix\(([^)]+)\)/)?.[1].split(",").map(Number);
      expect(Math.abs(values?.[4] ?? 0)).toBeLessThan(2);
      expect(Math.abs(values?.[5] ?? 0)).toBeLessThan(2);
    }).toPass({ timeout: 2000 });
  });

  test("brand logo floats continuously (desktop only, where it's shown)", async ({ page, isMobile }) => {
    test.skip(isMobile, "the brand logo is hidden below the lg: breakpoint");
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    const logo = page.locator("section.hero-gradient img[alt='Logo OTHILA Academy']").locator("xpath=..");
    await expect(logo).toBeVisible();

    const readY = () =>
      logo.evaluate((el) => {
        const t = getComputedStyle(el).transform;
        if (t === "none") return 0;
        return Number(t.match(/matrix\(([^)]+)\)/)?.[1].split(",")[5] ?? 0);
      });

    await page.waitForTimeout(600);
    const y1 = await readY();
    await page.waitForTimeout(1400);
    const y2 = await readY();
    expect(y1).not.toBeCloseTo(y2, 1);
  });
});

test.describe("Home hero animations — prefers-reduced-motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("headline is NOT split (SplitText skipped) and content is immediately visible", async ({ page }) => {
    await page.goto("/");
    expect(await page.locator("h1 .hero-headline-line").count()).toBe(0);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const opacity = await page
      .getByRole("heading", { level: 1 })
      .evaluate((el) => getComputedStyle(el).opacity);
    expect(Number(opacity)).toBeCloseTo(1, 1);
  });

  test("resource cards are visible without needing to scroll or wait", async ({ page }) => {
    await page.goto("/");
    const firstCard = page.locator("section", { hasText: "Ressources" }).locator("li").first();
    const opacity = await firstCard.evaluate((el) => getComputedStyle(el).opacity);
    expect(Number(opacity)).toBeCloseTo(1, 1);
  });

  test("magnetic CTA does not move on pointer movement", async ({ page, isMobile }) => {
    test.skip(isMobile, "magnetic hover only applies on fine-pointer (desktop) devices");
    await page.goto("/");
    const cta = page.getByRole("link", { name: /voir depuis un terminal/i });
    const box = await cta.boundingBox();
    if (!box) throw new Error("CTA not found");
    await page.mouse.move(box.x + box.width + 20, box.y + box.height / 2, { steps: 5 });
    await page.waitForTimeout(300);
    const wrapper = cta.locator("xpath=..");
    const transform = await wrapper.evaluate((el) => getComputedStyle(el).transform);
    expect(transform === "none" || transform === "matrix(1, 0, 0, 1, 0, 0)").toBe(true);
  });
});
