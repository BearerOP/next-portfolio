import type { Metadata } from "next";
import { PageFrame, Panel } from "@/components/ds";
import { Navbar } from "@/components/navbar";
import { DaySliders } from "./sliders";

// A workbench, not a page of the site: kept out of search and the sitemap
export const metadata: Metadata = {
  title: "Prototype // Day slider",
  robots: { index: false, follow: false },
};

export default function Prototype() {
  return (
    <>
      <Navbar />
      <PageFrame petals="few">
        <main className="flex flex-col gap-6">
          <Panel label="Day slider" meta="On the Dither Footer">
            <DaySliders />
          </Panel>
        </main>
      </PageFrame>
    </>
  );
}
