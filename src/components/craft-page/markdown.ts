import type { CraftEntry } from "./catalog";
import { inRegistry, installCommand } from "./registry";

const fence = (code: string, language: string) => `\`\`\`${language}\n${code.trimEnd()}\n\`\`\``;

/**
 * One craft as a Markdown document: what it is, how to install it, the code,
 * its features and props. Served at /craft/<id>/md, copied by "Copy page",
 * and what an assistant is pointed at by the "Open in" links.
 */
export function craftMarkdown(entry: CraftEntry, pageUrl: string): string {
  const parts: string[] = [`# ${entry.name}`, entry.description.replace(/\.?$/, "."), `Live demo: ${pageUrl}`];

  parts.push("## Install");
  if (inRegistry(entry.id)) {
    parts.push("With the shadcn CLI (pnpm dlx, yarn dlx or bunx work the same way):", fence(installCommand(entry.id, "npm"), "bash"), "Or by hand:");
  }
  entry.steps.forEach((step, index) => {
    parts.push(`### ${index + 1}. ${step.title}`);
    if (step.body) parts.push(step.body);
    if (step.code) parts.push(fence(step.code, "bash"));
    if (step.listings) {
      parts.push("#### Usage", fence(step.listings.usage, "tsx"), "#### Source", fence(step.listings.source, "tsx"));
    }
  });

  parts.push(`## ${entry.featuresLabel}`);
  parts.push(
    entry.features
      .map((feature) => `- **${feature.title}**${feature.description ? `: ${feature.description}` : ""}`)
      .join("\n")
  );

  if (entry.props) {
    const row = (cells: readonly string[]) => `| ${cells.map((cell) => cell.replace(/\|/g, "\\|")).join(" | ")} |`;
    parts.push(
      "## Props",
      [row(entry.props.columns), row(entry.props.columns.map(() => "---")), ...entry.props.rows.map(row)].join("\n")
    );
    if (entry.props.note) parts.push(entry.props.note);
  }

  return `${parts.join("\n\n")}\n`;
}
