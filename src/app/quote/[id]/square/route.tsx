import { renderQuoteImage } from "@/lib/quote-image";
import { quotes } from "@/lib/quotes";

// Drawn once, at build time
export const dynamic = "force-static";

export function generateStaticParams() {
  return quotes.map((_, index) => ({ id: String(index + 1) }));
}

/** The square picture of a quote, for Instagram: /quote/67/square. */
export async function GET(_request: Request, { params }: { params: { id: string } }) {
  return (await renderQuoteImage(params.id, "square")) ?? new Response("No such quote", { status: 404 });
}
