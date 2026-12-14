import type { Metadata } from "next";
import { PageFrame, Panel } from "@/components/ds";
import { Navbar } from "@/components/navbar";
import { Entrances, Positions, Surfaces, Wobbles } from "./peeks";

// A workbench, not a page of the site: kept out of search and the sitemap
export const metadata: Metadata = {
  title: "Prototype // Peek Card",
  robots: { index: false, follow: false },
};

export default function Prototype() {
  return (
    <>
      <Navbar />
      <PageFrame petals="few">
        <main className="flex flex-col gap-6">
          <Panel label="Surface" meta="How it is lit">
            <Surfaces />
          </Panel>
          <Panel label="Entrance" meta="How it comes in">
            <Entrances />
          </Panel>
          <Panel label="Position" meta="Where it opens">
            <Positions />
          </Panel>
          <Panel label="Wobble" meta="How it takes a push">
            <Wobbles />
          </Panel>
        </main>
      </PageFrame>
    </>
  );
}
