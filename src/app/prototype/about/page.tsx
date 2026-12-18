import type { Metadata } from "next";
import { PageFrame, Panel } from "@/components/ds";
import { Navbar } from "@/components/navbar";
import { AboutVariants } from "./about-variants";

// A workbench, not a page of the site: kept out of search and the sitemap
export const metadata: Metadata = {
  title: "Prototype // About text",
  robots: { index: false, follow: false },
};

export default function Prototype() {
  return (
    <>
      <Navbar />
      <PageFrame petals="few">
        <main className="flex flex-col gap-6">
          <Panel label="About text" meta="What reads first, in PortfolioSans">
            <AboutVariants />
          </Panel>
        </main>
      </PageFrame>
    </>
  );
}
