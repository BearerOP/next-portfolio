import { ImageResponse } from "next/og";
import { quoteCard } from "@/components/ds/tokens";
import { serifFont } from "./og-font";

/** The size link previews are drawn at. */
export const pageImageSize = { width: 1200, height: 630 } as const;

export interface PageCard {
  /** Small line above the title, e.g. "Craft // Text". */
  label: string;
  title: string;
  description?: string;
}

/** Long titles are set smaller so every one fits the frame. */
function titleSize(length: number) {
  if (length < 16) return 132;
  if (length < 28) return 108;
  if (length < 48) return 84;
  return 66;
}

const clip = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text);

/**
 * The link preview of a page: the dark sheet and ruled frame of the quote
 * pictures, with the page's label, title and one line about it. Each route
 * has an `opengraph-image.tsx` that calls this with its own words.
 */
export async function renderPageImage({ label, title, description }: PageCard) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          padding: 40,
          background: quoteCard.background,
          color: quoteCard.foreground,
          fontFamily: "Instrument Serif",
          fontStyle: "italic",
        }}
      >
        <div style={{ flex: 1, display: "flex", flexDirection: "column", border: `1px solid ${quoteCard.line}` }}>
          <div
            style={{
              display: "flex",
              padding: "18px 28px",
              borderBottom: `1px solid ${quoteCard.line}`,
              fontSize: 26,
              color: quoteCard.muted,
            }}
          >
            {label}
          </div>

          <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 56px" }}>
            <div style={{ fontSize: titleSize(title.length), lineHeight: 1.05, letterSpacing: "-0.02em" }}>
              {clip(title, 80)}
            </div>
            {description && (
              <div style={{ marginTop: 28, fontSize: 34, lineHeight: 1.3, color: quoteCard.muted }}>
                {clip(description, 130)}
              </div>
            )}
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              padding: "18px 28px",
              borderTop: `1px solid ${quoteCard.line}`,
              fontSize: 24,
              color: quoteCard.muted,
            }}
          >
            <div>Ankit Yadav</div>
            <div>bearerop.in</div>
          </div>
        </div>
      </div>
    ),
    { ...pageImageSize, fonts: await serifFont() }
  );
}
