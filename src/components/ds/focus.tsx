import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface FocusProps {
  /** The term to frame: a name, a handle, a company. A few words at most. */
  children: ReactNode;
  /** Makes the term a link. External URLs open in a new tab. */
  href?: string;
  /** Keeps the frame drawn at rest, with a hairline joining the corners, like a selected layer. One per panel. */
  pinned?: boolean;
}

const cornerBase =
  "pointer-events-none absolute size-2 border-foreground opacity-0 transition-[opacity,transform] duration-ui ease-out group-hover/focus:translate-x-0 group-hover/focus:translate-y-0 group-hover/focus:opacity-100 group-focus-visible/focus:translate-x-0 group-focus-visible/focus:translate-y-0 group-focus-visible/focus:opacity-100 motion-reduce:transform-none";

/**
 * Frames a key term with four corner brackets that close in on hover or
 * keyboard focus, like a viewfinder locking on. Use it for the handful of
 * proper nouns in the profile (name, handle, employer), never for whole
 * sentences and never more than a few per panel. The type comes from the
 * surrounding text.
 */
export function Focus({ children, href, pinned = false }: FocusProps) {
  const corner = cn(cornerBase, pinned && "translate-x-0 translate-y-0 opacity-100");
  const className = cn(
    "group/focus relative inline-block px-2",
    pinned && "border border-line",
    href &&
      "transition-colors duration-ui ease-out hover:text-foreground focus-visible:outline-none"
  );
  const content = (
    <>
      {children}
      <span aria-hidden="true" className={cn(corner, "left-0 top-0 -translate-x-1 -translate-y-1 border-l border-t")} />
      <span aria-hidden="true" className={cn(corner, "right-0 top-0 -translate-y-1 translate-x-1 border-r border-t")} />
      <span aria-hidden="true" className={cn(corner, "bottom-0 left-0 -translate-x-1 translate-y-1 border-b border-l")} />
      <span aria-hidden="true" className={cn(corner, "bottom-0 right-0 translate-x-1 translate-y-1 border-b border-r")} />
    </>
  );

  if (href) {
    return (
      // ds-lint-disable-next-line raw-html -- Focus draws its own frame; TextLink would add an underline inside it
      <a href={href} target="_blank" rel="noopener noreferrer" className={className} data-hover-sound="">
        {content}
      </a>
    );
  }
  return <span className={className}>{content}</span>;
}
