import type { Metadata } from "next";
import { PageFrame, Panel } from "@/components/ds";
import { Navbar } from "@/components/navbar";
import { DitherTrees } from "./dither-trees";
import { Trees } from "./trees";

// A workbench, not a page of the site: kept out of search and the sitemap
export const metadata: Metadata = {
  title: "Prototype // Blossom tree",
  robots: { index: false, follow: false },
};

export default function Prototype() {
  return (
    <>
      <Navbar />
      <PageFrame petals="few">
        <main className="flex flex-col gap-6">
          <Panel label="In the footer" meta="The component as it is now">
            <Trees />
          </Panel>
          <Panel label="Dithered tree" meta="The standalone scene">
            <DitherTrees />
          </Panel>
        </main>
      </PageFrame>
    </>
  );
}
