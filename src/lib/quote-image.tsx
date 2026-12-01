import { ImageResponse } from "next/og";
import { quoteCard } from "@/components/ds/tokens";
import { getQuote, QUOTE_MARK, quotes } from "./quotes";

/** Link previews (X, LinkedIn) and a square for Instagram. */
export const quoteImageSizes = {
  wide: { width: 1200, height: 630 },
  square: { width: 1080, height: 1080 },
} as const;

// Instrument Serif Italic, the face the quote is set in on the page (SIL OFL, see src/assets/fonts).
// Loaded on first use, not on import: Next also imports the picture routes on the server just to
// read their `size` and `alt`, where this relative URL cannot be fetched.
let serif: Promise<ArrayBuffer> | undefined;
const loadSerif = () =>
  (serif ??= fetch(new URL("../assets/fonts/InstrumentSerif-Italic.ttf", import.meta.url)).then((response) =>
    response.arrayBuffer()
  ));

const pad = (value: number) => String(value).padStart(3, "0");

/** Long quotes are set smaller so every one fits the frame. */
function quoteSize(length: number) {
  if (length < 50) return 92;
  if (length < 90) return 76;
  if (length < 140) return 62;
  if (length < 200) return 52;
  return 44;
}

/**
 * The picture of one quote: the dark sheet, a ruled frame, the quote in
 * Instrument Serif and its attribution. Returns nothing for an unknown number.
 */
export async function renderQuoteImage(id: string, shape: keyof typeof quoteImageSizes) {
  const quote = getQuote(id);
  if (!quote) return undefined;

  const { width, height } = quoteImageSizes[shape];
  const scale = shape === "square" ? 1.15 : 1;
  const inset = 40;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          padding: inset,
          background: quoteCard.background,
          color: quoteCard.foreground,
          fontFamily: "Instrument Serif",
          fontStyle: "italic",
        }}
      >
        <div
          style={{
            position: "relative",
            flex: 1,
            display: "flex",
            flexDirection: "column",
            border: `1px solid ${quoteCard.line}`,
          }}
        >
          <svg
            width={210 * scale}
            height={156 * scale}
            viewBox="0 0 105 78"
            style={{ position: "absolute", left: 48, top: 40 }}
          >
            <path d={QUOTE_MARK} fill={quoteCard.mark} />
          </svg>

          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              padding: "0 88px",
              textAlign: "center",
            }}
          >
            <div style={{ fontSize: quoteSize(quote.text.length) * scale, lineHeight: 1.18, letterSpacing: "-0.01em" }}>
              {`“${quote.text}”`}
            </div>
            <div style={{ marginTop: 36 * scale, fontSize: 34 * scale, color: quoteCard.muted }}>
              {`— ${quote.by}`}
            </div>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              padding: "18px 28px",
              borderTop: `1px solid ${quoteCard.line}`,
              fontSize: 24 * scale,
              color: quoteCard.muted,
            }}
          >
            <div>{`Quote ${pad(quote.number)} of ${pad(quotes.length)}`}</div>
            <div>bearerop.in</div>
          </div>
        </div>
      </div>
    ),
    {
      width,
      height,
      fonts: [{ name: "Instrument Serif", data: await loadSerif(), style: "italic", weight: 400 }],
    }
  );
}
