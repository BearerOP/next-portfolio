import { pageImageSize, renderPageImage, squareImageSize } from "./page-image";
import { getQuote, quotes } from "./quotes";

/** Link previews (X, LinkedIn) and a square for Instagram. */
export const quoteImageSizes = { wide: pageImageSize, square: squareImageSize } as const;

const pad = (value: number) => String(value).padStart(3, "0");

/**
 * The picture of one quote, in the design every page's link preview has (`page-image.tsx`): the quote
 * where a title would be and who said it beneath. Returns nothing for an unknown number.
 */
export async function renderQuoteImage(id: string, shape: keyof typeof quoteImageSizes) {
  const quote = getQuote(id);
  if (!quote) return undefined;

  return renderPageImage({
    kind: "quote",
    shape,
    label: `Quote ${pad(quote.number)} of ${pad(quotes.length)}`,
    title: quote.text,
    description: quote.by,
  });
}
