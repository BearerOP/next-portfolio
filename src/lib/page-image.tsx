import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { XIcon } from "@/components/brand-icons";
import { pageCard } from "@/components/ds/tokens";
import { sansFont } from "./og-font";
import { siteUrl } from "./site";

/** The size link previews are drawn at. */
export const pageImageSize = { width: 1200, height: 630 } as const;

/** The square a quote is saved as, for Instagram. */
export const squareImageSize = { width: 1080, height: 1080 } as const;

export interface PageCard {
  /** Small line in the top right corner, e.g. "Craft // Text". */
  label: string;
  title: string;
  description?: string;
  /**
   * `quote` draws a quotation: `title` is its words and `description` who said them. It is set in
   * quotation marks, runs to more lines than a title may, and is signed with the address alone,
   * since a second name under the speaker's would read as a second speaker.
   */
  kind?: "page" | "quote";
  /** `square` is for a picture that is saved and posted, not for a link preview. */
  shape?: keyof typeof SHAPES;
}

const OWNER = "Ankit Yadav";
const ADDRESS = new URL(siteUrl).host.replace(/^www\./, "");
/** Painted into the wide ground, so it is only drawn on the square. Keep the two the same. */
const X_HANDLE = "@ankit_twt";

// The grounds are the home page's picture (public/images/ankit-lotus-sage-green.png) with its text
// painted out; redo them if that picture changes. Wide keeps the two flowers and the X handle where they
// are, pixel for pixel. Square is the same two flowers, uncropped and at the same size, in the same two
// corners of a white square. Each path is written out in full so the build ships the file with the route.
const asDataUrl = (file: Buffer) => `data:image/png;base64,${file.toString("base64")}`;
let wideGround: Promise<string> | undefined;
let squareGround: Promise<string> | undefined;
const loadWideGround = () =>
  (wideGround ??= readFile(path.join(process.cwd(), "src/assets/og/lotus-ground.png")).then(asDataUrl));
const loadSquareGround = () =>
  (squareGround ??= readFile(path.join(process.cwd(), "src/assets/og/lotus-ground-square.png")).then(asDataUrl));

/**
 * Where the text goes on each ground, so that it cannot touch a flower.
 *
 * Wide: the lotus in the top left corner reaches x 287 and the one in the bottom right starts at x 912.
 * The column sits between them, so text is clear of both however many lines it runs to.
 *
 * Square: there is no such gap side to side, but the flowers end at y 283 and start again at y 795. The
 * words get `room` of that height (the rest is the two lines beneath and some air) and are cut to the
 * lines that fit in it, so the text may use the width. Everything is drawn half as large again, since a
 * square is looked at on a phone.
 */
const SHAPES = {
  wide: { size: pageImageSize, ground: loadWideGround, column: { left: 300, width: 600 }, drop: 23, scale: 1, handle: false, room: undefined },
  square: { size: squareImageSize, ground: loadSquareGround, column: { left: 110, width: 860 }, drop: 0, scale: 1.5, handle: true, room: 333 },
} as const;

/** Lines of Poppins sit this far apart, as a share of the type size, at the line height the heading uses. */
const HEADING_PITCH = 1.28;

/** The home picture sets the name at 49px. Longer titles step down so they stay within three lines. */
function titleSize(length: number) {
  if (length <= 20) return 49;
  if (length <= 50) return 40;
  return 34;
}

/** A quotation is longer than a title: it steps down further and may run to six lines. */
function quoteSize(length: number) {
  if (length <= 40) return 46;
  if (length <= 70) return 40;
  if (length <= 105) return 34;
  if (length <= 150) return 30;
  return 26;
}

const clip = (text: string, max: number) => {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), max - 20)).replace(/[\s,;:.]+$/, "")}…`;
};

/**
 * Even line lengths for text that runs past one line. Never for a single line: the renderer sets a
 * lone word off centre when asked to balance it.
 */
const balanced = (text: string, oneLine: number) => (text.length > oneLine && /\s/.test(text) ? "balance" : "wrap");

/** One line about the page: its first sentence when that is short enough, otherwise its opening words. */
function summary(text: string, max: number) {
  const sentence = text.match(/^.+?[.!?](?=\s|$)/)?.[0] ?? text;
  return sentence.length <= max ? sentence : clip(text, max);
}

/**
 * The link preview of a page, in the design of the home page's picture: the white sheet, a lotus in two
 * corners, Poppins. The page's title stands where the name does and one line about it where the role does,
 * with whose site it is beneath. Each route has an `opengraph-image.tsx` that calls this with its own words.
 * A quote is drawn by the same hand (`kind`), wide for its link preview and square to be saved.
 */
export async function renderPageImage({ label, title, description, kind = "page", shape = "wide" }: PageCard) {
  const { size, ground, column, drop, scale, handle, room } = SHAPES[shape];
  const px = (value: number) => Math.round(value * scale);
  const quote = kind === "quote";

  const heading = quote ? `“${clip(title, 200)}”` : clip(title, 80);
  const line = description && (quote ? `— ${description}` : summary(description, 96));
  // A line as short as the home picture's role is set at its size; a sentence is set smaller
  const brief = !quote && !!line && line.length <= 30;
  const headingSize = px(quote ? quoteSize(heading.length) : titleSize(heading.length));
  // Where the height is what keeps text off the flowers, hold it to that height whatever the words are
  const bounded = (lines: number) => (room ? ({ display: "block", lineClamp: lines } as const) : {});

  return new ImageResponse(
    (
      <div
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          display: "flex",
          backgroundColor: pageCard.background,
          backgroundImage: `url(${await ground()})`,
          backgroundSize: `${size.width}px ${size.height}px`,
          fontFamily: "Poppins",
        }}
      >
        {/* Mirrors the X handle in the opposite corner: same size, same distance from the edges */}
        <div style={{ position: "absolute", top: px(32), right: px(49), fontSize: px(16), color: pageCard.corner }}>
          {label}
        </div>

        {handle && (
          <div
            style={{
              position: "absolute",
              left: px(49),
              // As far from the bottom edge as the label is from the top one
              bottom: px(29),
              display: "flex",
              alignItems: "center",
              fontSize: px(16),
              color: pageCard.corner,
            }}
          >
            <XIcon width={px(20)} height={px(20)} fill={pageCard.corner} />
            <div style={{ marginLeft: px(5) }}>{X_HANDLE}</div>
          </div>
        )}

        <div
          style={{
            position: "absolute",
            top: 0,
            left: column.left,
            width: column.width,
            height: "100%",
            // The home picture's text sits a little below the middle
            paddingTop: drop,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
          }}
        >
          <div
            style={{
              fontSize: headingSize,
              lineHeight: 1.1,
              color: pageCard.title,
              textWrap: balanced(heading, 20),
              // A word too wide for the column breaks instead of running into a flower
              wordBreak: "break-word",
              ...bounded(Math.floor((room ?? 0) / (headingSize * HEADING_PITCH))),
            }}
          >
            {heading}
          </div>
          {line && (
            <div
              style={{
                marginTop: px(quote ? 10 : brief ? -6 : 8),
                fontSize: px(quote ? 24 : brief ? 35 : 28),
                lineHeight: 1.3,
                color: pageCard.description,
                // Held to one line where height is short; balancing a line that is then cut would cut it early
                textWrap: room ? "wrap" : balanced(line, 30),
                wordBreak: "break-word",
                ...bounded(1),
              }}
            >
              {line}
            </div>
          )}
          <div
            style={{
              marginTop: px(line ? (brief ? 6 : 14) : 2),
              fontSize: px(22),
              lineHeight: 1.2,
              color: pageCard.credit,
            }}
          >
            {quote || heading === OWNER ? ADDRESS : `${OWNER} • ${ADDRESS}`}
          </div>
        </div>
      </div>
    ),
    { ...size, fonts: await sansFont() }
  );
}
