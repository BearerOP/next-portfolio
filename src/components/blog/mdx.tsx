import { isValidElement, type ComponentPropsWithoutRef, type ReactNode } from "react";
import { CodeBlock, TextLink } from "@/components/ds";
import { Clip } from "./clip";
import { ExitTimingDemo } from "./exit-timing-demo";
import { MenuBlinkDemo } from "./menu-blink-demo";
import { PanelWidthDemo } from "./panel-width-demo";

/** The text inside a fenced code block: MDX hands it over as <pre><code>…</code></pre>. */
function codeOf(children: ReactNode): string {
  if (typeof children === "string") return children;
  if (isValidElement<{ children?: ReactNode }>(children)) return codeOf(children.props.children);
  if (Array.isArray(children)) return children.map(codeOf).join("");
  return "";
}

/**
 * How Markdown in a post maps onto the design system. Posts are written in
 * plain Markdown; nothing in them carries its own styling.
 */
export const mdxComponents = {
  h2: (props: ComponentPropsWithoutRef<"h2">) => (
    <h2 className="mt-4 font-sans text-xl font-semibold tracking-tight" {...props} />
  ),
  h3: (props: ComponentPropsWithoutRef<"h3">) => (
    <h3 className="mt-2 font-sans text-base font-semibold tracking-tight" {...props} />
  ),
  p: (props: ComponentPropsWithoutRef<"p">) => <p className="text-sm leading-relaxed" {...props} />,
  a: ({ href = "#", children }: ComponentPropsWithoutRef<"a">) => <TextLink href={href}>{children}</TextLink>,
  ul: (props: ComponentPropsWithoutRef<"ul">) => (
    <ul className="flex list-disc flex-col gap-2 pl-5 text-sm leading-relaxed marker:text-muted-foreground" {...props} />
  ),
  ol: (props: ComponentPropsWithoutRef<"ol">) => (
    <ol className="flex list-decimal flex-col gap-2 pl-5 text-sm leading-relaxed marker:text-muted-foreground" {...props} />
  ),
  blockquote: (props: ComponentPropsWithoutRef<"blockquote">) => (
    <blockquote className="border-l border-line-strong pl-4 text-muted-foreground" {...props} />
  ),
  hr: () => <hr className="border-line" />,
  pre: ({ children }: ComponentPropsWithoutRef<"pre">) => <CodeBlock code={codeOf(children).replace(/\n$/, "")} />,
  code: (props: ComponentPropsWithoutRef<"code">) => (
    <code className="break-words border border-line bg-fill px-1 text-xs" {...props} />
  ),
  img: ({ src, alt = "" }: ComponentPropsWithoutRef<"img">) => (
    // Posts reference images by plain path, with no dimensions for next/image to use
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} loading="lazy" className="media-mono w-full border border-line" />
  ),
  // Interactive figures a post can place by name, e.g. <MenuBlinkDemo />
  MenuBlinkDemo,
  ExitTimingDemo,
  PanelWidthDemo,
  Clip,
};
