import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Button, Label, PageFrame, Panel, PanelSection } from "@/components/ds";
import { SiteFooter } from "@/components/home/site-footer";
import { Navbar } from "@/components/navbar";
import { getQuote, quotes } from "@/lib/quotes";

const pad = (value: number) => String(value).padStart(3, "0");

interface Props {
  params: { id: string };
}

export function generateStaticParams() {
  return quotes.map((_, index) => ({ id: String(index + 1) }));
}

export function generateMetadata({ params }: Props): Metadata {
  const quote = getQuote(params.id);
  if (!quote) return {};
  const title = `“${quote.text}” — ${quote.by}`;
  return {
    title,
    description: `Quote ${pad(quote.number)} of ${pad(quotes.length)} from the foot of Ankit Yadav's portfolio.`,
    alternates: { canonical: `/quote/${quote.number}` },
    // A page for sharing, not for search: the home page already carries the quotes
    robots: { index: false, follow: true },
    openGraph: { title, type: "article", url: `/quote/${quote.number}` },
    twitter: { card: "summary_large_image", title },
  };
}

/** Where a shared quote lands: the one quote, on the sheet. Its picture is the link preview. */
export default function QuotePage({ params }: Props) {
  const quote = getQuote(params.id);
  if (!quote) notFound();

  return (
    <>
      <Navbar />
      <PageFrame petals="few">
        <main className="flex flex-col gap-6">
          <Panel
            label="Note // Quote"
            meta={`${pad(quote.number)} of ${pad(quotes.length)}`}
            footer={
              <>
                <Button href="/" size="sm" variant="ghost" icon={<ArrowLeft className="size-4" />}>
                  Home
                </Button>
                <Button href="/#quote" size="sm" variant="ghost">
                  More quotes
                </Button>
              </>
            }
          >
            <PanelSection>
              <figure className="flex min-h-64 flex-col items-center justify-center gap-4 px-4 text-center">
                <blockquote className="max-w-xl text-balance font-instrument text-3xl italic leading-snug md:text-4xl">
                  &ldquo;{quote.text}&rdquo;
                </blockquote>
                <figcaption className="font-hand text-xl text-muted-foreground">&mdash; {quote.by}</figcaption>
              </figure>
            </PanelSection>
          </Panel>
          <Label className="text-center">Shared from bearerop.in</Label>
        </main>
        <SiteFooter />
      </PageFrame>
    </>
  );
}
