import { readdirSync } from "node:fs";
import { join } from "node:path";
import Image from "next/image";
import { WaterfallSound } from "@/components/ambient-sound";
import { BadgeCheck, FileText, Mail } from "lucide-react";
import { Annotation, Button, DrawIn, Focus, Label, layerRings, StatusDot, Tooltip } from "@/components/ds";
import { LinkedinIcon, XIcon } from "@/components/brand-icons";
import { ActionPeek, FanPeek, ImagePeek, Peek, PeekGroup, ProfilePeek } from "@/components/craft/peek-card";
import { GithubMark } from "@/components/github-mark";
import { getGithubProfile } from "@/lib/github-profile";
import photographs from "@/data/photography.json";
import { contactInfo, personalInfo, workExperience } from "@/lib/resume";
import { AvatarToggle } from "./avatar-toggle";
import { CopyCommand } from "./copy-command";
import { HireMe, MAILTO } from "./hire-me";
import { Layer, LayerSelect } from "./layer-select";
import { RoleTicker } from "./role-ticker";

/** Hovering a link previews it in the shared card (`PeekGroup`): a profile, or the one thing to do there. */
const socials = [
  { name: "Twitter", href: contactInfo.twitter, icon: XIcon },
  { name: "LinkedIn", href: contactInfo.linkedin, icon: LinkedinIcon },
  { name: "GitHub", href: contactInfo.github, icon: GithubMark },
  { name: "Email", href: `mailto:${contactInfo.email}`, icon: Mail },
  { name: "Resume", href: "/resume", icon: FileText },
] as const;

const ROLE = "Full stack developer & design engineer";

/** What the role line turns through, the two that are the job first. */
const ROLES = [
  "Full Stack Developer",
  "Design Engineer",
  "Moody Photographer",
  "Casual Traveller",
  "Sports Enthusiast",
  "Tech Nerd",
  "Marvel Fan",
] as const;

const employer = workExperience.find((job) => job.current);

/**
 * The pictures a name in the introduction deals out on hover (`FanPeek`). Each is a folder
 * in `public/images/fans`: drop pictures in and they show, in name order. An
 * empty or missing folder means the name selects and shows no card.
 */
function fanOf(folder: string) {
  try {
    return readdirSync(join(process.cwd(), "public/images/fans", folder))
      .filter((file) => /\.(png|jpe?g|webp|avif)$/i.test(file))
      .sort()
      .slice(0, 5)
      .map((file) => ({ src: `/images/fans/${folder}/${file}` }));
  } catch {
    return [];
  }
}

/** The five photographs dealt out on hover; the rest are on /photography. */
const PREVIEW = ["img-0205", "img-0900", "img-4929", "img-5550", "img-3681"];
const picked = PREVIEW.flatMap((name) => photographs.filter((photo) => photo.src.endsWith(`/${name}.jpg`)));

const fans = {
  sports: fanOf("sports"),
  // If the picked ones are gone, the first five stand in
  photography: (picked.length === PREVIEW.length ? picked : photographs.slice(0, 5)).map(({ src }) => ({ src })),
};

/**
 * The top of the sheet. The name and avatar sit on the banner, which fades
 * into the sheet; role, links and introduction follow on ruled strips.
 * Not a `Panel`, because the banner replaces the header strip.
 */
export async function Profile() {
  const github = await getGithubProfile();
  const cards: Record<(typeof socials)[number]["name"], React.ReactNode> = {
    Twitter: (
      <ProfilePeek avatar={personalInfo.avatar} name={personalInfo.fullName} handle={contactInfo.twitterHandle} bio={ROLE} />
    ),
    LinkedIn: (
      <ProfilePeek
        avatar="/images/avatar-photo.jpg"
        name={personalInfo.fullName}
        bio={employer ? `${employer.position} at ${employer.company}` : personalInfo.title}
      />
    ),
    GitHub: (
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
    Email: (
      <ActionPeek icon={<Mail />} title="Email" detail={contactInfo.email} label="Copy mail" copy={contactInfo.email} />
    ),
    Resume: (
      <ActionPeek
        icon={<FileText />}
        title="Resume"
        detail="Read it here, or download the PDF"
        label="View resume"
        href="/resume"
      />
    ),
  };

  return (
    <section id="about" aria-label="Profile" className="cross-rules border border-line-strong bg-background">
      {/* Drawn in on arrival: the sheet's frame and footer stay put, and what is on the sheet is traced, then shown */}
      <DrawIn name="profile" duration={2400}>
      <div className="relative">
        <HireMe />
        {/* Clipping happens one level in, so the gutter note and the sheet rules are not cut off */}
        {/* The waterfall is heard while the mouse is on its picture */}
        <WaterfallSound className="relative h-72 overflow-hidden md:h-80">
          <Image
            src="/images/hero-banner.gif"
            alt="Pixel-art waterfalls in a forest"
            fill
            priority
            // Animated GIF: the optimizer would flatten it to one frame
            unoptimized
            sizes="(min-width: 768px) 768px, 100vw"
            className="media-mono pixelated object-cover"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-background to-transparent"
          />
        </WaterfallSound>
        <div className="absolute right-4 top-4">
          <Button href={MAILTO} size="sm" icon={<StatusDot state="live" />}>
            Available for hire
          </Button>
        </div>
        <div className="absolute inset-x-4 bottom-4 flex items-end gap-4">
          <AvatarToggle />
          {/* Two lines that each start at the same edge: the name, then "aka" with the handle.
              The handle stays in one piece, so it never wraps away from its "aka" or its badge */}
          <h1 className="flex min-w-0 flex-col gap-1 sm:flex-row sm:flex-wrap sm:items-baseline sm:gap-x-2">
            <span className="font-instrument text-4xl italic leading-none tracking-tight md:text-5xl">
              {personalInfo.fullName}
            </span>
            <span className="flex items-baseline gap-x-1 whitespace-nowrap sm:gap-x-2">
              <span className="text-sm text-muted-foreground">aka</span>
              <Focus href={contactInfo.github}>
                <span className="font-instrument text-3xl italic leading-none tracking-tight text-muted-foreground transition-colors duration-ui ease-out group-hover/focus:text-foreground md:text-4xl">
                  BearerOP
                </span>
              </Focus>
              <span className="self-end">
                <Tooltip content="Verified">
                  <BadgeCheck role="img" aria-label="Verified" className="size-6 shrink-0 fill-highlight text-highlight-foreground" />
                </Tooltip>
              </span>
            </span>
          </h1>
        </div>
      </div>

      {/* One selection frame for the role line and the introduction: it stays on the last name pointed at */}
      <LayerSelect>
      {/* Positioned, so the gutter note lines up with the links */}
      <div className="relative flex flex-wrap items-center justify-between gap-4 border-t border-line p-4">
        <Annotation side="right" align="bottom">follow me</Annotation>
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-sans text-lg">
          <span className="text-muted-foreground">I&apos;m a</span>
          <Layer className="mx-0 px-1" ring={layerRings.role}>
            <RoleTicker roles={ROLES} />
          </Layer>
        </p>
        <div className="flex items-center gap-2">
          {/* One card for all five links: it opens on the first and slides to the next */}
          <PeekGroup cardClassName="peek-sheet">
            {socials.map(({ name, href, icon: Icon }) => (
              <Peek key={name} card={cards[name]}>
                <Button href={href} aria-label={name} icon={<Icon className="size-4" />} />
              </Peek>
            ))}
          </PeekGroup>
        </div>
      </div>

      <div className="border-t border-line p-4">
        {/* Each name selects like a layer in a design tool: see LayerSelect */}
        <p className="text-sm leading-loose">
          {/* One card for the three names: it opens on the first and swings over to the next */}
          <PeekGroup cardClassName="peek-sheet">
            I design and build products end to end, from the database to the last hover state.
            {employer && (
              <>
                {" "}
                Currently at
                <Peek
                  card={
                    <ImagePeek
                      src="/images/elara-og.png"
                      title={employer.company}
                      detail={new URL(employer.websiteUrl).hostname}
                    />
                  }
                >
                  <Layer href={employer.websiteUrl} logo="/images/logos/elara-sticker.png" resting ring={layerRings.employer}>
                    Elara AI
                  </Layer>
                </Peek>
                building an AI fashion stylist.
              </>
            )}{" "}
            Away from the screen,
            <Peek card={fans.sports.length > 0 && <FanPeek images={fans.sports} shape="sticker" size={108} />}>
              <Layer ring={layerRings.sports}>sports</Layer>
            </Peek>
            and
            <Peek card={fans.photography.length > 0 && <FanPeek images={fans.photography} caption={`Click to view all ${photographs.length}`} />}>
              <Layer href="/photography" ring={layerRings.photography}>
                photography
              </Layer>
            </Peek>
            keep me busy.
          </PeekGroup>
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <CopyCommand />
          <Button href="/craft" variant="ghost">
            Craft
          </Button>
        </div>
      </div>
      </LayerSelect>

      </DrawIn>

      <footer className="flex items-center justify-end gap-4 border-t border-line px-4 py-2">
        <Label>
          {personalInfo.age} · {personalInfo.location.city}, IN
        </Label>
      </footer>
    </section>
  );
}
