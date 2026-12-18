"use client";

import Image from "next/image";
import { useState } from "react";
import { BadgeCheck } from "lucide-react";
import { Tabs, TextLink } from "@/components/ds";
import { cn } from "@/lib/utils";
import { personalInfo, workExperience } from "@/lib/resume";

const employer = workExperience.find((job) => job.current);

/**
 * One piece of a sentence. `key` is a phrase worth reading first; `href` makes
 * it a link; `logo` puts a small mark before it, as the screenshots do.
 */
type Part = string | { text: string; key?: true; href?: string; logo?: string };

/** The about text, said once; every direction draws the same words. */
const PARAGRAPHS: Part[][] = [
  [
    "I design and build ",
    { text: "products end to end", key: true },
    ", from the database to the last hover state.",
  ],
  [
    "Currently at ",
    { text: employer?.company ?? "Elara AI", href: employer?.websiteUrl ?? "/", logo: "/images/logos/elara-sticker.png" },
    ", building an ",
    { text: "AI fashion stylist", key: true },
    ". Away from the screen, ",
    { text: "sports", key: true },
    " and ",
    { text: "photography", href: "/photography" },
    " keep me busy.",
  ],
];

/** How a direction tones each kind of text. Every value is a token class. */
type Tone = {
  /** The running text of paragraph `index`. */
  body: (index: number) => string;
  /** A phrase marked `key`. */
  key: string;
  /** Links take the TextLink tone, plus this. */
  link: "default" | "muted";
  /** The paragraph itself, for directions that react to the pointer. */
  paragraph?: string;
};

const directions = [
  {
    id: "two-tones",
    label: "Two tones",
    note: "The running text is muted; the phrases worth reading first and every link are full strength. The simplest version of the second screenshot.",
    tone: {
      body: () => "text-muted-foreground",
      key: "text-foreground",
      link: "default",
    },
  },
  {
    id: "underlined",
    label: "Underlined",
    note: "The first screenshot: text a little under full strength, and the key phrases full strength with a thin rule under them, the same rule links get. A key phrase reads like a link that goes nowhere.",
    tone: {
      body: () => "text-foreground/70",
      key: "text-foreground underline decoration-line-strong underline-offset-4",
      link: "default",
    },
  },
  {
    id: "fading",
    label: "Fading",
    note: "Each paragraph a step fainter than the one above, so the opening line leads and the contact line trails off. Key phrases and links stay full strength wherever they are.",
    tone: {
      body: (index) => ["text-foreground/80", "text-foreground/60", "text-foreground/45"][index] ?? "text-foreground/45",
      key: "text-foreground",
      link: "default",
    },
  },
  {
    id: "weight",
    label: "Weight",
    note: "Key phrases are lifted by weight as well as tone, with no rule under them; links stay muted until pointed at. The quietest page of the set.",
    tone: {
      body: () => "text-muted-foreground",
      key: "font-medium text-foreground",
      link: "muted",
    },
  },
  {
    id: "spotlight",
    label: "Spotlight",
    note: "Everything rests faint; the paragraph under the pointer comes up to reading strength. Key phrases are always full strength, so a glance still gets the gist.",
    tone: {
      body: () => "",
      key: "text-foreground",
      link: "default",
      paragraph: "text-foreground/40 transition-colors duration-ui ease-out hover:text-foreground/80",
    },
  },
  {
    id: "links-only",
    label: "Links only",
    note: "No key phrases at all: the text is one even grey and only the links stand out. Closest to the second screenshot as it is.",
    tone: {
      body: () => "text-foreground/65",
      key: "",
      link: "default",
    },
  },
  {
    id: "dotted",
    label: "Dotted",
    note: "Key phrases get a dotted rule, links a solid one, so the two kinds of emphasis tell apart without a second colour.",
    tone: {
      body: () => "text-muted-foreground",
      key: "text-foreground underline decoration-line-strong decoration-dotted underline-offset-4",
      link: "default",
    },
  },
  {
    id: "lead",
    label: "Lead line",
    note: "The opening paragraph is full strength, like a lede; everything after it is muted, with its key phrases and links brought back up.",
    tone: {
      body: (index) => (index === 0 ? "text-foreground" : "text-muted-foreground"),
      key: "text-foreground",
      link: "default",
    },
  },
] as const satisfies readonly { id: string; label: string; note: string; tone: Tone }[];

type Id = (typeof directions)[number]["id"];

function Paragraph({ parts, index, tone }: { parts: Part[]; index: number; tone: Tone }) {
  return (
    <p className={cn(tone.body(index), tone.paragraph)}>
      {parts.map((part, at) => {
        if (typeof part === "string") return part;
        if (part.href) {
          return (
            <TextLink key={at} href={part.href} tone={tone.link}>
              {part.logo && (
                <Image src={part.logo} alt="" width={18} height={18} className="size-4 shrink-0 rounded-sm" />
              )}
              {part.text}
            </TextLink>
          );
        }
        return (
          <span key={at} className={tone.key}>
            {part.text}
          </span>
        );
      })}
    </p>
  );
}

/** The name block from the screenshots: a picture, the name, and the role under it. */
function Header() {
  return (
    <div className="flex items-center gap-4">
      <Image
        src="/images/avatar-photo.jpg"
        alt=""
        width={128}
        height={128}
        className="size-16 shrink-0 rounded-full object-cover"
      />
      <div className="flex flex-col gap-1">
        <span className="flex items-center gap-2 text-2xl text-foreground">
          {personalInfo.fullName}
          <BadgeCheck role="img" aria-label="Verified" className="size-5 shrink-0 fill-highlight text-highlight-foreground" />
        </span>
        <span className="text-lg text-muted-foreground">Design engineer</span>
      </div>
    </div>
  );
}

export function AboutVariants() {
  const [id, setId] = useState<Id>("two-tones");
  const direction = directions.find((one) => one.id === id) ?? directions[0];

  return (
    <>
      <Tabs aria-label="About text" variant="cells" items={directions} value={id} onChange={setId} />
      <p className="border-b border-line p-4 text-sm leading-relaxed text-muted-foreground">{direction.note}</p>
      <div className="flex flex-col gap-8 px-4 py-12 font-portfolio sm:px-8">
        <Header />
        <div className="flex flex-col gap-5 text-base leading-loose md:text-lg md:leading-loose">
          {PARAGRAPHS.map((parts, index) => (
            <Paragraph key={index} parts={parts} index={index} tone={direction.tone} />
          ))}
        </div>
      </div>
    </>
  );
}
