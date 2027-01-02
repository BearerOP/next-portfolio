// Writes registry.json, the shadcn registry of the crafts, from the catalog.
// `pnpm registry` runs this and then `shadcn build`, which writes public/r/<name>.json:
// what `shadcn add @bearer/<name>` downloads. Run it after changing a craft's files.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

const catalog = readFileSync("src/components/craft-page/catalog.tsx", "utf8");

/** A craft's name and description, read from its catalog entry so the two never drift. */
const meta = (id) => {
  const entry = catalog.slice(catalog.indexOf(`id: "${id}"`));
  const name = entry.match(/name: "([^"]+)"/)[1];
  const description = entry.match(/description:\s*\n?\s*"((?:[^"\\]|\\.)*)"/)[1];
  return { name, description: JSON.parse(`"${description}"`) };
};

// Installed where the usage listings import them from: @/components/craft/<file>
const component = (file) => ({ path: `src/components/craft/${file}`, type: "registry:component", target: `components/craft/${file}` });
// The other products' marks that Feature Cards draws, at the path it reads them from
const marks = readdirSync("public/images/marks").map((file) => ({ path: `public/images/marks/${file}`, type: "registry:file", target: `public/images/marks/${file}` }));

// Every craft that is a web component. App Icon Switcher (React Native) and Package My Work (a Claude skill) are not
const crafts = [
  ["soft-reader", ["soft-reader.tsx"]],
  ["line-laptop", ["line-laptop.tsx"]],
  ["subscription-calendar", ["subscription-calendar.tsx", "subscription-calendar-model.ts", "subscription-calendar-services.ts", "subscription-calendar-sounds.ts"], { dependencies: ["motion"] }],
  ["card-spread", ["card-spread.tsx"]],
  ["mailbox", ["mailbox.tsx"]],
  ["seek-preview", ["seek-preview.tsx"]],
  ["prize-card", ["prize-card.tsx", "prize-card-sounds.ts", "prize-card-styles.ts"]],
  ["empty-state", ["empty-state.tsx"]],
  ["graph-light", ["graph-light.tsx"]],
  ["folder", ["folder.tsx"]],
  ["memory-board", ["memory-board.tsx"]],
  ["agent-trail", ["agent-trail.tsx"]],
  ["feature-cards", ["feature-cards.tsx"], { dependencies: ["lucide-react"], files: marks }],
  ["soft-icons", ["soft-icons.tsx"]],
  ["blossom-footer", ["blossom-footer.tsx", "blossom-footer-engine.ts"]],
  ["usage-meter", ["usage-meter.tsx"]],
  ["peek-card", ["peek-card.tsx"]],
  ["dither-footer", ["dither-footer.tsx", "dither-footer-engine.ts"]],
  ["tactile-button", ["tactile-button.tsx"], { dependencies: ["class-variance-authority", "lucide-react"], registryDependencies: ["utils"] }],
  ["comet-text", ["comet-text.tsx"]],
  ["dia-footer", ["stretchy-footer.tsx", "stretchy-footer-vanilla.ts"], { registryDependencies: ["utils"] }],
  ["dia-text", ["dia-text.tsx"]],
  ["toast-notification", ["toast-notification.tsx"]],
  ["family-style-modal", ["family-style-modal.tsx"], { dependencies: ["motion", "lucide-react"] }],
  ["origin-aware-cards", ["origin-aware-cards.tsx"], { dependencies: ["motion"] }],
];

const items = crafts.map(([id, files, extra = {}]) => {
  const { name, description } = meta(id);
  return {
    name: id,
    type: "registry:component",
    title: name,
    description,
    ...(extra.dependencies && { dependencies: extra.dependencies }),
    ...(extra.registryDependencies && { registryDependencies: extra.registryDependencies }),
    files: [...files.map(component), ...(extra.files ?? [])],
  };
});

writeFileSync(
  "registry.json",
  `${JSON.stringify({ $schema: "https://ui.shadcn.com/schema/registry.json", name: "bearer", homepage: "https://www.bearerop.in/craft", items }, null, 2)}\n`
);
console.log(`registry.json: ${items.length} crafts`);
