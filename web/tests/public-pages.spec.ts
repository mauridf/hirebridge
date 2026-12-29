import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("Páginas públicas", () => {
  test("home renderiza corretamente", async ({ page }) => {
    await page.goto("/");

    await expect(page).toHaveTitle(/HireBridge/);
    await expect(page.locator("h1").first()).toBeVisible();
  });

  test("home não possui violações críticas de acessibilidade", async ({ page }) => {
    await page.goto("/");

    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();

    const seriousViolations = results.violations.filter(
      (violation) => violation.impact === "critical" || violation.impact === "serious"
    );

    expect(seriousViolations).toEqual([]);
  });

  test("página de login renderiza o formulário", async ({ page }) => {
    await page.goto("/entrar");

    await expect(page.getByRole("heading", { name: /Entrar na sua conta/i })).toBeVisible();
    await expect(page.getByLabel(/E-mail/i)).toBeVisible();
    await expect(page.getByRole("button", { name: /^Entrar$/i })).toBeVisible();
  });
});
