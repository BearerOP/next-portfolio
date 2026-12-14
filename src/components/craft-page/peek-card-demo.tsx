"use client";

import { useEffect, useState } from "react";
import { FileText, Mail } from "lucide-react";
import { ActionPeek, PEEK_ACCENTS, Peek, PeekGroup, ProfilePeek } from "@/components/craft/peek-card";
import { LinkedinIcon, XIcon } from "@/components/brand-icons";
import { Button, Label, Segmented } from "@/components/ds";
import { cn } from "@/lib/utils";
import { GithubMark } from "@/components/github-mark";
import type { GithubProfile } from "@/lib/github-profile";
import { contactInfo, personalInfo } from "@/lib/resume";

const ROLE = "Full stack developer & design engineer";

/** The links the demo and its prototypes point at: three profiles and two things to do. */
export function usePeekProfiles() {
  // The same figures the home page shows, read from GitHub; the card simply has none until they arrive
  const [github, setGithub] = useState<GithubProfile | null>(null);
  useEffect(() => {
    let current = true;
    fetch("/api/github/profile")
      .then((response) => (response.ok ? response.json() : null))
      .then((profile: GithubProfile | null) => current && setGithub(profile))
      .catch(() => {});
    return () => {
      current = false;
    };
  }, []);

  return [
    {
      name: "X",
      href: contactInfo.twitter,
      icon: XIcon,
      card: (
        <ProfilePeek avatar={personalInfo.avatar} name={personalInfo.fullName} handle={contactInfo.twitterHandle} bio={ROLE} />
      ),
    },
    {
      name: "LinkedIn",
      href: contactInfo.linkedin,
      icon: LinkedinIcon,
      card: <ProfilePeek avatar="/images/avatar-photo.jpg" name={personalInfo.fullName} bio={personalInfo.title} />,
    },
    {
      name: "GitHub",
      href: contactInfo.github,
      icon: GithubMark,
      card: (
        <ProfilePeek
          avatar={personalInfo.avatar}
          name={personalInfo.fullName}
          handle="@BearerOP"
          bio={ROLE}
          stats={
            github
              ? [
                  { value: github.following, label: "Following" },
                  { value: github.followers, label: "Followers" },
                  { value: github.repositories, label: "Repos" },
                ]
              : undefined
          }
        />
      ),
    },
    {
      name: "Email",
      href: `mailto:${contactInfo.email}`,
      icon: Mail,
      card: <ActionPeek icon={<Mail />} title="Email" detail={contactInfo.email} label="Copy mail" copy={contactInfo.email} />,
    },
    {
      name: "Resume",
      href: "/resume",
      icon: FileText,
      card: (
        <ActionPeek
          icon={<FileText />}
          title="Resume"
          detail="Read it here, or download the PDF"
          label="View resume"
          href="/resume"
        />
      ),
    },
  ];
}

type Colour = "site" | keyof typeof PEEK_ACCENTS;
const surfaces = [
  { value: "raised", label: "Raised" },
  { value: "accent", label: "Filled" },
] as const;
/** The site's own colours first, then black, white and the accents. On a raised card the colour is the button's. */
const colours: readonly Colour[] = ["site", "black", "white", "blue", "green", "violet", "orange", "rose"];

/** Five links that share one card: point at one, then slide along the row. */
export function PeekCardDemo() {
  const profiles = usePeekProfiles();
  const [surface, setSurface] = useState<"raised" | "accent">("raised");
  const [colour, setColour] = useState<Colour>("site");
  // A filled card needs a colour of its own: the site's is the raised card
  const shown = surface === "accent" && colour === "site" ? "blue" : colour;

  return (
    // The controls sit under the links, clear of the card, which opens above them
    <div className="flex flex-col-reverse items-center gap-6 font-mono">
      <div className="flex flex-wrap items-center justify-center gap-4">
        <Segmented aria-label="Surface" options={surfaces} value={surface} onChange={setSurface} />
        <div role="radiogroup" aria-label="Colour" className="flex items-center gap-2">
          {colours.map((name) => {
            const off = name === "site" && surface === "accent";
            return (
              // ds-lint-disable-next-line raw-html -- a swatch is a round dot of its colour; Button is a rectangular text/icon control
              <button
                key={name}
                type="button"
                role="radio"
                aria-checked={shown === name}
                aria-label={name === "site" ? "Site colours" : name}
                title={name === "site" ? "Site colours" : name}
                disabled={off}
                onClick={() => setColour(name)}
                className={cn(
                  "size-6 rounded-full border border-line-strong outline-none transition-transform duration-ui ease-out",
                  "focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                  "active:scale-90 disabled:opacity-30",
                  shown === name && "ring-1 ring-foreground ring-offset-2 ring-offset-background",
                  name === "site" && "bg-gradient-to-br from-foreground from-50% to-background to-50%"
                )}
                style={name === "site" ? undefined : { backgroundColor: PEEK_ACCENTS[name] }}
              />
            );
          })}
        </div>
        <Label>{shown === "site" ? "Site colours" : shown}</Label>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
      <PeekGroup
        key={`${surface}-${shown}`}
        cardClassName="peek-sheet"
        surface={surface}
        accent={shown === "site" ? undefined : PEEK_ACCENTS[shown]}
      >
        {profiles.map(({ name, href, icon: Icon, card }) => (
          <Peek key={name} card={card}>
            <Button href={href} icon={<Icon className="size-4" />}>
              {name}
            </Button>
          </Peek>
        ))}
      </PeekGroup>
      </div>
    </div>
  );
}
