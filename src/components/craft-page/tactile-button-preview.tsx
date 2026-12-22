"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { TactileButton } from "@/components/craft/tactile-button";
import type { Act } from "@/components/stageshow/kit/act";
import { Stage } from "@/components/stageshow/kit/stage";
// The Stageshow kit's tokens, mapped onto the site's
import "@/components/split-tool/split-demo.css";

/*
 * A cursor walkthrough of the tactile button, for its figure on the home
 * page. Built on the Stageshow kit: the kit draws the cursor and plays the
 * script; the button in the scene is the real component.
 *
 * One loop, about seven seconds: the cursor presses Save changes (the
 * surface gives, the label stays), the bars turn while it saves, the check
 * draws itself, and the button returns to rest.
 *
 * Illustration only: nothing here is a live control.
 */

interface Scene {
  pressed: boolean;
  phase: "idle" | "loading" | "success";
}

const START: Scene = { pressed: false, phase: "idle" };
// The frame people see when nothing plays: the result, left on screen
const POSTER: Scene = { pressed: false, phase: "success" };

const script = async (a: Act<Scene>) => {
  await a.wait(900);
  await a.move("button");
  await a.set({ pressed: true });
  await a.click();
  await a.set({ pressed: false, phase: "loading" });
  // Step aside while it saves, so the cursor is not sitting on the label
  await a.move("rest");
  await a.wait(1000);
  await a.set({ phase: "success" });
  await a.wait(2000);
  await a.set({ phase: "idle" });
  await a.wait(900);
};

export function TactileButtonPreview() {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  return (
    // `overflow-hidden`: the stage is 240px tall until its script scales it to the box, and a box that
    // shows its overflow grows to fit it (40px taller than 16:9 on a phone, then back)
    <div className="flex aspect-video w-full items-center justify-center overflow-hidden bg-hatch">
      <Stage<Scene>
        width={480}
        height={240}
        initial={START}
        poster={POSTER}
        script={script}
        cursor={{ at: "rest", style: "arrow", ripple: true }}
        theme={mounted && resolvedTheme === "light" ? "light" : "dark"}
        palette="mono"
        className="split-demo"
        fill
      >
        {(scene) => (
          <>
            <div className="absolute inset-0 flex items-center justify-center">
              {/* A span, not a button: the stage hands buttons back to the browser's own styling */}
              <TactileButton
                render={<span />}
                data-target="button"
                data-cursor="pointer"
                data-pressed={scene.pressed ? "" : undefined}
                loading={scene.phase === "loading"}
                success={scene.phase === "success" && "Saved"}
              >
                Save changes
              </TactileButton>
            </div>
            <span data-target="rest" className="absolute bottom-6 right-16" />
          </>
        )}
      </Stage>
    </div>
  );
}
