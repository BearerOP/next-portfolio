"use client";

import { ArrowUpRight, ChevronDown } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useState, type CSSProperties } from "react";
import { flushSync } from "react-dom";
import { Annotation, Button, Label, Panel, PanelSection, Segmented, Tag } from "@/components/ds";
import { GithubMark } from "@/components/github-mark";
import { projects } from "@/lib/resume";
import { cn } from "@/lib/utils";
import { ProjectImage } from "./project-image";

type Project = (typeof projects)[number] & { buttonText?: string; buttonUrl?: string };
type View = "grid" | "rows";

interface ItemProps {
  project: Project;
  index: number;
  /** True only while the layout is changing, so each card and thumbnail can be tracked from its old place to its new one. */
  morphing: boolean;
}

type ViewTransitionDocument = Document & {
  startViewTransition?: (update: () => void) => { finished: Promise<void> };
};

/** Added to <html> for the length of the layout change; the timing lives in globals.css. */
const MORPH_CLASS = "projects-morph";

const MAX_TAGS = 4;
/** Projects shown before "View more": two rows of the grid. */
const FIRST = 4;
const STORAGE_KEY = "projects-view";

const views = [
  { value: "grid", label: "Grid" },
  { value: "rows", label: "Rows" },
] as const;

/** Names an element for the layout change. `kind` picks how its old and new pictures are fitted (globals.css). */
const morphStyle = (morphing: boolean, kind: "card" | "thumb", index: number) =>
  morphing
    ? ({ viewTransitionName: `project-${kind}-${index}`, viewTransitionClass: `project-${kind}` } as CSSProperties)
    : undefined;

const primaryUrl = (project: Project) => project.liveUrl || project.buttonUrl || project.githubUrl;

/**
 * The project's title. When the project has somewhere to go, the title is a
 * link stretched over the whole card, so the card is one click target with one
 * name; the Live and Source buttons sit above it and keep working.
 */
function Title({ project }: { project: Project }) {
  const href = primaryUrl(project);
  const external = /^https?:/.test(href ?? "");
  return (
    <h3 className="font-sans text-lg font-semibold tracking-tight">
      {href ? (
        <Link
          href={href}
          {...(external && { target: "_blank", rel: "noopener noreferrer" })}
          className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:ring-1 focus-visible:after:ring-inset focus-visible:after:ring-ring"
        >
          {project.title}
          <ArrowUpRight
            aria-hidden="true"
            className="ml-1 inline size-4 -translate-x-1 text-muted-foreground opacity-0 transition-[opacity,transform] duration-ui ease-out group-hover/card:translate-x-0 group-hover/card:opacity-100 motion-reduce:transform-none"
          />
        </Link>
      ) : (
        project.title
      )}
    </h3>
  );
}

function Links({ project }: { project: Project }) {
  const sourceUrl = project.buttonUrl ?? project.githubUrl;
  return (
    <>
      {project.liveUrl && (
        <Button href={project.liveUrl} size="sm" icon={<ArrowUpRight className="size-4" />}>
          Live
        </Button>
      )}
      {sourceUrl && sourceUrl !== project.liveUrl && (
        <Button
          href={sourceUrl}
          size="sm"
          variant="ghost"
          icon={project.buttonText ? undefined : <GithubMark className="size-4" />}
        >
          {project.buttonText ?? "Source"}
        </Button>
      )}
    </>
  );
}

function Tags({ project }: { project: Project }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {project.technologies.slice(0, MAX_TAGS).map((tech) => (
        <li key={tech}>
          <Tag>{tech.trim()}</Tag>
        </li>
      ))}
    </ul>
  );
}

function ProjectCard({ project, index, morphing }: ItemProps) {
  return (
    <article
      style={morphStyle(morphing, "card", index)}
      className="group/card media-mono-group relative flex flex-col border-b border-line transition-colors duration-ui ease-out hover:bg-fill md:odd:border-r"
    >
      <div
        style={morphStyle(morphing, "thumb", index)}
        className="relative aspect-video border-b border-line bg-fill-strong"
      >
        <ProjectImage src={project.image} title={project.title} />
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div>
          <Label>{String(index + 1).padStart(2, "0")} {"//"} {project.category}</Label>
          <Title project={project} />
        </div>
        <Tags project={project} />
        <div className="relative z-10 mt-auto flex flex-wrap gap-2 self-start pt-1">
          <Links project={project} />
        </div>
      </div>
    </article>
  );
}

function ProjectRow({ project, index, morphing }: ItemProps) {
  return (
    <article
      style={morphStyle(morphing, "card", index)}
      className="group/card media-mono-group relative flex gap-4 border-b border-line p-4 transition-colors duration-ui ease-out hover:bg-fill"
    >
      <div
        style={morphStyle(morphing, "thumb", index)}
        className="relative hidden aspect-video w-40 shrink-0 self-start border border-line bg-fill-strong sm:block"
      >
        <ProjectImage src={project.image} title={project.title} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
          <div className="min-w-0">
            <Label>{String(index + 1).padStart(2, "0")} {"//"} {project.category}</Label>
            <Title project={project} />
          </div>
          <div className="relative z-10 flex flex-wrap gap-2">
            <Links project={project} />
          </div>
        </div>
        <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">{project.description}</p>
        <Tags project={project} />
      </div>
    </article>
  );
}

export function Projects() {
  const [view, setView] = useState<View>("grid");

  // Remember the choice. Read after mount so the server and first client render agree.
  useEffect(() => {
    try {
      if (localStorage.getItem(STORAGE_KEY) === "rows") setView("rows");
    } catch {
      // Storage blocked: the default view is fine
    }
  }, []);

  const [morphing, setMorphing] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const restId = useId();

  const choose = (next: View) => {
    if (next === view) return;
    const doc = document as ViewTransitionDocument;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (still || morphing || typeof doc.startViewTransition !== "function") {
      setView(next);
    } else {
      // Every card slides and resizes from its place in one layout to its place
      // in the other. The names exist only for the change itself, so they stay
      // out of the theme switch's own transition.
      flushSync(() => setMorphing(true));
      doc.documentElement.classList.add(MORPH_CLASS);
      const transition = doc.startViewTransition(() => flushSync(() => setView(next)));
      const done = () => {
        doc.documentElement.classList.remove(MORPH_CLASS);
        setMorphing(false);
      };
      transition.finished.then(done, done);
    }

    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Storage blocked: the choice lasts for this visit only
    }
  };

  const layout = view === "grid" ? "grid md:grid-cols-2" : undefined;

  const item = (project: Project, index: number) => {
    // Position is part of the key: two entries in resume.ts share an id
    const key = `${index}-${project.id}`;
    // Folded-away projects sit out the layout change: there is nothing of them to track
    const morph = morphing && (expanded || index < FIRST);
    return view === "grid" ? (
      <ProjectCard key={key} project={project} index={index} morphing={morph} />
    ) : (
      <ProjectRow key={key} project={project} index={index} morphing={morph} />
    );
  };

  return (
    <Panel
      id="projects"
      draw
      annotation={<Annotation side="right">things i built</Annotation>}
      label="Work // Projects"
      meta={`Total: ${String(projects.length).padStart(2, "0")}`}
      footer={
        <>
          <Label>Sheet 04</Label>
          <Label>{view === "grid" ? "Grid: 02_col" : "List: 01_col"}</Label>
        </>
      }
    >
      <PanelSection className="flex items-center justify-between gap-4 py-2">
        <Label>View</Label>
        <Segmented aria-label="Project layout" options={views} value={view} onChange={choose} />
      </PanelSection>
      <div className={layout}>{projects.slice(0, FIRST).map((project, index) => item(project, index))}</div>
      <div
        id={restId}
        className={cn(
          // 0fr -> 1fr animates to the real height of the rest, as Disclosure does
          "grid transition-[grid-template-rows,opacity] duration-panel ease-out motion-reduce:transition-none",
          expanded ? "grid-rows-open opacity-100" : "invisible grid-rows-closed opacity-0"
        )}
      >
        <div className={cn("min-h-0 overflow-hidden", layout)}>
          {projects.slice(FIRST).map((project, index) => item(project, index + FIRST))}
        </div>
      </div>
      {projects.length > FIRST && (
        <div className="flex justify-center p-3">
          <Button
            size="sm"
            variant="ghost"
            aria-expanded={expanded}
            aria-controls={restId}
            onClick={() => setExpanded((value) => !value)}
            icon={
              <ChevronDown
                className={cn("size-4 transition-transform duration-ui ease-out motion-reduce:transition-none", expanded && "rotate-180")}
              />
            }
          >
            {expanded ? "View less" : `View more (${projects.length - FIRST})`}
          </Button>
        </div>
      )}
    </Panel>
  );
}
