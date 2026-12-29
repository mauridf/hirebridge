import { companyDescribe, test } from "../fixtures/auth";
import { assertNoA11yViolations } from "../helpers/a11y";

companyDescribe("Acessibilidade - telas críticas da empresa", () => {
  test("página inicial", async ({ authenticatedPage: page, companyId }) => {
    await page.goto(`/empresa/${companyId}/inicio`);
    await assertNoA11yViolations(page, "inicio");
  });

  test("lista de vagas", async ({ authenticatedPage: page, companyId }) => {
    await page.goto(`/empresa/${companyId}/vagas`);
    await assertNoA11yViolations(page, "vagas");
  });

  test("equipe", async ({ authenticatedPage: page, companyId }) => {
    await page.goto(`/empresa/${companyId}/equipe`);
    await assertNoA11yViolations(page, "equipe");
  });

  test("configurações", async ({ authenticatedPage: page, companyId }) => {
    await page.goto(`/empresa/${companyId}/configuracoes`);
    await assertNoA11yViolations(page, "configuracoes");
  });

  test("plano", async ({ authenticatedPage: page, companyId }) => {
    await page.goto(`/empresa/${companyId}/plano`);
    await assertNoA11yViolations(page, "plano");
  });

  test("editor da landing page", async ({ authenticatedPage: page, companyId }) => {
    await page.goto(`/empresa/${companyId}/landing/editor`);
    await assertNoA11yViolations(page, "landing-editor");
  });
});
