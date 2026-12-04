"use client";

import { useState } from "react";
import { TactileButton, type TactileButtonProps } from "@/components/craft/tactile-button";
import { TactileButtonDemo } from "@/components/craft-page/tactile-button-demo";
import { Label, Tabs } from "@/components/ds";

const layouts = [
  { id: "stage", label: "Stage" },
  { id: "matrix", label: "Matrix" },
  { id: "strip", label: "Strip" },
  { id: "spec", label: "Spec list" },
] as const;

const sizes = ["sm", "md", "lg"] as const;

const states: readonly { name: string; note: string; props: Partial<TactileButtonProps> }[] = [
  { name: "Default", note: "Raised: gradient, lit edge, soft shadow", props: {} },
  { name: "Rounded", note: "The same surface as a pill", props: { rounded: true } },
  { name: "Flat", note: "The plain fill, no gradient or shadow", props: { flat: true } },
  { name: "Loading", note: "Bars loader; the width does not change", props: { loading: true } },
  { name: "Success", note: "A drawn check and a new label", props: { success: "Saved" } },
  { name: "Disabled", note: "Dimmed, and ignores clicks", props: { disabled: true } },
];

/** Every size against every state, read like a table. */
function Matrix() {
  return (
    <div className="grid grid-cols-4 items-center gap-4 p-4">
      <span />
      {sizes.map((size) => (
        <Label key={size}>{size}</Label>
      ))}
      {states.map((state) => (
        // A fragment per row keeps all cells in the one grid, so the columns line up
        <div key={state.name} className="contents">
          <Label>{state.name}</Label>
          {sizes.map((size) => (
            <div key={size}>
              <TactileButton size={size} {...state.props}>
                Save
              </TactileButton>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

/** One row at one size, each state captioned underneath. */
function Strip() {
  return (
    <ul className="flex gap-6 overflow-x-auto p-4">
      {states.map((state) => (
        <li key={state.name} className="flex shrink-0 flex-col items-start gap-2">
          <TactileButton size="md" {...state.props}>
            Save changes
          </TactileButton>
          <Label>{state.name}</Label>
        </li>
      ))}
    </ul>
  );
}

/** A ruled list: what the state is on the left, the button on the right. */
function SpecList() {
  return (
    <ul>
      {states.map((state) => (
        <li key={state.name} className="flex items-center justify-between gap-4 border-b border-line p-4 last:border-b-0">
          <div className="flex flex-col gap-1">
            <span className="font-sans text-sm font-semibold">{state.name}</span>
            <span className="text-xs text-muted-foreground">{state.note}</span>
          </div>
          <TactileButton size="md" {...state.props}>
            Save changes
          </TactileButton>
        </li>
      ))}
    </ul>
  );
}

/** Four ways to arrange the button's sizes and states, to pick one for the Craft page. */
export function Layouts() {
  const [layout, setLayout] = useState<(typeof layouts)[number]["id"]>("stage");

  return (
    <>
      <Tabs aria-label="Arrangement" items={layouts} value={layout} onChange={setLayout} />
      {layout === "stage" && <TactileButtonDemo />}
      {layout === "matrix" && <Matrix />}
      {layout === "strip" && <Strip />}
      {layout === "spec" && <SpecList />}
    </>
  );
}
