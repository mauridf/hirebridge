import { expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

export async function assertNoA11yViolations(page: Page, context?: string) {
  const results = await new AxeBuilder({ page })
    .withTags(WCAG_TAGS)
    .analyze();

  const violations = results.violations;
  if (violations.length === 0) return;

  const summary = violations
    .map(
      (v) =>
        `- [${v.impact}] ${v.id}: ${v.help} (${v.nodes.length} ocorrência(s))`
    )
    .join("\n");

  expect(
    violations,
    `Violações de acessibilidade${context ? ` em ${context}` : ""}:\n${summary}`
  ).toHaveLength(0);
}