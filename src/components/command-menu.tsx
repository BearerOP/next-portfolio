"use client";

import { withUtm } from "@/lib/utm";
import { playSound } from "@/components/ui/sound";

import {
  Activity,
  Briefcase,
  Camera,
  ChartLine,
  Copy,
  CornerDownLeft,
  FileText,
  FolderKanban,
  Home,
  Mail,
  Newspaper,
  PenTool,
  Scissors,
  Menu as MenuIcon,
  Search,
  Sparkles,
  SunMoon,
  type LucideIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ds";
import { contactInfo } from "@/lib/resume";
import { LinkedinIcon, XIcon } from "./brand-icons";
import { GithubMark } from "./github-mark";
import { cn } from "@/lib/utils";

interface Command {
  id: string;
  group: "Menu" | "Craft" | "Blog" | "Links" | "Actions";
  label: string;
  icon: LucideIcon | typeof GithubMark | typeof XIcon;
  /** Extra words the search matches, beyond the label. */
  keywords?: string;
  /** Second key of a "G then letter" shortcut that works anywhere on the site. */
  go?: string;
  /** What Enter does, shown in the footer. */
  verb: string;
  run: () => void;
}

export interface CommandMenuProps {
  /** Published posts, passed in by the navbar (which runs on the server). */
  posts: readonly { slug: string; title: string }[];
}

/** Names and ids mirror `src/components/craft-page/catalog.tsx`; importing it would pull every demo into every page. */
const crafts = [
  { id: "soft-reader", name: "Soft Reader" },
  { id: "line-laptop", name: "Line Laptop" },
  { id: "subscription-calendar", name: "Subscription Calendar" },
  { id: "card-spread", name: "Card Spread" },
  { id: "mailbox", name: "Mailbox" },
  { id: "seek-preview", name: "Seek Preview" },
  { id: "prize-card", name: "Prize Card" },
  { id: "empty-state", name: "Empty State" },
  { id: "graph-light", name: "Graph Light" },
  { id: "folder", name: "Folder" },
  { id: "memory-board", name: "Memory Board" },
  { id: "agent-trail", name: "Agent Trail" },
  { id: "feature-cards", name: "Feature Cards" },
  { id: "soft-icons", name: "Soft Icons" },
  { id: "blossom-footer", name: "Blossom Footer" },
  { id: "usage-meter", name: "Usage Meter" },
  { id: "peek-card", name: "Peek Card" },
  { id: "dither-footer", name: "Dither Footer" },
  { id: "app-icon-switcher", name: "App Icon Switcher" },
  { id: "tactile-button", name: "Tactile Button" },
  { id: "comet-text", name: "Comet Text" },
  { id: "dia-footer", name: "Dia Footer" },
  { id: "dia-text", name: "Dia Text" },
  { id: "package-my-work", name: "Package My Work" },
  { id: "toast-notification", name: "Toast Notification" },
  { id: "family-style-modal", name: "Family Style Modal" },
  { id: "origin-aware-cards", name: "Origin Aware Cards" },
] as const;

const pages = [
  { label: "Home", href: "/", icon: Home, go: "h" },
  { label: "Projects", href: "/#projects", icon: FolderKanban, go: "p" },
  { label: "Experience", href: "/#experience", icon: Briefcase, go: "e" },
  { label: "Craft", href: "/craft", icon: PenTool, go: "c" },
  { label: "Split", href: "/split", icon: Scissors, go: "s", keywords: "image tool cut" },
  { label: "Blog", href: "/blog", icon: Newspaper, go: "b", keywords: "posts writing" },
  { label: "Resume", href: "/resume", icon: FileText, go: "r", keywords: "cv" },
  { label: "Photography", href: "/photography", icon: Camera, go: "f", keywords: "photos pictures gallery frames" },
  { label: "Status", href: "/status", icon: Activity, go: "u", keywords: "uptime monitor avadhi down" },
  { label: "Insights", href: "/#insights", icon: ChartLine, go: "i", keywords: "stats analytics views" },
] as const;

/** How long after "G" the second key still counts. */
const SEQUENCE_MS = 1000;

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));

/** How the panel grows out of the search button. */
const OPEN_MS = 220;
const OPEN_EASING = "cubic-bezier(0.23, 1, 0.32, 1)";

function Key({ children }: { children: string }) {
  return (
    <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded border border-line bg-fill px-1 font-mono text-label text-muted-foreground">
      {children}
    </kbd>
  );
}

/**
 * The command menu: Cmd/Ctrl+K (or the search button in the navbar) opens a
 * searchable list of pages, crafts, posts, links and actions. "G then a
 * letter" jumps straight to a page without opening it.
 *
 * Built on the native `<dialog>`, which brings the focus trap, Escape and the
 * backdrop. The panel is origin-aware: it grows out of the search button in
 * the navbar, quickly, so it is still there at once when summoned by keyboard.
 *
 * The one rounded surface on the site: it floats above the sheet rather than
 * being drawn on it.
 */
export function CommandMenu({ posts }: CommandMenuProps) {
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const listId = useId();

  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLSpanElement>(null);
  /** More rows below the fold: fade the bottom of the list. */
  const [more, setMore] = useState(false);
  const measure = useCallback(() => {
    const element = list.current;
    if (element) setMore(element.scrollTop + element.clientHeight < element.scrollHeight - 4);
  }, []);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const commands = useMemo<Command[]>(() => {
    const visit = (href: string) => () => router.push(href);
    const external = (href: string) => () => window.open(withUtm(href), "_blank", "noopener,noreferrer");

    return [
      ...pages.map((page) => ({
        id: `page-${page.label}`,
        group: "Menu" as const,
        label: page.label,
        icon: page.icon,
        keywords: "keywords" in page ? page.keywords : undefined,
        go: page.go,
        verb: "Go to page",
        run: visit(page.href),
      })),
      ...crafts.map((craft) => ({
        id: `craft-${craft.id}`,
        group: "Craft" as const,
        label: craft.name,
        icon: Sparkles,
        keywords: "component code",
        verb: "Open craft",
        run: visit(`/craft/${craft.id}`),
      })),
      ...posts.map((post) => ({
        id: `post-${post.slug}`,
        group: "Blog" as const,
        label: post.title,
        icon: Newspaper,
        verb: "Read post",
        run: visit(`/blog/${post.slug}`),
      })),
      { id: "github", group: "Links", label: "GitHub", icon: GithubMark, verb: "Open link", run: external(contactInfo.github) },
      { id: "twitter", group: "Links", label: "Twitter", icon: XIcon, keywords: "x", verb: "Open link", run: external(contactInfo.twitter) },
      { id: "linkedin", group: "Links", label: "LinkedIn", icon: LinkedinIcon, verb: "Open link", run: external(contactInfo.linkedin) },
      {
        id: "email",
        group: "Actions",
        label: "Send an email",
        icon: Mail,
        keywords: "contact hire mail",
        verb: "Open mail",
        run: () => {
          window.location.href = `mailto:${contactInfo.email}`;
        },
      },
      {
        id: "copy-email",
        group: "Actions",
        label: "Copy email address",
        icon: Copy,
        keywords: "contact mail clipboard",
        verb: "Copy",
        run: () => {
          navigator.clipboard.writeText(contactInfo.email).then(
            () => toast("Email address copied"),
            () => toast("Could not copy the address")
          );
        },
      },
      {
        id: "theme",
        group: "Actions",
        label: resolvedTheme === "dark" ? "Switch to light theme" : "Switch to dark theme",
        icon: SunMoon,
        keywords: "dark light mode appearance",
        verb: "Switch",
        run: () => setTheme(resolvedTheme === "dark" ? "light" : "dark"),
      },
    ];
  }, [posts, resolvedTheme, router, setTheme]);

  // Every word typed must appear somewhere in the label, group or keywords
  const results = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (words.length === 0) return commands;
    return commands.filter((command) => {
      const text = `${command.label} ${command.group} ${command.keywords ?? ""}`.toLowerCase();
      return words.every((word) => text.includes(word));
    });
  }, [commands, query]);

  const current = results[Math.min(active, results.length - 1)];

  const close = useCallback(() => dialog.current?.close(), []);

  // A command plays its own cue, so the menu closing behind it stays quiet
  const ran = useRef(false);

  const show = useCallback(() => {
    playSound("open");
    setQuery("");
    setActive(0);
    setOpen(true);
  }, []);

  // The dialog element is the source of truth for open/closed (Escape closes it natively)
  useEffect(() => {
    const element = dialog.current;
    if (!element || !open || element.open) return;
    element.showModal();
    input.current?.focus();

    // Grow from the search button: the origin is its centre, in the panel's own coordinates
    const box = panel.current;
    const from = trigger.current?.getBoundingClientRect();
    if (box && from && from.width > 0 && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const rect = box.getBoundingClientRect();
      box.style.transformOrigin = `${from.left + from.width / 2 - rect.left}px ${from.top + from.height / 2 - rect.top}px`;
      box.animate(
        [
          { opacity: 0, transform: "scale(0.9)" },
          { opacity: 1, transform: "scale(1)" },
        ],
        { duration: OPEN_MS, easing: OPEN_EASING }
      );
    }
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = previous;
    };
  }, [open]);

  useEffect(() => {
    let pending: number | undefined;
    let armed = false;

    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        if (dialog.current?.open) close();
        else show();
        return;
      }

      // "G then letter": only outside fields, and never while the menu is open
      if (dialog.current?.open || isTyping(event.target) || event.metaKey || event.ctrlKey || event.altKey) return;
      const key = event.key.toLowerCase();
      if (armed) {
        armed = false;
        window.clearTimeout(pending);
        const page = pages.find((candidate) => candidate.go === key);
        if (page) {
          event.preventDefault();
          router.push(page.href);
        }
        return;
      }
      if (key === "g") {
        armed = true;
        pending = window.setTimeout(() => {
          armed = false;
        }, SEQUENCE_MS);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.clearTimeout(pending);
    };
  }, [close, router, show]);

  // Keep the highlighted row in view while arrowing through the list
  useEffect(() => {
    list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
    measure();
  }, [active, results, open, measure]);

  const run = (command: Command | undefined) => {
    if (!command) return;
    ran.current = true;
    playSound("command");
    close();
    command.run();
  };

  const onInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const last = results.length - 1;
    const moves: Record<string, number> = {
      ArrowDown: active >= last ? 0 : active + 1,
      ArrowUp: active <= 0 ? last : active - 1,
      Home: 0,
      End: last,
    };
    if (event.key in moves) {
      event.preventDefault();
      setActive(Math.max(moves[event.key], 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      run(current);
    }
  };

  let previousGroup: string | undefined;

  return (
    <>
      <span ref={trigger} className="flex">
        <Button
          variant="ghost"
          size="sm"
          onClick={show}
          // show() plays the open cue, for the button and the shortcut alike
          dataAttributes={{ "data-sound": "none" }}
          aria-label="Open menu"
          // Below `md` the page links are not in the bar, so this is how they are reached: it says so
          icon={
            <>
              <MenuIcon className="size-4 md:hidden" />
              <Search className="hidden size-4 md:block" />
            </>
          }
        >
          <span className="md:hidden">Menu</span>
          <span aria-hidden="true" className="hidden items-center gap-1 md:flex">
            {/* "⌘" on Apple keyboards, "Ctrl" elsewhere. Both are in the HTML and CSS shows one, picked
                before first paint (the script in layout.tsx), so the button never changes width */}
            <span className="keys-apple contents">
              <Key>⌘</Key>
            </span>
            <span className="keys-other contents">
              <Key>Ctrl</Key>
            </span>
            <Key>K</Key>
          </span>
        </Button>
      </span>

      <dialog
        ref={dialog}
        aria-label="Command menu"
        onClose={() => {
          if (!ran.current) playSound("close");
          ran.current = false;
          setOpen(false);
        }}
        // A click on the dialog itself is a click on the area around the panel
        onClick={(event) => event.target === event.currentTarget && close()}
        className="mb-auto mt-24 w-full max-w-xl bg-transparent p-4 text-foreground backdrop:bg-background/80 backdrop:backdrop-blur-sm"
      >
        {open && (
          <div ref={panel} className="rounded-3xl border border-line-strong bg-fill-solid p-1">
            <div className="flex items-center gap-3 px-4">
              <Search aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
              <input
                ref={input}
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setActive(0);
                }}
                onKeyDown={onInputKeyDown}
                role="combobox"
                aria-expanded="true"
                aria-controls={listId}
                aria-activedescendant={current ? `${listId}-${current.id}` : undefined}
                aria-label="Type a command or search"
                placeholder="Type a command or search..."
                autoComplete="off"
                spellCheck={false}
                className="h-12 min-w-0 flex-1 bg-transparent font-sans text-base placeholder:text-muted-foreground focus:outline-none"
              />
            </div>

            <div className="overflow-hidden rounded-2xl border border-line bg-background">
              <div
                ref={list}
                id={listId}
                role="listbox"
                aria-label="Commands"
                onScroll={measure}
                className={cn("max-h-96 overflow-y-auto p-2 scrollbar-hide", more && "fade-bottom")}
              >
                {results.length === 0 && (
                  <p className="p-6 text-center font-sans text-sm text-muted-foreground">
                    Nothing matches &ldquo;{query}&rdquo;.
                  </p>
                )}
                {results.map((command, index) => {
                  const heading = command.group !== previousGroup ? command.group : undefined;
                  previousGroup = command.group;
                  const selected = command === current;
                  const Icon = command.icon;
                  return (
                    <div key={command.id} role="presentation">
                      {heading && (
                        <p className={cn("px-3 pb-2 font-sans text-xs font-medium text-muted-foreground", index === 0 ? "pt-2" : "pt-4")}>
                          {heading}
                        </p>
                      )}
                      <div
                        id={`${listId}-${command.id}`}
                        role="option"
                        aria-selected={selected}
                        data-sound="none"
                        onClick={() => run(command)}
                        onPointerMove={() => setActive(index)}
                        className={cn(
                          "flex h-11 cursor-pointer select-none items-center gap-3 rounded-xl px-3 font-sans text-base",
                          selected && "bg-fill-strong"
                        )}
                      >
                        <Icon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                        <span className="min-w-0 flex-1 truncate">{command.label}</span>
                        {command.go && (
                          <span aria-hidden="true" className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
                            G {command.go}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 px-4 py-2">
              {/* The site mark, as a watermark */}
              <span aria-hidden="true" className="font-sans text-lg font-bold leading-none text-muted-foreground">
                ay.
              </span>
              <span className="flex items-center gap-3">
                <span className="font-sans text-sm font-medium">{current?.verb ?? "No results"}</span>
                <kbd className="inline-flex h-7 w-8 items-center justify-center rounded bg-fill-strong text-muted-foreground">
                  <CornerDownLeft aria-hidden="true" className="size-4" />
                </kbd>
              </span>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
