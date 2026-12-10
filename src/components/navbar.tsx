import Link from "next/link";
import { Button } from "@/components/ds";
import { getPosts } from "@/lib/blog";
import { contactInfo, personalInfo } from "@/lib/resume";
import { AmbientSound } from "./ambient-sound";
import { BookCallButton } from "./book-call-button";
import { CommandMenu } from "./command-menu";
import { GithubMark } from "./github-mark";
import { NavLinks } from "./nav-links";
import { ThemeToggle } from "./theme-toggle";

/** A short vertical rule between the controls on the right. */
const rule = <span aria-hidden="true" className="hidden h-4 w-px shrink-0 bg-line-strong sm:block" />;

export function Navbar() {
  // Only what the command menu lists; the menu is a client component
  const posts = getPosts().map(({ slug, title }) => ({ slug, title }));

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-background/80 backdrop-blur-md">
      <nav aria-label="Main" className="flex h-14 items-center gap-4 px-4">
        {/* The two side groups share the leftover width equally, so the links
            between them sit on the true centre whatever each side holds */}
        <div className="flex flex-1 items-center gap-4">
          <Link
            href="/"
            aria-label="Ankit Yadav, home"
            className="flex size-8 items-center justify-center bg-foreground font-sans text-sm font-bold text-background transition-transform duration-press ease-out active:scale-press focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            ay.
          </Link>
        </div>

        <NavLinks />

        <div className="flex flex-1 items-center justify-end gap-2">
          {/* On a phone this is the menu: the page links are not in the bar, and it lists them */}
          <CommandMenu posts={posts} />
          {rule}
          {/* Left out on a phone, where the bar has room for three things: GitHub is in the menu
              and in the profile below, and the waterfall is for a desk */}
          <div className="hidden items-center gap-2 sm:flex">
            <Button
              href={contactInfo.github}
              variant="ghost"
              aria-label="GitHub profile"
              icon={<GithubMark className="size-4" />}
            />
            {rule}
            <AmbientSound />
            {rule}
          </div>
          <ThemeToggle />
          {rule}
          <BookCallButton />
        </div>
      </nav>
    </header>
  );
}
