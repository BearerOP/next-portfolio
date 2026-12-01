"use client";

import { Shuffle } from "lucide-react";
import { useEffect, useState } from "react";
import { DiaText } from "@/components/craft/dia-text";
import { Button, Label, Panel, PanelSection } from "@/components/ds";
import useSound from "@/hooks/use-sound";
import { quotes } from "@/lib/quotes";
import { cn } from "@/lib/utils";

const QUOTE_MARK =
  "M25.086 77.292c-4.821 0-9.115-1.205-12.882-3.616-3.767-2.561-6.78-6.102-9.04-10.622C1.054 58.534 0 53.411 0 47.686c0-5.273.904-10.396 2.712-15.368 1.959-4.972 4.746-9.567 8.362-13.786a59.042 59.042 0 0 1 12.43-11.3C28.325 3.917 33.599 1.507 39.324 0l11.074 13.786c-6.479 2.561-11.677 5.951-15.594 10.17-3.767 4.219-5.65 7.835-5.65 10.848 0 1.356.377 2.863 1.13 4.52.904 1.507 2.637 3.089 5.198 4.746 3.767 2.41 6.328 4.972 7.684 7.684 1.507 2.561 2.26 5.5 2.26 8.814 0 5.123-1.959 9.19-5.876 12.204-3.767 3.013-8.588 4.52-14.464 4.52Zm54.24 0c-4.821 0-9.115-1.205-12.882-3.616-3.767-2.561-6.78-6.102-9.04-10.622-2.11-4.52-3.164-9.643-3.164-15.368 0-5.273.904-10.396 2.712-15.368 1.959-4.972 4.746-9.567 8.362-13.786a59.042 59.042 0 0 1 12.43-11.3C82.565 3.917 87.839 1.507 93.564 0l11.074 13.786c-6.479 2.561-11.677 5.951-15.594 10.17-3.767 4.219-5.65 7.835-5.65 10.848 0 1.356.377 2.863 1.13 4.52.904 1.507 2.637 3.089 5.198 4.746 3.767 2.41 6.328 4.972 7.684 7.684 1.507 2.561 2.26 5.5 2.26 8.814 0 5.123-1.959 9.19-5.876 12.204-3.767 3.013-8.588 4.52-14.464 4.52Z";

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

  return (
    <Panel
      id="quote"
      label="Note // Quote"
      meta={index === null ? `Total: ${quotes.length}` : `${pad(index + 1)} of ${pad(quotes.length)}`}
      footer={
        <>
          <Label>Sheet 09</Label>
          <Button size="sm" variant="ghost" onClick={another} icon={<Shuffle className="size-4" />}>
            Another
          </Button>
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
