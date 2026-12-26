import path from "node:path";
import { isValidElement, type ComponentPropsWithoutRef, type ReactNode } from "react";
import sharp from "sharp";
import { CodeBlock, TextLink } from "@/components/ds";
import { Clip } from "./clip";
import { ExitTimingDemo } from "./exit-timing-demo";
import { MenuBlinkDemo } from "./menu-blink-demo";
import { PanelWidthDemo } from "./panel-width-demo";
import { SeekRaceDemo } from "./seek-race-demo";
import { StoryboardDemo } from "./storyboard-demo";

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
/**
 * A picture in a post. Posts reference images by plain path, so the picture's own size is read
 * from the file (when it is one of the site's own, under `public/`) and written into the HTML:
 * the browser then keeps its place before it loads, and the text under it does not move.
 */
async function PostImage({ src, alt = "" }: ComponentPropsWithoutRef<"img">) {
  let width: number | undefined;
  let height: number | undefined;
  if (typeof src === "string" && src.startsWith("/") && !src.startsWith("//")) {
    try {
      ({ width, height } = await sharp(path.join(process.cwd(), "public", src)).metadata());
    } catch {
      // Not on disk here: the picture simply has no reserved place, as before
    }
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} width={width} height={height} loading="lazy" className="media-mono h-auto w-full border border-line" />
  );
}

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
  img: PostImage,
  // Interactive figures a post can place by name, e.g. <MenuBlinkDemo />
  MenuBlinkDemo,
  ExitTimingDemo,
  PanelWidthDemo,
  StoryboardDemo,
  SeekRaceDemo,
  Clip,
};
