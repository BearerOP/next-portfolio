import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { Button, Label, PageFrame, Panel, PanelSection } from "@/components/ds";
import { SiteFooter } from "@/components/home/site-footer";
import { Navbar } from "@/components/navbar";
import { PhotoWall } from "@/components/photography/photo-wall";
import photographs from "@/data/photography.json";

export const metadata: Metadata = {
  // Its own preview picture (opengraph-image.tsx beside this file), on X as well
  twitter: { card: "summary_large_image" },
  title: "Photography // Ankit Yadav",
  description: "Photographs by Ankit Yadav: skies, streets and places, taken on the way.",
  alternates: { canonical: "/photography" },
};

/**
 * Photographs taken together sit together in file order (three of one gate,
 * four of one table). Stepping through the list by a stride that shares no
 * factor with its length visits every picture once and lands neighbours far
 * apart, the same way on every visit.
 */
function spread<T>(list: readonly T[]) {
  const strides = [19, 17, 23, 13, 11, 7, 5, 3, 1];
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
  const stride = strides.find((step) => step < list.length && gcd(step, list.length) === 1) ?? 1;
  return list.map((_, index) => list[(index * stride) % list.length]);
}

const wall = spread(photographs);

/**
 * Every photograph, as a masonry wall: columns of pictures in three shapes,
 * mixed up. The list and the sizes come from `pnpm photos`.
 */
export default function Photography() {
  return (
    <>
      <Navbar />
      <PageFrame petals="few">
        <main className="flex flex-col gap-6">
          <Panel label="Photography" meta={`${photographs.length} frames`}>
            <PanelSection>
              <h1 className="font-sans text-2xl font-semibold tracking-tight">Photography</h1>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                Skies, streets and places, taken on the way. Mostly on a phone.
              </p>
            </PanelSection>
          </Panel>

          <Panel
            label="Frames"
            meta="Press one to open it"
            footer={
              <>
                <Button href="/" size="sm" variant="ghost" icon={<ArrowLeft className="size-4" />}>
                  Home
                </Button>
                <Label>{photographs.length} photographs</Label>
              </>
            }
          >
            <PanelSection>
              <PhotoWall photographs={wall} />
            </PanelSection>
          </Panel>
        </main>
        <SiteFooter />
      </PageFrame>
    </>
  );
}
