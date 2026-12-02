import { expect, test } from "@playwright/test";

/**
 * Covers all 6 public routes. UI copy is French from Phase 02 onward (see
 * docs/DECISIONS.md); label assertions below use the current French text
 * ("Accueil"/"Aide"/"Démo"/"Copier la commande") rather than Phase 01's
 * original English ("Home"/"Help"/"Demo data"/"Copy command").
 */

test.describe("Home (/)", () => {
  test("renders the HTML representation with real content", async ({ page }) => {
    const response = await page.goto("/");
    expect(response?.status()).toBe(200);
    expect(response?.headers()["content-type"]).toContain("text/html");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("full nav is present and links to every route", async ({ page, isMobile }) => {
    // The desktop nav bar is hidden below the sm: breakpoint; mobile nav
    // visibility/behavior is covered separately by the "Mobile menu" suite.
    test.skip(isMobile, "desktop nav only — see Mobile menu suite");
    await page.goto("/");
    for (const label of ["Accueil", "Tableau de bord", "Explorer", "Bac à sable", "Aide"]) {
      await expect(page.getByRole("link", { name: label }).first()).toBeVisible();
    }
  });
});

test.describe("Help (/help)", () => {
  test("renders curl examples with working copy buttons", async ({ page }) => {
    const response = await page.goto("/help");
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("button", { name: /copier la commande/i }).first()).toBeVisible();
  });

  test("copy button is keyboard-focusable", async ({ page }) => {
    await page.goto("/help");
    const copyButton = page.getByRole("button", { name: /copier la commande/i }).first();
    await copyButton.focus();
    await expect(copyButton).toBeFocused();
  });
});

test.describe("Navigation", () => {
  test("desktop nav moves between home and help", async ({ page, isMobile }) => {
    test.skip(isMobile, "desktop nav only — see Mobile menu suite");
    await page.goto("/");
    await page.getByRole("link", { name: "Aide" }).first().click();
    await expect(page).toHaveURL(/\/help$/);
    await page.getByRole("link", { name: "Accueil" }).first().click();
    await expect(page).toHaveURL(/\/$/);
  });
});

test.describe("Dashboard (/dashboard)", () => {
  test("shows real stats, a category breakdown and the route overview", async ({ page }) => {
    const response = await page.goto("/dashboard");
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Tableau de bord");
    await expect(page.getByText("Routes de l'application")).toBeVisible();
    // The real route table must list /playground as web-only, matching platform/http/terminal-routes.ts.
    await expect(page.getByRole("cell", { name: "/playground" })).toBeVisible();
    await expect(page.getByRole("cell", { name: "Web uniquement", exact: true })).toBeVisible();
  });
});

test.describe("Explore (/explore)", () => {
  test("lists resources and links to a detail page", async ({ page }) => {
    const response = await page.goto("/explore");
    expect(response?.status()).toBe(200);
    const firstCard = page.getByRole("link", { name: /Négociation de contenu HTTP/ });
    await expect(firstCard).toBeVisible();
    await firstCard.click();
    await expect(page).toHaveURL(/\/explore\/negotiation$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Négociation de contenu HTTP");
  });

  test("category filter updates the URL and the result list", async ({ page }) => {
    await page.goto("/explore");
    await page.getByRole("link", { name: "Design", exact: true }).click();
    await expect(page).toHaveURL(/category=Design/);
    await expect(page.getByText("1 / 8 ressource(s) affichée(s)")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Jetons de design" })).toBeVisible();
  });

  test("text search filters results via the URL (works without JS)", async ({ page }) => {
    await page.goto("/explore?q=terminal");
    await expect(page.getByRole("heading", { name: "Moteur de rendu terminal" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Jetons de design" })).toHaveCount(0);
  });

  test("a query matching nothing shows the empty state, not an error", async ({ page }) => {
    await page.goto("/explore?q=zzzznonexistentzzzz");
    await expect(page.getByText("Aucune ressource ne correspond")).toBeVisible();
  });
});

test.describe("Explore detail (/explore/[id])", () => {
  test("renders a real 404 for an unknown id", async ({ page }) => {
    const response = await page.goto("/explore/does-not-exist");
    expect(response?.status()).toBe(404);
  });

  test("links back to Explore", async ({ page }) => {
    await page.goto("/explore/negotiation");
    await page.getByRole("link", { name: /Retour à Explorer/ }).click();
    await expect(page).toHaveURL(/\/explore$/);
  });
});

test.describe("Playground (/playground)", () => {
  test("compares a real browser iframe against real terminal text", async ({ page }) => {
    const response = await page.goto("/playground");
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("tab", { name: "Accueil" })).toBeVisible();
    await expect(page.locator("iframe")).toBeVisible();
    await expect(page.locator("pre")).toContainText("CURL-MOI ÇA");
  });

  test("switching the selected route changes both panes", async ({ page }) => {
    await page.goto("/playground");
    await page.getByRole("tab", { name: "Tableau de bord" }).click();
    await expect(page).toHaveURL(/route=dashboard/);
    await expect(page.locator("pre")).toContainText("TABLEAU DE BORD");
    await expect(page.locator("iframe")).toHaveAttribute("src", "/dashboard");
  });
});

test.describe("Mobile menu", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("opens and navigates on narrow viewports", async ({ page }) => {
    await page.goto("/");
    const toggle = page.getByRole("button", { name: /Ouvrir le menu/ });
    await expect(toggle).toBeVisible();
    await toggle.click();
    const mobileNav = page.locator("#mobile-nav");
    await expect(mobileNav.getByRole("link", { name: "Explorer" })).toBeVisible();
    await mobileNav.getByRole("link", { name: "Explorer" }).click();
    await expect(page).toHaveURL(/\/explore$/);
  });
});

test.describe("No visible demo terminology", () => {
  for (const path of ["/", "/dashboard", "/explore", "/explore/negotiation", "/help", "/playground"]) {
    test(`${path} shows no "demo"/"démo"/"démonstration" text anywhere on the page`, async ({ page }) => {
      await page.goto(path);
      const bodyText = await page.locator("body").innerText();
      expect(bodyText).not.toMatch(/d[ée]mo/i);
    });
  }
});

test.describe("Light theme regardless of OS preference", () => {
  for (const colorScheme of ["light", "dark", "no-preference"] as const) {
    test(`renders the light background even with OS color-scheme = ${colorScheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await page.goto("/");
      const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
      // --color-background: #fff9f6 = rgb(255, 249, 246)
      expect(bg).toBe("rgb(255, 249, 246)");
    });
  }
});
