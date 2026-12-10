import Link from "next/link";
import { siteUrl } from "@/lib/site";

export interface Crumb {
  label: string;
  /** Internal path. Leave it out on the last crumb: that is the page being read. */
  href?: string;
}

export interface BreadcrumbsProps {
  /** From the home page down to this page, in order. */
  items: Crumb[];
}

/**
 * The path from the home page to this one: `Home / Blog / Post title`.
 * Use it at the top of a page that sits below an index (a post, a craft).
 * It also writes the same path as structured data, so search results can show it.
 * Do not use it on top-level pages; the navbar already says where they are.
 */
export function Breadcrumbs({ items }: BreadcrumbsProps) {
  const structured = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.label,
      ...(item.href ? { item: `${siteUrl}${item.href === "/" ? "" : item.href}` } : {}),
    })),
  };

  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex min-w-0 items-center gap-2 font-mono text-label uppercase text-muted-foreground">
        {items.map((item, index) => {
          const last = index === items.length - 1;
          return (
            <li key={item.label} className={last ? "flex min-w-0 items-center gap-2" : "flex shrink-0 items-center gap-2"}>
              {item.href && !last ? (
                <Link
                  href={item.href}
                  data-hover-sound=""
                  className="relative transition-colors duration-ui ease-out after:absolute after:-inset-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                >
                  {item.label}
                </Link>
              ) : (
                <span aria-current={last ? "page" : undefined} className="truncate text-foreground">
                  {item.label}
                </span>
              )}
              {!last && <span aria-hidden="true">/</span>}
            </li>
          );
        })}
      </ol>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structured) }} />
    </nav>
  );
}
