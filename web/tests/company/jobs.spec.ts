import { companyDescribe, test, expect } from "../fixtures/auth";

companyDescribe("Vagas", () => {
  test("cria e publica uma vaga", async ({ authenticatedPage: page, companyId }) => {
    await page.goto(`/empresa/${companyId}/vagas/nova`);
    await page.getByLabel("Título da vaga").fill("Desenvolvedor Backend .NET E2E");
    await page.getByLabel("Área").fill("Tecnologia");
    // ... preencher demais campos obrigatórios
    await page.getByRole("button", { name: /salvar/i }).click();
    await expect(page.getByText(/vaga criada/i)).toBeVisible();
  });
});
