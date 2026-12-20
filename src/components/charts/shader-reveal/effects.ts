export const SHADER_REVEAL_EFFECTS = [
  "aurora",
  "strings",
  "electric",
  "glitch",
  "matrix",
] as const;

/** Look of the reveal. */
export type ShaderRevealEffect = (typeof SHADER_REVEAL_EFFECTS)[number];

/** Not public yet: lab-only effects. */
export const EXPERIMENTAL_SHADER_REVEAL_EFFECTS = [
  "smoke",
  "particles",
] as const;

export type ExperimentalShaderRevealEffect =
  (typeof EXPERIMENTAL_SHADER_REVEAL_EFFECTS)[number];

/** Every effect the renderer knows, public or not. */
export type AnyShaderRevealEffect =
  | ShaderRevealEffect
  | ExperimentalShaderRevealEffect;

/** `uEffect` index of each effect (index 0 = aurora). */
export const SHADER_EFFECT_ORDER: readonly AnyShaderRevealEffect[] = [
  ...SHADER_REVEAL_EFFECTS,
  ...EXPERIMENTAL_SHADER_REVEAL_EFFECTS,
];
