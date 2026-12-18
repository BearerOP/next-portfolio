import { readdirSync } from "node:fs";
import { join } from "node:path";
import Image from "next/image";
import { WaterfallSound } from "@/components/ambient-sound";
import { BadgeCheck, FileText, Mail } from "lucide-react";
import { Annotation, Button, DrawIn, Focus, layerRings, StatusDot, Tooltip } from "@/components/ds";
import { LinkedinIcon, XIcon } from "@/components/brand-icons";
import { ActionPeek, FanPeek, ImagePeek, Peek, PeekGroup, ProfilePeek } from "@/components/craft/peek-card";
import { GithubMark } from "@/components/github-mark";
import { getGithubProfile } from "@/lib/github-profile";
import { xProfile } from "@/lib/x-profile";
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

/** A name in the introduction with something behind it (a card on hover, a page on click): underlined, at the sentence's weight. */
const linkLayer = "mx-0 px-0.5 font-normal text-foreground underline decoration-line-strong underline-offset-4";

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
      <ProfilePeek
        avatar={xProfile.avatar}
        name={xProfile.name}
        handle={contactInfo.twitterHandle}
        bio={xProfile.bio}
        stats={[
          { value: xProfile.following, label: "Following" },
          { value: xProfile.followers, label: "Followers" },
        ]}
      />
    ),
    LinkedIn: (
      <ProfilePeek
        avatar="/images/avatar-photo.jpg"
        name={personalInfo.fullName}
        bio={employer ? `${employer.position} at ${employer.company}` : personalInfo.title}
      />
    ),
    // Read from GitHub when the page is built; without an answer, the name and picture on this site stand in
    GitHub: (
      <ProfilePeek
        avatar={github?.avatar ?? personalInfo.avatar}
        name={github?.name ?? personalInfo.fullName}
        handle={`@${github?.login ?? "BearerOP"}`}
        bio={github?.bio ?? undefined}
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
    // The profile is set in PortfolioSans; only the name keeps Instrument Serif
    <section id="about" aria-label="Profile" className="cross-rules border border-line-strong bg-background font-portfolio">
      {/* Drawn in on arrival: the sheet's frame and footer stay put, and what is on the sheet is traced, then shown */}
      <DrawIn name="profile" duration={2400}>
      {/* One selection frame for the role line and the introduction: it stays on the last name pointed at */}
      <LayerSelect>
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
          {/* The role, name and place sit on the picture's foot: a deep fade keeps them readable over the bright waterfall.
              On a phone the links take a line of their own and the lines sit higher, so the fade goes higher too */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-full bg-gradient-to-t from-background from-30% via-background/80 via-60% to-transparent sm:h-56 sm:from-0% sm:via-50%"
          />
        </WaterfallSound>
        <div className="absolute right-4 top-4">
          <Button href={MAILTO} size="sm" icon={<StatusDot state="live" />}>
            Available for hire
          </Button>
        </div>
        {/* One row on the banner's foot: the avatar, the role over the name, and the links at the far end.
            On a phone the links drop to a line of their own */}
        <div className="absolute inset-x-4 bottom-4 flex flex-wrap items-end justify-between gap-x-4 gap-y-3 sm:flex-nowrap">
          <Annotation side="right" align="bottom">follow me</Annotation>
          <div className="flex min-w-0 items-center gap-4 sm:items-end">
            <AvatarToggle />
            {/* Role, name and place, one even step apart: each line is set solid, so the gap is the only space between them */}
            <div className="flex min-w-0 flex-col gap-3">
              <p className="text-sm leading-none">
                <RoleTicker roles={ROLES} />
              </p>
              {/* The name, then "aka" with the handle; the handle stays in one piece,
                  so it never wraps away from its "aka" or its badge */}
              <h1 className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1">
                <span className="font-instrument text-2xl italic leading-none tracking-tight sm:text-3xl">
                  {personalInfo.firstName}
                </span>
                <span className="flex items-baseline gap-x-2 whitespace-nowrap">
                  <span className="text-sm text-muted-foreground">aka</span>
                  <Focus href={contactInfo.github}>
                    <span className="font-instrument text-xl italic leading-none tracking-tight text-muted-foreground sm:text-2xl transition-colors duration-ui ease-out group-hover/focus:text-foreground">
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
              <p className="text-sm leading-none text-muted-foreground">
                {personalInfo.age} · {personalInfo.location.city}, IN
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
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
      </div>

      <div className="border-t border-line p-4">
        {/* Each name selects like a layer in a design tool: see LayerSelect */}
        {/* Two tones: the sentence is muted, and what is worth reading first is full strength.
            The opening line stands alone, a short gap above the rest */}
        <p className="mb-3 text-sm leading-loose text-muted-foreground">
          I design and build <span className="text-foreground">websites, apps, and tools</span>.
        </p>
        <p className="text-sm leading-loose text-muted-foreground">
          {/* One card for the three names: it opens on the first and swings over to the next */}
          <PeekGroup cardClassName="peek-sheet">
            {employer && (
              <>
                {" "}
                Currently at{" "}
                <Peek
                  card={
                    <ImagePeek
                      src="/images/elara-og.png"
                      title={employer.company}
                      detail={new URL(employer.websiteUrl).hostname}
                    />
                  }
                >
                  <Layer className={linkLayer} href={employer.websiteUrl} logo="/images/logos/elara-sticker.png" resting ring={layerRings.employer}>
                    Elara AI
                  </Layer>
                </Peek>{" "}
                building an <span className="text-foreground">AI fashion stylist</span>.
              </>
            )}{" "}
            Away from the screen,{" "}
            <Peek card={fans.sports.length > 0 && <FanPeek images={fans.sports} shape="sticker" size={108} />}>
              <Layer className={linkLayer} ring={layerRings.sports}>sports</Layer>
            </Peek>{" "}
            and{" "}
            <Peek card={fans.photography.length > 0 && <FanPeek images={fans.photography} caption={`Click to view all ${photographs.length}`} />}>
              <Layer className={linkLayer} href="/photography" ring={layerRings.photography}>
                photography
              </Layer>
            </Peek>{" "}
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
    </section>
  );
}
