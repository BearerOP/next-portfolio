import type { Metadata } from "next";
import Link from "next/link";
import { PageFrame, Panel } from "@/components/ds";
import { Navbar } from "@/components/navbar";

// A workbench, not a page of the site: kept out of search and the sitemap
export const metadata: Metadata = {
  title: "Prototype",
  robots: { index: false, follow: false },
};

/** Each prototype lives in its own folder beside this file; list it here. */
const prototypes = [
  {
    href: "/prototype/about",
    label: "About text",
    note: "Eight ways to tone the introduction, so what matters reads first",
  },
  {
    href: "/prototype/day-slider",
    label: "Day slider",
    note: "Six ways to turn the day on the Dither Footer",
  },
  {
    href: "/prototype/graph-light",
    label: "Graph light",
    note: "Eleven ways to light a chart: four hand-built, seven on Bklit Shader Reveal",
  },
  {
    href: "/prototype/peek-card",
    label: "Peek Card",
    note: "Surface, entrance, position and wobble",
  },
  {
    href: "/prototype/tree",
    label: "Blossom tree",
    note: "The dithered tree: in the footer, and as a scene of its own",
  },
];

export default function Prototype() {
  return (
    <>
      <Navbar />
      <PageFrame petals="few">
        <main className="flex flex-col gap-6">
          <Panel label="Prototypes" meta="Not in Craft yet">
            <ul className="flex flex-col">
              {prototypes.map((one) => (
                <li
                  key={one.href}
                  className="border-b border-line last:border-b-0"
                >
                  <Link
                    href={one.href}
                    className="flex items-baseline justify-between gap-4 p-4 text-sm hover:bg-muted"
                  >
                    <span className="text-foreground">{one.label}</span>
                    <span className="text-muted-foreground">{one.note}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
        </main>
      </PageFrame>
    </>
  );
}
