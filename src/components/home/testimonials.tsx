import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { Label, Panel } from "@/components/ds";
import { getTestimonials } from "@/lib/testimonials";
import { cn } from "@/lib/utils";

const pad = (value: number) => String(value).padStart(2, "0");

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });

/** Seconds each card takes to cross its own width: slow enough to read in passing. */
const SECONDS_PER_CARD = 9;

/**
 * What other people have said about the work, in their own posts on X, as a
 * marquee: the cards pass from right to left and stop under the pointer. Each
 * card is one link to the post. The list lives in `src/lib/testimonials.ts`.
 */
export async function Testimonials() {
  const testimonials = await getTestimonials();
  const duration = { "--marquee-duration": `${testimonials.length * SECONDS_PER_CARD}s` } as CSSProperties;

  return (
    <Panel
      id="testimonials"
      label="Testimonials"
      meta={`Total: ${pad(testimonials.length)}`}
      footer={<Label>From posts on X</Label>}
    >
      <div className="marquee">
        <ul className="marquee-track" style={duration}>
          {/* The cards twice, so the loop has no seam; the copy is for the eye only */}
          {[false, true].map((copy) =>
            testimonials.map(({ id, handle, href, post }) => (
              <li
                key={`${id}-${copy}`}
                aria-hidden={copy || undefined}
                className={cn("w-72 shrink-0 border-r border-line sm:w-80", copy && "marquee-copy")}
              >
                <Link
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  tabIndex={copy ? -1 : undefined}
                  data-hover-sound=""
                  aria-label={post ? `${post.name} on X: ${post.text}` : `Post by @${handle} on X`}
                  className="media-mono-group flex h-full flex-col gap-4 p-4 transition-colors duration-ui ease-out hover:bg-fill focus-visible:bg-fill focus-visible:outline-none"
                >
                  {post ? (
                    <>
                      <p className="whitespace-pre-line break-words text-sm leading-relaxed">{post.text}</p>
                      <span className="mt-auto flex items-center gap-3">
                        <Image
                          src={post.avatar}
                          alt=""
                          width={32}
                          height={32}
                          className="media-mono size-8 shrink-0 rounded-full bg-fill-strong object-cover"
                        />
                        <span className="flex min-w-0 flex-col">
                          <span className="truncate font-sans text-sm font-semibold tracking-tight">{post.name}</span>
                          <Label className="truncate">
                            @{handle} {"//"} {formatDate(post.date)}
                          </Label>
                        </span>
                      </span>
                    </>
                  ) : (
                    <>
                      <p className="text-sm leading-relaxed text-muted-foreground">Read the post on X.</p>
                      <Label className="mt-auto">@{handle}</Label>
                    </>
                  )}
                </Link>
              </li>
            )),
          )}
        </ul>
      </div>
    </Panel>
  );
}
