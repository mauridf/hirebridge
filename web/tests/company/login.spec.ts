import { test, expect } from "../fixtures/auth";

test.describe("Login da empresa", () => {
  test("redireciona para página inicial após login bem-sucedido", async ({ page, companyId }) => {
    await page.goto("/entrar");
    await page.getByLabel("E-mail").fill(process.env.E2E_EMAIL ?? "renata@acme.com.br");
    await page.getByLabel("Senha").fill(process.env.E2E_PASSWORD ?? "SenhaForte#2026");
    await page.getByRole("button", { name: /entrar/i }).click();
    await expect(page).toHaveURL(new RegExp(`/empresa/${companyId}/inicio`));
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("exibe erro com credenciais inválidas", async ({ page }) => {
    await page.goto("/entrar");
    await page.getByLabel("E-mail").fill("invalido@example.com");
    await page.getByLabel("Senha").fill("senha-errada");
    await page.getByRole("button", { name: /entrar/i }).click();
    await expect(page.getByText(/credenciais inválidas/i)).toBeVisible();
  });
});