import { renderQuoteImage } from "@/lib/quote-image";

export const runtime = "edge";

/** The square picture of a quote, for Instagram: /quote/67/square. */
export async function GET(_request: Request, { params }: { params: { id: string } }) {
  return (await renderQuoteImage(params.id, "square")) ?? new Response("No such quote", { status: 404 });
}
