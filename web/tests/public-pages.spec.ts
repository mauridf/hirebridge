import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

async function expectNoSeriousA11yViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();

  const seriousViolations = results.violations.filter(
    (violation) => violation.impact === "critical" || violation.impact === "serious"
  );

  const summary = seriousViolations
    .flatMap((v) => v.nodes.map((n) => `- [${v.impact}] ${v.id}: ${n.html}`))
    .join("\n");

  expect(seriousViolations, `Violações de acessibilidade:\n${summary}`).toEqual([]);
}

test.describe("Páginas públicas", () => {
  test("home renderiza corretamente", async ({ page }) => {
    await page.goto("/");

    await expect(page).toHaveTitle(/HireBridge/);
    await expect(page.locator("h1").first()).toBeVisible();
  });

  test("home não possui violações críticas de acessibilidade", async ({ page }) => {
    await page.goto("/");
    await expectNoSeriousA11yViolations(page);
  });

  test("página de login renderiza o formulário", async ({ page }) => {
    await page.goto("/entrar");

    await expect(page.getByRole("heading", { name: /Entrar na sua conta/i })).toBeVisible();
    await expect(page.getByLabel(/E-mail/i)).toBeVisible();
    await expect(page.getByRole("button", { name: /^Entrar$/i })).toBeVisible();
  });

  test("página de planos renderiza e está acessível", async ({ page }) => {
    await page.goto("/planos");

    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page).toHaveTitle(/HireBridge/);
    await expectNoSeriousA11yViolations(page);
  });

  test("páginas legais renderizam e estão acessíveis", async ({ page }) => {
    await page.goto("/legal/privacidade");
    await expect(
      page.getByRole("heading", { name: /Política de Privacidade/i }).first()
    ).toBeVisible();
    await expectNoSeriousA11yViolations(page);

    await page.goto("/legal/termos");
    await expect(
      page.getByRole("heading", { name: /Termos de Uso/i }).first()
    ).toBeVisible();
    await expectNoSeriousA11yViolations(page);
  });

  test("páginas de ajuda e contato renderizam e estão acessíveis", async ({ page }) => {
    await page.goto("/ajuda");
    await expect(
      page.getByRole("heading", { name: /Como podemos ajudar/i }).first()
    ).toBeVisible();
    await expectNoSeriousA11yViolations(page);

    await page.goto("/contato");
    await expect(
      page.getByRole("heading", { name: /Fale com a equipe HireBridge/i }).first()
    ).toBeVisible();
    await expectNoSeriousA11yViolations(page);
  });

  test("página 404 customizada é exibida", async ({ page }) => {
    const response = await page.goto("/rota-inexistente-e2e");

    expect(response?.status()).toBe(404);
    await expect(
      page.getByRole("heading", { name: /Página não encontrada/i })
    ).toBeVisible();
    await expectNoSeriousA11yViolations(page);
  });
});
