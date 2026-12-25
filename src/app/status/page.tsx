import type { Metadata } from "next";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { Button, Label, PageFrame, Panel, PanelSection } from "@/components/ds";
import { SiteFooter } from "@/components/home/site-footer";
import { Navbar } from "@/components/navbar";
import { StatusWidget } from "@/components/status/status-widget";

/** The status page on Avadhi that this one shows. */
const STATUS_SLUG = "portfolio";
const STATUS_URL = `https://avadhi.bearerop.in/status/${STATUS_SLUG}?utm_source=bearerop.in`;

export const metadata: Metadata = {
  // Its own preview picture (opengraph-image.tsx beside this file), on X as well
  twitter: { card: "summary_large_image" },
  title: "Status // Ankit Yadav",
  description: "Whether bearerop.in is up, with its uptime over the last 90 days.",
  alternates: { canonical: "/status" },
};

export default function Status() {
  return (
    <>
      <Navbar />
      <PageFrame>
        <main className="flex flex-col gap-6">
          <Panel
            label="Status"
            meta="Checked every 5 min"
            footer={
              <>
                <Button href="/" size="sm" variant="ghost" icon={<ArrowLeft className="size-4" />}>
                  Home
                </Button>
                <Label>Monitored by Avadhi</Label>
              </>
            }
          >
            <PanelSection>
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h1 className="font-sans text-2xl font-semibold tracking-tight">Status</h1>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                    Is this site up, and how the last 90 days went.
                  </p>
                </div>
                <Button href={STATUS_URL} size="sm" icon={<ArrowUpRight className="size-4" />}>
                  Full page
                </Button>
              </div>
            </PanelSection>
            <PanelSection>
              <StatusWidget slug={STATUS_SLUG} title="Status of bearerop.in" />
            </PanelSection>
          </Panel>
        </main>
        <SiteFooter />
      </PageFrame>
    </>
  );
}
