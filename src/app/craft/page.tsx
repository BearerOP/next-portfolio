import type { Metadata } from "next";
import { CraftIndex } from "@/components/craft-page/craft-index";
import { PageFrame } from "@/components/ds";
import { SiteFooter } from "@/components/home/site-footer";
import { Navbar } from "@/components/navbar";

export const metadata: Metadata = {
  // Its own preview picture (opengraph-image.tsx beside this file), on X as well
  twitter: { card: "summary_large_image" },
  title: "Craft // Interface components and interactions",
  description: "Interactive components and interaction details by Ankit Yadav, with the code to copy.",
  alternates: { canonical: "/craft" },
};

// A server component, so the navbar can read the blog index; the index below is the client part
export default function Craft() {
  return (
    <>
      <Navbar />
      <PageFrame width="wide" petals="few">
        <CraftIndex />
        <SiteFooter />
      </PageFrame>
    </>
  );
}
