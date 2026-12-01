import type { Metadata } from "next";
import { CraftPage } from "@/components/craft-page/craft-page";
import { PageFrame } from "@/components/ds";
import { SiteFooter } from "@/components/home/site-footer";
import { Navbar } from "@/components/navbar";
import { CraftProvider } from "@/contexts/craft-context";

export const metadata: Metadata = {
  // Its own preview picture (opengraph-image.tsx beside this file), on X as well
  twitter: { card: "summary_large_image" },
  title: "Craft // Interface components and interactions",
  description: "Interactive components and interaction details by Ankit Yadav, with the code to copy.",
  alternates: { canonical: "/craft" },
};

// A server component, so the navbar can read the blog index; the provider and page below are the client parts
export default function Craft() {
  return (
    <CraftProvider>
      <Navbar />
      <PageFrame>
        <CraftPage />
        <SiteFooter />
      </PageFrame>
    </CraftProvider>
  );
}
