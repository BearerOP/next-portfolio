"use client";

import {
  lazy,
  Suspense,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentType,
} from "react";

// Each live figure's code loads apart from the page that shows it: the Stageshow kit,
// the canvas engines and the photographs are only needed once a figure is drawn.
//
// Its markup is in the server's HTML all the same. The figures are 275px to 1,050px tall
// depending on the figure and the screen, and no one placeholder can stand for them: drawn in
// the browser only, each replaced a 16:9 box when its code arrived and the home page grew by
// 1,800px on a phone, a figure at a time. Rendered on the server, each has its own height from
// the first paint.
//
// That markup is then left alone until the figure's code is here, and swapped for the live
// figure in one step. It is not `next/dynamic` and not a hydrated `<Suspense>`: React gives up
// on a server-rendered boundary whose code has not arrived as soon as anything above it
// re-renders (a theme, a provider), and shows the fallback instead. Measured on a slow
// connection, every figure fell back to the 16:9 box at hydration and the page lost 2,500px
// under the reader, to grow them back one by one. A box React is told not to look inside
// (`dangerouslySetInnerHTML` with nothing, which keeps what the server sent) has no such rule.
const Loading = () => <div className="aspect-video w-full bg-hatch" />;

const never = () => () => {};

// "Leave what is inside this box as the server sent it." One object, made once: React compares
// this prop by identity when the box re-renders, and a new `{ __html: "" }` each time reads as a
// change and empties the box.
const asSent = { __html: "" };

function figure(load: () => Promise<ComponentType>): ComponentType {
  const Lazy = lazy(() => load().then((Component) => ({ default: Component })));
  // The figure itself, once its code has arrived: drawn directly from then on
  let Live: ComponentType | null = null;

  function Figure() {
    // True only while React takes over the server's HTML; false for a page drawn in the browser
    const hydrating = useSyncExternalStore(
      never,
      () => false,
      () => true
    );
    // How this one came to be, decided once:
    //   held  it came with the server's HTML, which stands until the code arrives
    //   live  the code was already here
    //   lazy  drawn in the browser (a visit from another page) before the code: the 16:9 box, as ever
    const mode = useRef<"held" | "live" | "lazy">(
      typeof window === "undefined" ? "lazy" : hydrating ? "held" : Live ? "live" : "lazy"
    ).current;
    const box = useRef<HTMLDivElement>(null);
    const [arrived, setArrived] = useState(() => Live !== null);
    const [lost, setLost] = useState(false);
    // A figure's own entrance (Agent Trail's rows grow in) is skipped for the server's picture of
    // it and for the live figure that takes its place, so nothing changes size at either moment
    // (`figure-settled` in globals.css). A second after the swap it animates as it always does.
    const [settled, setSettled] = useState(false);

    // If React threw the server's HTML away (it does for the whole page after a hydration error), the box is empty
    useLayoutEffect(() => {
      if (mode === "held" && !Live && box.current && !box.current.firstChild) setLost(true);
    }, [mode]);

    useEffect(() => {
      if (mode !== "held" || Live) return;
      let mounted = true;
      load().then((Component) => {
        Live = Component;
        if (mounted) setArrived(true);
      });
      return () => {
        mounted = false;
      };
    }, [mode]);

    useEffect(() => {
      if (mode !== "held" || !arrived) return;
      const timer = window.setTimeout(() => setSettled(true), 1000);
      return () => window.clearTimeout(timer);
    }, [mode, arrived]);

    if (mode !== "lazy" && Live) {
      return (
        <div key="live" className={mode === "held" && !settled ? "contents figure-settled" : "contents"}>
          <Live />
        </div>
      );
    }
    if (mode === "held" && !lost) {
      return (
        <div
          key="held"
          ref={box}
          className="contents figure-settled"
          suppressHydrationWarning
          dangerouslySetInnerHTML={asSent}
        />
      );
    }
    return (
      // On the server this is the picture the browser will hold, so it is settled too
      <div key="lazy" className={typeof window === "undefined" ? "contents figure-settled" : "contents"}>
        <Suspense fallback={<Loading />}>
          <Lazy />
        </Suspense>
      </div>
    );
  }
  return Figure;
}

export const TactileButtonPreview = figure(() =>
  import("./tactile-button-preview").then((module) => module.TactileButtonPreview)
);
export const DitherFooterPreview = figure(() =>
  import("./dither-footer-preview").then((module) => module.DitherFooterPreview)
);
export const SeekPreviewPreview = figure(() =>
  import("./seek-preview-preview").then((module) => module.SeekPreviewPreview)
);
export const SoftReaderPreview = figure(() => import("./soft-reader-preview").then((module) => module.SoftReaderPreview));
export const LineLaptopPreview = figure(() => import("./line-laptop-preview").then((module) => module.LineLaptopPreview));
export const SubscriptionCalendarPreview = figure(() =>
  import("./subscription-calendar-preview").then((module) => module.SubscriptionCalendarPreview)
);
export const CardSpreadPreview = figure(() => import("./card-spread-preview").then((module) => module.CardSpreadPreview));
export const MailboxPreview = figure(() => import("./mailbox-preview").then((module) => module.MailboxPreview));
export const PrizeCardPreview = figure(() => import("./prize-card-preview").then((module) => module.PrizeCardPreview));
export const EmptyStatePreview = figure(() => import("./empty-state-preview").then((module) => module.EmptyStatePreview));
export const GraphLightPreview = figure(() => import("./graph-light-preview").then((module) => module.GraphLightPreview));
export const UsageMeterPreview = figure(() => import("./usage-meter-preview").then((module) => module.UsageMeterPreview));
export const BlossomFooterPreview = figure(() =>
  import("./blossom-footer-preview").then((module) => module.BlossomFooterPreview)
);
export const FolderPreview = figure(() => import("./folder-preview").then((module) => module.FolderPreview));
export const MemoryBoardPreview = figure(() =>
  import("./memory-board-preview").then((module) => module.MemoryBoardPreview)
);
export const AgentTrailPreview = figure(() => import("./agent-trail-preview").then((module) => module.AgentTrailPreview));
export const FeatureCardsPreview = figure(() =>
  import("./feature-cards-preview").then((module) => module.FeatureCardsPreview)
);
export const SoftIconsPreview = figure(() => import("./soft-icons-preview").then((module) => module.SoftIconsPreview));

export interface CraftFigure {
  /** A live figure, drawn from the real component. */
  preview?: ComponentType;
  /** A recorded clip, for a craft that cannot run here or reads better played. */
  video?: string;
  /** For a clip whose subject is colour itself; everything else is greyscale at rest. */
  inColour?: boolean;
}

/** What stands for each craft wherever several are listed (the home page, the /craft index), by catalog id. */
export const craftFigures: Record<string, CraftFigure> = {
  "soft-reader": { preview: SoftReaderPreview },
  "line-laptop": { preview: LineLaptopPreview },
  "subscription-calendar": { preview: SubscriptionCalendarPreview },
  "card-spread": { preview: CardSpreadPreview },
  mailbox: { preview: MailboxPreview },
  "seek-preview": { preview: SeekPreviewPreview },
  "prize-card": { preview: PrizeCardPreview },
  "empty-state": { preview: EmptyStatePreview },
  "graph-light": { preview: GraphLightPreview },
  folder: { preview: FolderPreview },
  "memory-board": { preview: MemoryBoardPreview },
  "agent-trail": { preview: AgentTrailPreview },
  "feature-cards": { preview: FeatureCardsPreview },
  "soft-icons": { preview: SoftIconsPreview },
  "peek-card": { video: "/videos/demo/peek-card-8s.mp4" },
  "blossom-footer": { preview: BlossomFooterPreview },
  "usage-meter": { preview: UsageMeterPreview },
  "dither-footer": { preview: DitherFooterPreview },
  "app-icon-switcher": { video: "/videos/demo/app-icon-switcher-13s.mp4", inColour: true },
  "tactile-button": { preview: TactileButtonPreview },
  "comet-text": { video: "/videos/demo/comet-text-5s.mp4" },
  "dia-footer": { video: "/videos/demo/dia-footer-7s.mp4", inColour: true },
  "dia-text": { video: "/videos/demo/dia-text-7s.mp4", inColour: true },
  "package-my-work": { video: "/videos/demo/package-my-work.mp4" },
  "family-style-modal": { video: "/videos/demo/family-style-modal-11s.mp4" },
  "origin-aware-cards": { video: "/videos/demo/origin-aware-cards-11s.mp4" },
};
