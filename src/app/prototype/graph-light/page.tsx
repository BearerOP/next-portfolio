import type { Metadata } from "next";
import { Label, PageFrame } from "@/components/ds";
import { Navbar } from "@/components/navbar";
import { BklitVariants } from "./bklit-variants";
import { GraphLightVariants } from "./variants";

// A workbench, not a page of the site: kept out of search and the sitemap
export const metadata: Metadata = {
  title: "Prototype // Graph light",
  robots: { index: false, follow: false },
};

export default function Prototype() {
  return (
    <>
      <Navbar />
      <PageFrame petals="few">
        <main className="flex flex-col gap-6">
          <Label>A–D · Hand-built WebGL light</Label>
          <GraphLightVariants />
          <Label className="mt-6">E–K · Bklit Shader Reveal on Bklit charts</Label>
          <BklitVariants />
        </main>
      </PageFrame>
    </>
  );
}
