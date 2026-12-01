import { getQuote } from "@/lib/quotes";
import { quoteImageSizes, renderQuoteImage } from "@/lib/quote-image";

export const runtime = "edge";
export const size = quoteImageSizes.wide;
export const contentType = "image/png";
export const alt = "A quote from Ankit Yadav's portfolio";

/** The link preview X and LinkedIn show when a quote is shared. */
export default async function Image({ params }: { params: { id: string } }) {
  return (await renderQuoteImage(getQuote(params.id) ? params.id : "1", "wide"))!;
}
