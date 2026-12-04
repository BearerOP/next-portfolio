"use client";

import { Check, RotateCcw } from "lucide-react";
import { useState } from "react";
import { TactileButton } from "@/components/craft/tactile-button";
import { Button, Label, Segmented } from "@/components/ds";

const sizes = [
  { value: "sm", label: "Small" },
  { value: "md", label: "Medium" },
  { value: "lg", label: "Large" },
] as const;

const toggles = ["loading", "disabled", "rounded", "flat", "success"] as const;

type Settings = { size: (typeof sizes)[number]["value"] } & Record<(typeof toggles)[number], boolean>;

const DEFAULTS: Settings = { size: "lg", loading: false, disabled: false, rounded: false, flat: false, success: false };

/** The button on a stage, with its settings beside it and a way back to the defaults. */
export function TactileButtonDemo() {
  const [settings, setSettings] = useState(DEFAULTS);
  const changed = (Object.keys(DEFAULTS) as (keyof Settings)[]).some((key) => settings[key] !== DEFAULTS[key]);

  return (
    <div className="grid w-full sm:grid-cols-2">
      <div className="flex min-h-64 items-center justify-center border-b border-line bg-hatch p-4 sm:border-b-0 sm:border-r">
        <TactileButton
          size={settings.size}
          loading={settings.loading}
          disabled={settings.disabled}
          rounded={settings.rounded}
          flat={settings.flat}
          success={settings.success && "Saved"}
          iconStart={<Check />}
        >
          Success
        </TactileButton>
      </div>
      <div className="flex flex-col gap-4 p-4">
        <div className="flex flex-col items-start gap-2">
          <Label>Variant</Label>
          <Segmented aria-label="Variant" options={[{ value: "default", label: "Default" }]} value="default" onChange={() => {}} />
        </div>
        <div className="flex flex-col items-start gap-2">
          <Label>Size</Label>
          <Segmented
            aria-label="Size"
            options={sizes}
            value={settings.size}
            onChange={(size) => setSettings((value) => ({ ...value, size }))}
          />
        </div>
        <div className="flex flex-col items-start gap-2">
          <Label>States</Label>
          <div className="flex flex-wrap gap-2">
            {toggles.map((toggle) => (
              <Button
                key={toggle}
                size="sm"
                variant={settings[toggle] ? "secondary" : "ghost"}
                aria-pressed={settings[toggle]}
                onClick={() => setSettings((value) => ({ ...value, [toggle]: !value[toggle] }))}
              >
                {toggle}
              </Button>
            ))}
          </div>
        </div>
        <div className="mt-auto flex justify-end border-t border-line pt-4">
          <Button
            size="sm"
            variant="ghost"
            disabled={!changed}
            icon={<RotateCcw className="size-4" />}
            onClick={() => setSettings(DEFAULTS)}
          >
            Reset
          </Button>
        </div>
      </div>
    </div>
  );
}
