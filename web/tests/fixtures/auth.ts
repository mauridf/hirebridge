import { test as base, expect, type Page } from "@playwright/test";

/**
 * Testes autenticados da empresa exigem uma API acessível (NEXT_PUBLIC_API_URL)
 * e as variáveis E2E_EMAIL, E2E_PASSWORD e E2E_COMPANY_ID. Quando não estão
 * definidas (ex.: CI sem secrets/backend), os cenários são ignorados em vez de
 * falhar.
 */
export const E2E_EMAIL = process.env.E2E_EMAIL ?? "";
export const E2E_PASSWORD = process.env.E2E_PASSWORD ?? "";
export const E2E_COMPANY_ID = process.env.E2E_COMPANY_ID ?? "";

export const e2eEnabled = Boolean(E2E_EMAIL && E2E_PASSWORD && E2E_COMPANY_ID);

/** Substitui `test.describe`: vira `describe.skip` quando o E2E autenticado não está configurado. */
export function companyDescribe(title: string, callback: () => void) {
  if (e2eEnabled) {
    base.describe(title, callback);
  } else {
    base.describe.skip(
      `${title} (defina E2E_EMAIL, E2E_PASSWORD e E2E_COMPANY_ID para executar)`,
      callback
    );
  }
}

type AuthFixtures = {
  companyId: string;
  authenticatedPage: Page;
};

export const test = base.extend<AuthFixtures>({
  companyId: async ({}, provide) => {
    await provide(E2E_COMPANY_ID);
  },

  authenticatedPage: async ({ page, companyId }, provide) => {
    await page.goto("/entrar");
    await page.getByLabel("E-mail").fill(E2E_EMAIL);
    await page.getByLabel("Senha").fill(E2E_PASSWORD);
    await page.getByRole("button", { name: /entrar/i }).click();
    await expect(page).toHaveURL(new RegExp(`/empresa/${companyId}/inicio`));
    await provide(page);
  },
});

export { expect };
