import { expect, test } from "@playwright/test";

const IDENTITY_2D = [1, 0, 0, 1, 0, 0];
// prettier-ignore
const IDENTITY_3D = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

/** A 3D-perspective tilt's resting state is a near-identity matrix3d with tiny floating-point residue, not a byte-exact "none" — compare numerically instead of by string. */
function isApproxIdentityTransform(transform: string, tolerance = 0.01): boolean {
  if (transform === "none") return true;
  const values = transform.match(/matrix(3d)?\(([^)]+)\)/)?.[2].split(",").map(Number);
  if (!values) return false;
  const identity = values.length === 16 ? IDENTITY_3D : IDENTITY_2D;
  if (values.length !== identity.length) return false;
  return values.every((v, i) => Math.abs(v - identity[i]) < tolerance);
}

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

test.describe("Home hero pointer interactions", () => {
  test("hero spotlight tracks the cursor (--mx/--my update)", async ({ page, isMobile }) => {
    test.skip(isMobile, "pointer-tracking spotlight only applies on fine-pointer (desktop) devices");
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    const hero = page.locator("section.hero-gradient");
    const box = await hero.boundingBox();
    if (!box) throw new Error("hero section not found");
    // The pointer listeners attach only after GSAP finishes loading asynchronously;
    // moving the mouse earlier is silently ignored. Wait for the explicit ready signal
    // (rather than sleeping) so the interaction below is deterministic.
    await expect(hero).toHaveAttribute("data-pointer-ready", "true");

    const readVars = () =>
      hero.evaluate((el) => {
        const style = getComputedStyle(el);
        return { mx: style.getPropertyValue("--mx").trim(), my: style.getPropertyValue("--my").trim() };
      });

    await page.mouse.move(box.x + 50, box.y + 50, { steps: 5 });
    const before = await readVars();
    await page.mouse.move(box.x + box.width - 50, box.y + box.height - 50, { steps: 10 });
    await expect(async () => {
      const after = await readVars();
      expect(after.mx).not.toBe("");
      expect(after.mx).not.toBe(before.mx);
    }).toPass({ timeout: 2000 });
  });

  test("brand logo shifts with cursor position across the hero (parallax)", async ({ page, isMobile }) => {
    test.skip(isMobile, "the brand logo is hidden below the lg: breakpoint, and parallax is fine-pointer only");
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    const hero = page.locator("section.hero-gradient");
    const box = await hero.boundingBox();
    if (!box) throw new Error("hero section not found");
    const logoParallax = page
      .locator("section.hero-gradient img[alt='Logo OTHILA Academy']")
      .locator("xpath=../..");

    const readX = () =>
      logoParallax.evaluate((el) => {
        const t = getComputedStyle(el).transform;
        if (t === "none") return 0;
        return Number(t.match(/matrix\(([^)]+)\)/)?.[1].split(",")[4] ?? 0);
      });

    await page.mouse.move(box.x + box.width * 0.1, box.y + box.height / 2, { steps: 5 });
    await page.waitForTimeout(100);
    const xLeft = await readX();
    await expect(async () => {
      await page.mouse.move(box.x + box.width * 0.9, box.y + box.height / 2, { steps: 10 });
      const xRight = await readX();
      expect(xRight).not.toBeCloseTo(xLeft, 1);
    }).toPass({ timeout: 2000 });
  });

  test("resource card tilts toward the cursor and resets flat on leave", async ({ page, isMobile }) => {
    test.skip(isMobile, "3D tilt only applies on fine-pointer (desktop) devices");
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    const card = page.locator("section", { hasText: "Ressources" }).locator("li").first();
    await card.scrollIntoViewIfNeeded();
    const box = await card.boundingBox();
    if (!box) throw new Error("card not found");

    await page.mouse.move(box.x + 8, box.y + 8, { steps: 8 });
    await expect(async () => {
      const transform = await card.evaluate((el) => getComputedStyle(el).transform);
      expect(isApproxIdentityTransform(transform)).toBe(false);
    }).toPass({ timeout: 2000 });

    await page.mouse.move(10, 500);
    await expect(async () => {
      const transform = await card.evaluate((el) => getComputedStyle(el).transform);
      expect(isApproxIdentityTransform(transform)).toBe(true);
    }).toPass({ timeout: 2000 });
  });

  test("no console errors or warnings across a full hover/mousemove journey", async ({ page, isMobile }) => {
    test.skip(isMobile, "exercises fine-pointer-only effects (spotlight, parallax, magnetic CTA, tilt)");
    await page.setViewportSize({ width: 1280, height: 800 });
    const messages: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "warning" || msg.type() === "error") messages.push(`[${msg.type()}] ${msg.text()}`);
    });
    page.on("pageerror", (err) => messages.push(`[pageerror] ${err.message}`));

    await page.goto("/");
    await page.waitForTimeout(500);

    const hero = page.locator("section.hero-gradient");
    const heroBox = await hero.boundingBox();
    if (heroBox) {
      await page.mouse.move(heroBox.x + 100, heroBox.y + 50, { steps: 10 });
      await page.mouse.move(heroBox.x + heroBox.width - 100, heroBox.y + heroBox.height - 50, { steps: 10 });
    }

    const cta = page.getByRole("link", { name: /voir depuis un terminal/i });
    const ctaBox = await cta.boundingBox();
    if (ctaBox) {
      await page.mouse.move(ctaBox.x + ctaBox.width / 2, ctaBox.y + ctaBox.height / 2, { steps: 5 });
      await page.mouse.move(ctaBox.x + ctaBox.width * 0.85, ctaBox.y + ctaBox.height * 0.85, { steps: 5 });
    }

    await page.mouse.wheel(0, 900);
    await page.waitForTimeout(500);
    const cards = page.locator("section", { hasText: "Ressources" }).locator("li");
    const count = await cards.count();
    for (let i = 0; i < Math.min(count, 3); i++) {
      const box = await cards.nth(i).boundingBox();
      if (!box) continue;
      await page.mouse.move(box.x + 10, box.y + 10, { steps: 5 });
      await page.mouse.move(box.x + box.width - 10, box.y + box.height - 10, { steps: 5 });
    }
    await page.mouse.move(10, 10);
    await page.waitForTimeout(300);

    expect(messages).toEqual([]);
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

  test("hero spotlight stays at its static default (no tracking)", async ({ page, isMobile }) => {
    test.skip(isMobile, "pointer-tracking spotlight only applies on fine-pointer (desktop) devices");
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    const hero = page.locator("section.hero-gradient");
    const box = await hero.boundingBox();
    if (!box) throw new Error("hero section not found");
    await page.mouse.move(box.x + box.width - 50, box.y + box.height - 50, { steps: 10 });
    await page.waitForTimeout(300);
    const mx = await hero.evaluate((el) => getComputedStyle(el).getPropertyValue("--mx").trim());
    expect(mx).toBe("");
  });

  test("resource card does not tilt on pointer movement", async ({ page, isMobile }) => {
    test.skip(isMobile, "3D tilt only applies on fine-pointer (desktop) devices");
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    const card = page.locator("section", { hasText: "Ressources" }).locator("li").first();
    const box = await card.boundingBox();
    if (!box) throw new Error("card not found");
    await page.mouse.move(box.x + 8, box.y + 8, { steps: 8 });
    await page.waitForTimeout(300);
    const transform = await card.evaluate((el) => getComputedStyle(el).transform);
    expect(isApproxIdentityTransform(transform)).toBe(true);
  });
});
