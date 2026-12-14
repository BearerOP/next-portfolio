"use client";

import { BlossomFooter } from "@/components/craft/blossom-footer";
import { BLOSSOM_DEFAULTS } from "./blossom-footer-demo";

/** The Blossom Footer's figure on the home page: the real component, live. */
export function BlossomFooterPreview() {
  return (
    <div className="font-sans">
      <BlossomFooter {...BLOSSOM_DEFAULTS} positions={undefined} />
    </div>
  );
}
