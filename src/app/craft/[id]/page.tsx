import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { catalog } from "@/components/craft-page/catalog";
import { CraftPage } from "@/components/craft-page/craft-page";
import { Breadcrumbs, PageFrame } from "@/components/ds";
import { SiteFooter } from "@/components/home/site-footer";
import { Navbar } from "@/components/navbar";
import { CraftProvider } from "@/contexts/craft-context";

interface Props {
  params: { id: string };
}

export function generateStaticParams() {
  return catalog.map((entry) => ({ id: entry.id }));
}

export function generateMetadata({ params }: Props): Metadata {
  const entry = catalog.find((candidate) => candidate.id === params.id);
  if (!entry) return {};
  return {
    title: `${entry.name} // Craft`,
    description: entry.description,
    alternates: { canonical: `/craft/${entry.id}`, types: { "text/markdown": `/craft/${entry.id}/md` } },
    // Its own preview picture (opengraph-image.tsx beside this file), on X as well
    twitter: { card: "summary_large_image" },
    openGraph: { title: entry.name, description: entry.description, url: `/craft/${entry.id}` },
  };
}

/** One craft at its own address, so it can be linked and shared: /craft/dia-text. */
export default function Craft({ params }: Props) {
  const entry = catalog.find((candidate) => candidate.id === params.id);
  if (!entry) notFound();

  return (
    <CraftProvider initial={params.id}>
      <Navbar />
      <PageFrame>
        <div className="mb-3">
          <Breadcrumbs
            items={[{ label: "Home", href: "/" }, { label: "Craft", href: "/craft" }, { label: entry.name }]}
          />
        </div>
        <CraftPage />
        <SiteFooter />
      </PageFrame>
    </CraftProvider>
  );
}
