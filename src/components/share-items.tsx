import { Link2, MoreHorizontal } from "lucide-react";
import { toast } from "sonner";
import { LinkedinIcon, XIcon } from "@/components/brand-icons";
import type { MenuItem } from "@/components/ds";

interface Shared {
  /** Absolute address of the thing being shared. */
  url: string;
  /** Its name, for the system share sheet. */
  title: string;
  /** The words that go in a post, without the link. */
  text: string;
}

/**
 * The share targets every shareable thing offers: copy the link, X, LinkedIn,
 * and (where the browser has one) the system share sheet. Call it while
 * rendering a client component; add your own items before or after.
 */
export function shareItems({ url, title, text }: Shared): MenuItem[] {
  const items: MenuItem[] = [
    {
      label: "Copy link",
      icon: <Link2 className="size-4" />,
      onSelect: () => {
        navigator.clipboard.writeText(url).then(
          () => toast("Link copied"),
          () => toast("Could not copy the link")
        );
      },
    },
    {
      label: "Share on X",
      icon: <XIcon className="size-4" />,
      href: `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`,
    },
    {
      label: "Share on LinkedIn",
      icon: <LinkedinIcon className="size-4" />,
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
    },
  ];

  // The system sheet (AirDrop, Messages, Mail and so on). Not every browser has one.
  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    items.push({
      label: "Other app",
      icon: <MoreHorizontal className="size-4" />,
      onSelect: () => {
        // Closing the sheet rejects; that is not a failure
        navigator.share({ title, text, url }).catch(() => {});
      },
    });
  }

  return items;
}
