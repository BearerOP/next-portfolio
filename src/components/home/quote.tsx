"use client";

import { Instagram, Linkedin, Shuffle, Twitter } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { DiaText } from "@/components/craft/dia-text";
import { Button, Label, Panel, PanelSection, Tooltip } from "@/components/ds";
import useSound from "@/hooks/use-sound";
import { QUOTE_MARK, quotes } from "@/lib/quotes";
import { siteUrl } from "@/lib/site";
import { cn } from "@/lib/utils";

/** How long the colour band takes to cross a quote. */
const SWEEP_MS = 1200;

const pad = (value: number) => String(value).padStart(3, "0");

/** The closing panel: one line worth carrying, a different one each visit. */
export function Quote() {
  // Chosen after mount: a random pick during render would differ between
  // the server's HTML and the browser's.
  const [index, setIndex] = useState<number | null>(null);

  useEffect(() => setIndex(Math.floor(Math.random() * quotes.length)), []);

  // The same chime as the "hire me" note
  const chime = useSound("/audio/switch.wav");

  const another = () => {
    chime();
    setIndex((current) => {
      if (quotes.length < 2) return current;
      let next = current;
      while (next === current) next = Math.floor(Math.random() * quotes.length);
      return next;
    });
  };

  const quote = index === null ? null : quotes[index];

  // Each quote has a page of its own (/quote/67) whose link preview is a picture of the quote,
  // which is how the picture gets into a post: X and LinkedIn take a link, not an image.
  const number = index === null ? null : index + 1;
  const link = `${siteUrl}/quote/${number}`;
  const words = quote ? `\u201c${quote.text}\u201d \u2014 ${quote.by}` : "";

  // Instagram has no "post this" link. On a phone, hand the picture to the share sheet
  // (Instagram is in it); anywhere else save it, to be posted by hand.
  const toInstagram = async () => {
    if (number === null) return;
    try {
      const response = await fetch(`/quote/${number}/square`);
      if (!response.ok) throw new Error(`Picture request failed: ${response.status}`);
      const file = new File([await response.blob()], `quote-${number}.png`, { type: "image/png" });
      // Only on touch devices: a desktop share sheet has no Instagram in it
      const touch = window.matchMedia("(pointer: coarse)").matches;
      if (touch && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text: words });
        return;
      }
      const url = URL.createObjectURL(file);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = file.name;
      anchor.click();
      URL.revokeObjectURL(url);
      toast("Picture saved. Post it from Instagram.");
    } catch (error) {
      // Closing the share sheet is not a failure
      if (error instanceof DOMException && error.name === "AbortError") return;
      toast("Could not make the picture. Try again.");
    }
  };

  return (
    <Panel
      id="quote"
      label="Note // Quote"
      meta={index === null ? `Total: ${quotes.length}` : `${pad(index + 1)} of ${pad(quotes.length)}`}
      footer={
        <>
          <Label>Sheet 09</Label>
          <div className="flex items-center gap-1">
            {quote && (
              <>
                <Label className="mr-1 hidden sm:inline">Share</Label>
                <Tooltip content="Post on X">
                  <Button
                    size="sm"
                    variant="ghost"
                    href={`https://x.com/intent/post?text=${encodeURIComponent(words)}&url=${encodeURIComponent(link)}`}
                    aria-label="Share this quote on X"
                    icon={<Twitter className="size-4" />}
                  />
                </Tooltip>
                <Tooltip content="Post on LinkedIn">
                  <Button
                    size="sm"
                    variant="ghost"
                    href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(link)}`}
                    aria-label="Share this quote on LinkedIn"
                    icon={<Linkedin className="size-4" />}
                  />
                </Tooltip>
                <Tooltip content="Picture for Instagram">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={toInstagram}
                    aria-label="Get this quote as a picture for Instagram"
                    icon={<Instagram className="size-4" />}
                  />
                </Tooltip>
              </>
            )}
            <Button size="sm" variant="ghost" onClick={another} icon={<Shuffle className="size-4" />}>
              Another
            </Button>
          </div>
        </>
      }
    >
      <PanelSection className="relative">
        {/* An oversized opening quote mark, drawn behind the text in the tint of a rule */}
        <svg aria-hidden="true" width={105} height={78} className="pointer-events-none absolute left-10 top-3 fill-line">
          <path d={QUOTE_MARK} />
        </svg>
        {/* Tall enough for the longest quote, so shuffling never moves the page */}
        <figure
          aria-live="polite"
          className={cn(
            "relative flex min-h-48 flex-col items-center justify-center gap-4 px-4 text-center transition-opacity duration-ui ease-out",
            quote ? "opacity-100" : "opacity-0"
          )}
        >
          {quote && (
            <>
              <blockquote className="max-w-xl text-balance font-instrument text-2xl italic leading-snug md:text-3xl">
                {/* A band of colour writes each quote in, on arrival and on every shuffle */}
                <DiaText text={`\u201c${quote.text}\u201d`} duration={SWEEP_MS} />
              </blockquote>
              {/* Keyed so the attribution fades in with its quote, timed to land as the sweep ends */}
              <figcaption
                key={index}
                className="font-hand text-xl text-muted-foreground animate-in fade-in fill-mode-both delay-700 duration-panel"
              >
                &mdash; {quote.by}
              </figcaption>
            </>
          )}
        </figure>
      </PanelSection>
    </Panel>
  );
}
