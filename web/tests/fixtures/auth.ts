import { test as base, expect, type Page } from "@playwright/test";

type AuthFixtures = {
  companyId: string;
  authenticatedPage: Page;
};

export const test = base.extend<AuthFixtures>({
  companyId: async ({}, provide) => {
    // TODO: obter dinamicamente do seed ou variável de ambiente
    await provide(process.env.E2E_COMPANY_ID ?? "SEU_COMPANY_ID_AQUI");
  },

  authenticatedPage: async ({ page, companyId }, provide) => {
    await page.goto("/entrar");
    await page.getByLabel("E-mail").fill(process.env.E2E_EMAIL ?? "renata@acme.com.br");
    await page.getByLabel("Senha").fill(process.env.E2E_PASSWORD ?? "SenhaForte#2026");
    await page.getByRole("button", { name: /entrar/i }).click();
    await expect(page).toHaveURL(new RegExp(`/empresa/${companyId}/inicio`));
    await provide(page);
  },
});

export { expect };