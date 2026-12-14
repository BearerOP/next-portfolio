import type { Metadata } from "next";
import { PageFrame, Panel } from "@/components/ds";
import { Navbar } from "@/components/navbar";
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
          <Panel label="Blossom tree" meta="Four directions">
            <Trees />
          </Panel>
        </main>
      </PageFrame>
    </>
  );
}
