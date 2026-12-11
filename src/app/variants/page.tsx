import type { Metadata } from "next";
import { Suspense } from "react";
import { Variants } from "./variants";

// A workbench, not a page of the site: kept out of search and the sitemap
export const metadata: Metadata = {
  title: "Variants // Dither Footer",
  robots: { index: false, follow: false },
};

export default function VariantsPage() {
  return (
    // The picker reads its selection from the address
    <Suspense>
      <Variants />
    </Suspense>
  );
}
