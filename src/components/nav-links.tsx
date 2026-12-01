"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ds";

const links = [
  { label: "Home", href: "/" },
  { label: "Projects", href: "/#projects" },
  { label: "Experience", href: "/#experience" },
  { label: "Craft", href: "/craft" },
  { label: "Blog", href: "/blog" },
] as const;

/** Home-page sections that have their own link; the one crossing the upper part of the screen is the active one. */
const sections = links.filter((link) => link.href.startsWith("/#")).map((link) => link.href.slice(2));

/**
 * The navbar's page links, with the current one marked. On other pages that
 * is the page itself; on the home page it follows the section being read.
 */
export function NavLinks() {
  const pathname = usePathname();
  const [section, setSection] = useState<string | null>(null);

  useEffect(() => {
    if (pathname !== "/") return;
    const inView = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) inView.add(entry.target.id);
          else inView.delete(entry.target.id);
        }
        setSection(sections.find((id) => inView.has(id)) ?? null);
      },
      // A line a quarter of the way down the screen: a section is current while it crosses it,
      // which includes the moment a link has just scrolled it to the top
      { rootMargin: "-25% 0px -75% 0px" }
    );
    for (const id of sections) {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    }
    return () => {
      observer.disconnect();
      setSection(null);
    };
  }, [pathname]);

  const current =
    pathname === "/" ? (section ? `/#${section}` : "/") : links.find((link) => link.href !== "/" && pathname.startsWith(link.href))?.href;

  return (
    <div className="hidden items-center md:flex">
      {links.map((link, index) => (
        <Button key={link.href} href={link.href} variant="ghost" size="sm" active={link.href === current}>
          <span className="opacity-50">{String(index + 1).padStart(2, "0")}</span>
          {link.label}
        </Button>
      ))}
    </div>
  );
}
