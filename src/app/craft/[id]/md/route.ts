import { catalog } from "@/components/craft-page/catalog";
import { craftMarkdown } from "@/components/craft-page/markdown";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-static";

export function generateStaticParams() {
  return catalog.map((entry) => ({ id: entry.id }));
}

/** A craft as plain Markdown, for reading, copying, or handing to an assistant: /craft/dia-text/md. */
export function GET(_request: Request, { params }: { params: { id: string } }) {
  const entry = catalog.find((candidate) => candidate.id === params.id);
  if (!entry) return new Response("No such craft", { status: 404 });
  return new Response(craftMarkdown(entry, `${siteUrl}/craft/${entry.id}`), {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
}
