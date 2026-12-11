/**
 * Configuration for `pnpm lint:ds` (scripts/ds-lint.mjs).
 * Rules and their reasons are documented in DESIGN.md.
 */
export default {
  /** Where application UI lives. Everything here is linted unless ignored below. */
  include: ["src/app", "src/components"],

  /** The design system itself. `@ds-replaces` and `@ds-limit` tags are read from here. */
  componentsDir: "src/components/ds",

  /** The only source files allowed to contain raw colour values. */
  tokenFiles: ["src/components/ds/tokens.ts"],

  ignore: [
    // Vendored shadcn/ui and Magic UI primitives. They follow the tokens through
    // the CSS variables in globals.css, but their markup is not ours to restyle.
    "src/components/ui",
    "src/components/magicui",
    // The vendored Stageshow kit (MIT), which draws the cursor walkthrough on
    // /split. It is restyled to the site's tokens from split-demo.css.
    "src/components/stageshow",
    // The standalone demo components shown on /craft, and their code snippets.
    // Visitors copy these, so they deliberately carry their own colours and raw
    // markup. The /craft page itself (src/components/craft-page) IS linted.
    "src/components/craft",
    // The /variants workbench: explorations of a craft component, each with its
    // own colours, behind the prototype picker, whose look is a fixed spec that
    // must not follow the site's tokens. Not linked from the site or indexed.
    "src/app/variants",
  ],
};
