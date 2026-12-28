import registry from "../../../registry.json";

/**
 * The crafts as a shadcn registry: `scripts/registry.mjs` writes registry.json
 * and `pnpm registry` builds it into public/r/<name>.json, which the CLI downloads.
 */
export const REGISTRY = {
  namespace: "@bearer",
  url: "https://www.bearerop.in/r",
  /**
   * Whether `@bearer` is in shadcn's public index (ui.shadcn.com/r/registries.json),
   * which it has been since 2026-12-28. A visitor's CLI finds `@bearer/<name>` through
   * that index; if the listing is ever dropped, set this to false and commands give
   * the full address instead.
   */
  listed: true,
} as const;

const names = new Set(registry.items.map((item) => item.name));

/** Whether a craft can be installed with the shadcn CLI. */
export const inRegistry = (id: string) => names.has(id);

export const PACKAGE_MANAGERS = ["pnpm", "npm", "yarn", "bun"] as const;
export type PackageManager = (typeof PACKAGE_MANAGERS)[number];

const runners: Record<PackageManager, string> = {
  pnpm: "pnpm dlx shadcn@latest add",
  npm: "npx shadcn@latest add",
  yarn: "yarn dlx shadcn@latest add",
  bun: "bunx --bun shadcn@latest add",
};

/** The one line that installs a craft: its files, the packages it needs, and anything it builds on. */
export function installCommand(id: string, manager: PackageManager) {
  const item = REGISTRY.listed ? `${REGISTRY.namespace}/${id}` : `${REGISTRY.url}/${id}.json`;
  return `${runners[manager]} ${item}`;
}
