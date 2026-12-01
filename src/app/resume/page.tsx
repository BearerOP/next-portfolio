import type { Metadata } from "next";
import { ArrowLeft, ArrowUpRight, Download } from "lucide-react";
import { Button, Label, PageFrame, Panel, PanelSection } from "@/components/ds";
import { SiteFooter } from "@/components/home/site-footer";
import { Navbar } from "@/components/navbar";
import { personalInfo, resumeDownloadUrl, resumePreviewUrl } from "@/lib/resume";

export const metadata: Metadata = {
  // Its own preview picture (opengraph-image.tsx beside this file), on X as well
  twitter: { card: "summary_large_image" },
  title: "Resume // Ankit Yadav",
  description: "The resume of Ankit Yadav, full stack developer and design engineer.",
  alternates: { canonical: "/resume" },
};

export default function Resume() {
  return (
    <>
      <Navbar />
      <PageFrame petals="few">
        <main className="flex flex-col gap-6">
          <Panel label="Document // Resume" meta="Format: PDF">
            <PanelSection>
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h1 className="font-sans text-2xl font-semibold tracking-tight">Resume</h1>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                    {personalInfo.fullName}, full stack developer and design engineer.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {resumeDownloadUrl && (
                    <Button href={resumeDownloadUrl} size="sm" icon={<Download className="size-4" />}>
                      Download
                    </Button>
                  )}
                  <Button href={personalInfo.resumeUrl} size="sm" icon={<ArrowUpRight className="size-4" />}>
                    Open original
                  </Button>
                </div>
              </div>
            </PanelSection>
          </Panel>

          <Panel
            label="Preview // Sheet"
            meta={resumePreviewUrl ? "Live from Drive" : "Status: Unavailable"}
            footer={
              <>
                <Button href="/" size="sm" variant="ghost" icon={<ArrowLeft className="size-4" />}>
                  Home
                </Button>
                <Label>Always the latest version</Label>
              </>
            }
          >
            {resumePreviewUrl ? (
              <iframe
                src={resumePreviewUrl}
                title={`${personalInfo.fullName} resume`}
                loading="lazy"
                allow="autoplay"
                className="resume-sheet block w-full bg-fill-strong"
              />
            ) : (
              <div className="flex min-h-96 items-center justify-center bg-hatch p-4">
                <div className="flex max-w-sm flex-col items-center gap-2 border border-line-strong bg-background p-6 text-center">
                  <Label>00 {"//"} No preview</Label>
                  <h2 className="font-sans text-lg font-semibold tracking-tight">Preview not set up yet</h2>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    The resume opens in a new tab with the button above.
                  </p>
                </div>
              </div>
            )}
          </Panel>
        </main>
        <SiteFooter />
      </PageFrame>
    </>
  );
}
