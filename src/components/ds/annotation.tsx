import { cn } from "@/lib/utils";

export interface AnnotationProps {
  /** Two or three words, lowercase, like a note pencilled beside the drawing. */
  children: string;
  /** Which gutter the note sits in. Its arrow points inward, at the content. */
  side: "left" | "right";
  /** Where along the target's height the note sits. */
  align?: "top" | "bottom";
  /**
   * Makes the note a button. Only for a shortcut to something the page also
   * offers inside the frame, because the note is hidden below `lg`.
   */
  onClick?: () => void;
  /** Required with `onClick`: says what the note does, e.g. "Email me". */
  "aria-label"?: string;
  /** Shakes the words once. Set it on click and clear it in `onWiggleEnd`. A clickable note also shakes on hover. */
  wiggling?: boolean;
  onWiggleEnd?: () => void;
}

const alignment = {
  top: "top-6",
  bottom: "bottom-6",
} as const;

/**
 * A handwritten margin note with an arrow. It sits OUTSIDE the content
 * column, in the gutter, pointing in at the thing worth noticing.
 *
 * The nearest positioned ancestor is the target: `Panel` is already
 * positioned (pass it via the `annotation` prop); elsewhere add `relative`.
 * Decorative unless given `onClick`: hidden from assistive tech, and hidden
 * below `lg` where there is no gutter, so never use it for information the
 * reader needs.
 */
export function Annotation({
  children,
  side,
  align = "top",
  onClick,
  wiggling = false,
  onWiggleEnd,
  ...rest
}: AnnotationProps) {
  const className = cn(
    "absolute hidden select-none items-end gap-2 text-muted-foreground lg:flex",
    alignment[align],
    // Clear the column padding and the hatched strip before the note starts
    side === "left" ? "right-full mr-12" : "left-full ml-12 flex-row-reverse",
    onClick
      ? "group/note transition-[color,transform] duration-press ease-out hover:text-foreground active:scale-press focus-visible:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background"
      : "pointer-events-none"
  );

  const content = (
    <>
      <span className="-rotate-3 pb-3">
        <span
          onAnimationEnd={onWiggleEnd}
          className={cn(
            "block whitespace-nowrap font-hand text-xl leading-none",
            wiggling && "motion-safe:animate-wiggle",
            // A clickable note shakes once when pointed at
            onClick && "motion-safe:group-hover/note:animate-wiggle"
          )}
        >
          {children}
        </span>
      </span>
      <svg
        viewBox="0 0 40 28"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={cn("h-7 w-10 shrink-0", side === "right" && "-scale-x-100")}
      >
        <path d="M3 3c3 12 14 19 32 17" />
        <path d="M27 13l8 7-9 5" />
      </svg>
    </>
  );

  if (onClick) {
    return (
      // ds-lint-disable-next-line raw-html -- the handwritten note itself is the control; Button is a ruled rectangle
      <button
        type="button"
        onClick={onClick}
        aria-label={rest["aria-label"]}
        className={className}
        data-hover-sound=""
        // A gutter note is outside the sheet: a wireframe drawing of the sheet (`DrawIn`) leaves it out
        data-t-generate-skip=""
      >
        {content}
      </button>
    );
  }

  return (
    <span aria-hidden="true" className={className} data-t-generate-skip="">
      {content}
    </span>
  );
}
