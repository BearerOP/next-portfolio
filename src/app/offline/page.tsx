import type { Metadata } from "next";
import { Button, Label, PageFrame, Panel, PanelSection } from "@/components/ds";
import { SiteFooter } from "@/components/home/site-footer";
import { Navbar } from "@/components/navbar";
import { Retry } from "@/components/offline/retry";

// Shown by the service worker (public/sw.js) in place of a page it has no copy of
export const metadata: Metadata = {
  title: "Offline // No connection",
  robots: { index: false, follow: false },
};

export default function Offline() {
  return (
    <>
      <Navbar />
      <PageFrame>
        <main>
          <Panel
            label="Error // Offline"
            meta="No connection"
            footer={
              <>
                <Label>Sheet --</Label>
                <Label>Saved copies only</Label>
              </>
            }
          >
            <PanelSection label="Status // Offline">
              <h1 className="font-sans text-2xl font-semibold tracking-tight">You are offline.</h1>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                This page has not been saved on this device yet. Pages you have already opened
                still work, and this one will load when the connection is back.
              </p>
            </PanelSection>
            <PanelSection className="flex flex-wrap items-center gap-2">
              <Retry />
              <Button href="/" variant="ghost">
                Home
              </Button>
              <Button href="/blog" variant="ghost">
                Blog
              </Button>
              <Button href="/craft" variant="ghost">
                Craft
              </Button>
            </PanelSection>
          </Panel>
        </main>
        <SiteFooter />
      </PageFrame>
    </>
  );
}
