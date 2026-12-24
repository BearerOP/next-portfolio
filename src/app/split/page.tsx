import type { Metadata } from "next";
import { PageFrame } from "@/components/ds";
import { SiteFooter } from "@/components/home/site-footer";
import { Navbar } from "@/components/navbar";
import { SplitGuide } from "@/components/split-tool/split-guide";
import { SplitTool } from "@/components/split-tool/split-tool";

const title = "Split // Cut a wide image into parts";
const description =
  "Cut a wide image into two, three or four parts that read as one continuous picture in a multi-image post. Runs in your browser; nothing is uploaded.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/split" },
  // Its own preview picture (its project card, opengraph-image.jpg beside this file), on X as well
  twitter: { card: "summary_large_image" },
  // Without these the preview would carry the home page's title under Split's picture
  openGraph: { title, description, url: "/split" },
};

export default function Split() {
  return (
    <>
      <Navbar />
      <PageFrame>
        <main className="flex flex-col gap-6">
          <SplitTool />
          <SplitGuide />
        </main>
        <SiteFooter />
      </PageFrame>
    </>
  );
}
