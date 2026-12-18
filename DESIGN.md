# Design system

The portfolio is drawn as an engineering sheet: a monochrome surface, hairline rules, hatched margins, and small uppercase annotations. Content sits in ruled panels inside one centred column.

Read this before building or changing UI. The rules below marked **(linted)** are enforced by `pnpm lint:ds`, which runs in CI and fails the build.

```bash
pnpm check      # eslint + design-system lint + type-check (what CI runs)
pnpm lint:ds    # design-system lint only
```

## Where things live

| Path | What it is |
| --- | --- |
| `src/app/globals.css` | Colour, line and motion tokens (CSS variables), light and dark |
| `tailwind.config.ts` | Maps tokens to Tailwind classes; named sizes, grids and easings |
| `src/components/ds/` | The components. Import from `@/components/ds` |
| `src/components/ds/tokens.ts` | Tokens that must be passed to JavaScript as literal values |
| `src/components/home/` | Home-page sections, built only from the components above |
| `src/components/blog/` | How Markdown in a post maps onto the components (`mdx.tsx`) |
| `content/blog/` | The posts, one `.mdx` file each. Copy `_template.mdx` to start one; see `src/lib/blog.ts` |
| `src/lib/quotes.ts` | The quotes the closing panel on the home page draws from |
| `src/lib/testimonials.ts` | The posts on X shown in the Testimonials panel. Add one by its address; the words, name and picture are read from X when the page is built (`react-tweet/api`), and a post X does not return becomes a plain link |
| `src/lib/insights.ts` | In-house page-view counts (Turso). Written by `InsightsBeacon`, read by the Insights panel through `/api/insights` |
| `src/components/split-tool/` | The `/split` image tool. Runs entirely in the browser |
| `public/crafts/dither-footer/` | The Dither Footer's picture and butterfly sprite, served as files so visitors can download them |
| `src/components/craft-page/` | The `/craft` page: index, demo stage, install steps, specs. Content lives in `catalog.tsx` |
| `src/app/prototype/` | Workbenches for a craft still being decided (`/prototype` lists them; each lives in its own folder, e.g. `/prototype/tree`): a few directions side by side under `Tabs`. Not indexed, not in the sitemap, built from the same components as the site |
| `scripts/ds-lint.mjs` | The linter. Configured by `design-system.config.mjs` |

## Color

Tokens are named for their **role**, never their value. A class says what the colour is *for*; the theme decides what it looks like.

| Role | Class | Use for |
| --- | --- | --- |
| Surface | `bg-background` | The sheet and every panel |
| Text | `text-foreground` | Content |
| Secondary text | `text-muted-foreground` | Annotations, metadata, descriptions |
| Rule | `border-line` | Dividers inside a panel |
| Faint rule | `border-line-subtle` | Dividers inside a divided area; the gutter grid |
| Outline | `border-line-strong` | The outer edge of a panel, a control, a tag |
| Tint | `bg-fill` | Header strips, label cells, hover on rows |
| Strong tint | `bg-fill-strong` | Hover on controls, image placeholders, skeletons |
| Solid tint | `bg-fill-solid` | The strong tint, opaque: hover on a control that may sit on an image (secondary `Button`) |
| Hatching | `bg-hatch` | Margins and empty states, never behind text |
| Live | `bg-live` | Something happening right now (`StatusDot` only) |

- **Never write a raw colour (linted: `raw-color`).** No hex, `rgb()`, `hsl()`, and no Tailwind palette classes (`bg-zinc-900`, `text-white`). If no role fits, add a token to `globals.css` in both themes, map it in `tailwind.config.ts`, and add a row to this table.
- **The palette is monochrome.** The only hues are `live` green, the `highlight` blue of the verified badge and "New" markers, and the two series colours of the Insights chart (`chart-*`). Project screenshots and the hero banner carry the colour.
- The exceptions are `Petal`, whose gradient lives in `tokens.ts`, and the `/split` tool's `backdrops` (also in `tokens.ts`), which become part of the visitor's exported image rather than the site.
- **Images and video are greyscale at rest and take their colour on hover.** Add `media-mono` to the image; add `media-mono-group` to the card around it when hovering the card should colour it. Every new image gets this. The exceptions are an image the visitor is working on (the `/split` tool), which is shown as it is, and the Elara sticker beside the employer's name in the profile (a brand mark, kept in its colour), the photographs on `/photography`, the project pictures in Projects (`ProjectImage`, shown in their own colour, no hover: each is a 1600×900 WebP cover in `public/images/projects`), and a clip whose subject is colour itself (the Dia Text and Dia Footer craft figures, `inColour` in `crafts.tsx`, and the Dither Footer, Usage Meter, Blossom Footer, Soft Icons, Feature Cards, Agent Trail, Memory Board and Folder, whose figures are the live components).
- One more exception: the closing quote is written in by `DiaText` (`src/components/craft/dia-text.tsx`), whose band of colour passes over the text and leaves it in `foreground`. The colour is in motion only; nothing on the sheet rests in a hue. `DiaText` is a craft component with its own palette, so home sections may use it for this one reveal and nothing else.
- **Feature Cards** (`src/components/craft/feature-cards.tsx`) are scenes with their own palette in `--fs-*` variables, light by default and dark under `.dark`, so a visitor can copy the file alone. On this site, put `feature-sheet` on `FeatureTile` so its outline is the sheet's. The same class gives each scene a wide stage (15 / 8, `--fs-u: 2.3`) from the `sm` breakpoint, so show them one to a row, never two across. The other products' marks in `public/images/marks` keep their own colours, and the inspector's blue and red stay inside the figure.
- **Agent Trail** (`src/components/craft/agent-trail.tsx`) has its own `--at-*` palette; on this site put `trail-sheet` on it so the card takes the sheet's surface and outline. Its blue and amber are status colours and stay inside the figure.
- **Memory Board** (`src/components/craft/memory-board.tsx`) shows photographs in colour, like `/photography`, and has its own `--mb-*` palette; put `board-sheet` on it so the ground is the sheet's. It makes sound of its own, so pass it `muted` from the site's switch (`kobra-sound-muted`), as its demo does. Its strings drift while it is on screen (`sway`), and a corner button grows it out of its place to fill the screen (`fullscreen`): it goes into the top layer for that, so it is the one thing allowed above the navbar.
- **Folder** (`src/components/craft/folder.tsx`) has a cover of frosted glass over a back in a colour of its own (`color`, with `FOLDER_TINTS` to start from) and holds photographs in colour; its name and note take the text colour around it, so it needs no class on this site. Its pictures rise above it when it opens: leave about a third of its width clear over it. Pressing a picture in the open folder grows it into a modal dialog over the page, where the pictures turn like a carousel; give each file a `full` copy when `src` is a small one.
- Raw colours are allowed in exactly two places: `globals.css` and `src/components/ds/tokens.ts`.

## Typography

- **Geist Mono is the default** (`font-mono`, set on `body`). Geist Sans (`font-sans`) is for names and titles only: page `h1`s, project and job titles. Instrument Serif (`font-instrument`) is for two things on the home page and nothing else: the name and handle in the profile, and the quote in the closing panel. Caveat (`font-hand`) is handwriting, used by `Annotation` and for the quote's attribution.
- Sizes below `text-xs` have names: `text-caption` (11px) and `text-label` (10px, tracked). Use `<Label>` rather than applying `text-label` by hand.
- Body copy is `text-sm leading-relaxed`; secondary copy is `text-xs text-muted-foreground`.

## Spacing and layout

- **Use the Tailwind scale. No arbitrary values (linted: `one-off`).** `p-[13px]` is a finding; `p-3` or `p-4` is the answer. A value that references a token (`w-[var(--x)]`) is allowed. If a layout needs a value the scale lacks, give it a name in `tailwind.config.ts` (see `grid-cols-frame`, `scale-press`, `grid-rows-open`).
- **A panel is headed by the plain name of what it holds** ("GitHub Contributions", "Projects", "Insights"), never a two-part code such as "Activity // Hatching_matrix", and panels carry no sheet numbers. The footer is for one real note or action, set to the right.
- A panel's heading is 12px bold mono, tracked wide (built into `Panel`), one step above `Label`, so it outranks the annotations around it.
- Crafts on the home page are a column of figures, newest first: a full-width clip, then two ruled caption rows (`Fig.01` and title; date and "Get the code"), with a hatched band between figures. Add a craft by adding an entry with a `date` to `crafts.tsx`.
- Panel padding is `p-4`. Gaps between panels are `gap-6`. Gaps between controls and tags are `gap-2`.
- Corners are square. `rounded-full` is for dots and the avatar only.
- Separate things with a rule (`border-line`), not a shadow. There are no shadows.
- **Horizontal rules run across the whole sheet.** A panel's top and bottom edges continue through both gutters (`cross-rules`, built into `Panel`). Any other top-level box in the column gets the `cross-rules` class too.

## Components

Import everything from `@/components/ds`. Components take typed props and, except where noted, **no `className`**: if you need a different look, the system needs a new variant, not an override.

| Component | Use it when | Do not use it for |
| --- | --- | --- |
| `PageFrame` | Once per page, around all content | Nesting |
| `Panel` | Every top-level section of a page | A box inside another panel (use `PanelSection`) |
| `PanelSection` | Dividing a panel's interior; takes an optional annotation `label` | Top-level sections |
| `Label` | Annotations: headers, field names, indices, metadata | Sentences |
| `Button` | Anything clickable that is a control. Pass `href` and it renders a link | Links inside a sentence (use `TextLink`) |
| `TextLink` | A link inside text or a metadata row | Calls to action (use `Button href`) |
| `Breadcrumbs` | The path from the home page, at the top of a page that sits below an index (a post, a craft). Also writes the path as structured data | Top-level pages; the navbar already says where they are |
| `Tag` | Naming a technology or skill | Anything clickable |
| `DrawIn` | Content already in the page that should arrive drawn: traced as a dotted wireframe, then revealed. Used in one place: the profile at the top of the home page. Wrap what is on the sheet, never the panel itself: the frame, header and footer are layout and stay solid. Do not add it to other panels: one drawing is a moment, a page of them is a wait. It takes a `name` and plays once per page load: coming back to the page from another one shows the content without drawing it again | Anything fetched later (`SkeletonReveal reveal="draw"`, which joins the same queue); list rows; anything that changes often |
| `SkeletonReveal` | Anything fetched after the page loads: a pulsing placeholder that gives way to the content. Draw the placeholder with `bg-fill-strong` boxes the same size as the content. `reveal="fade"` (default) cross-fades in 400ms. `reveal="draw"` waits until the box is on screen, then traces the content as a dotted wireframe and reveals it (about 1.7s); only the contribution graph uses it. Give it a `name` and it plays once per page load; on a return to the page it fades instead | Content that is in the HTML already; a spinner. `draw` on list rows or anything that appears often: it is a moment, not a loader |
| `Menu` | A button that opens a short list of links and actions (share targets, "open in" destinations). Rounded, like the command menu | Choosing a value (`Segmented`); page navigation (`Button` links) |
| `StatusDot` | Showing live vs idle, next to a text label | Decoration |
| `Tooltip` | Naming an icon-only `Button` on hover and focus | Essential information; it is a hint, the `aria-label` is the name |
| `Disclosure` | A list row with secondary detail that expands in place | Navigation |
| `Reveal` | The entrance of one panel | Individual words or nested elements |
| `Annotation` | A handwritten note in the gutter, outside the content column, with an arrow pointing in. Pass it to `Panel` via `annotation`, or place it in a `relative` box. A few per page. With `onClick` it is a button ("hire me") and shakes once on hover | Information the reader needs (hidden below `lg`, where there is no gutter), so a clickable note must repeat something the frame already offers. Never inside the frame |
| `Focus` | Framing a proper noun in the profile (name, handle, employer) with corner brackets that close in on hover and focus. Pass `href` to make it a link, or `pinned` to keep the frame drawn at rest (one per panel) | Sentences, or more than a few terms in a panel |
| `Petal` | A drifting leaf in the margins. `PageFrame` scatters them already | Inside panels; it is the only soft, coloured shape and belongs to the margins |
| `Tabs` | Switching between views of the same thing. `cells` for an index grid, `line` for compact tabs above content | Navigating to another page (use `Button href`) |
| `Slider` | A continuous value: zoom, quality, a position in a track. `glideMs` when a clock drives it | A short fixed set of choices (use `Segmented`). Never a raw `<input type="range">` |
| `Segmented` | Choosing one value of a setting from a short fixed set (parts: 2 / 3 / 4) | Switching views (use `Tabs`); actions (use `Button`) |
| `CodeBlock` | Anything the reader is meant to copy: commands, usage, source. `collapsible` for long listings | Inline code in a sentence |
| `DataTable` | A reference table (props, specs) | Layout |

Rules the linter reads from the components themselves:

- **No raw `<button>` or `<a>` (linted: `raw-html`).** A component declares what it replaces with `@ds-replaces <tag>` in its doc comment. `next/link` is fine for a plain navigation target; anything that looks like a control is a `Button`.
- **One primary button per file (linted: `limit`).** Declared on `Button` as `@ds-limit variant=primary max=1`. A second primary means neither is primary. On this site the primary action is "Book a call".
- **An icon-only `Button` must have an `aria-label`.** The prop types make it a compile error to leave it out.
- **Links and buttons never go inside `Disclosure`'s `summary`.** It renders inside the toggle button; put them in `actions`.

To suppress a finding, put this on the line above, with a reason (the reason is required):

```tsx
{/* ds-lint-disable-next-line raw-html -- full-row toggle; Button is a fixed-height control */}
```

### Adding a component

1. Create it in `src/components/ds/` with a doc comment saying when to use it and when not to.
2. Type its props as unions of literals. No `string` where a fixed set is meant, and no `className` unless it is for layout only (say so in the prop's comment).
3. If it replaces an HTML element, add `@ds-replaces <tag>`. If a variant has a limit, add `@ds-limit`.
4. Export it from `index.ts` and add a row to the table above.

## Motion

Motion values are tokens too. CSS: `ease-out` and `ease-in-out` resolve to the strong curves below, and durations have names. JavaScript: `motionTokens` from `@/components/ds`.

| Token | Value | Use for |
| --- | --- | --- |
| `ease-out` | `cubic-bezier(0.23, 1, 0.32, 1)` | Anything entering, exiting, or responding to the user |
| `ease-in-out` | `cubic-bezier(0.77, 0, 0.175, 1)` | Something already on screen moving or morphing |
| `duration-press` | 150ms | Press and hover feedback |
| `duration-ui` | 200ms | Colour changes, small reveals, tooltips |
| `duration-panel` | 300ms | Disclosures and panel entrances |

- **Trigger-anchored elements animate from their trigger, not their centre.** Tooltips, popovers, dropdowns and menus set `transform-origin` to the edge facing the trigger (`Tooltip` does this with `origin-bottom` / `origin-top`). The theme switch reveals in a circle growing out of the toggle. Modals are the exception: they are not anchored, so they stay centred.
- **Never `transition-all` (linted: `transition-all`).** Name the properties: `transition-colors`, `transition-transform`, `transition-[opacity,transform]`.
- **Animate `transform` and `opacity` only.** For height, use `Disclosure` (it animates grid rows to the content's real height). For a progress bar, `scaleX` with `origin-left`, not `width`.
- **Never enter from `scale(0)`.** Start at 0.9–0.97 with `opacity: 0`.
- **Press feedback is `scale(0.97)`** (`active:scale-press`), built into `Button`. Do not wrap a `Button` in a motion element.
- **No `ease-in` on UI.** UI motion stays under 300ms; modals and toasts may take up to 500ms.
- **Reduced motion is handled once:** `MotionProvider` sets `reducedMotion="user"` for Motion, and CSS uses `motion-safe:` / `motion-reduce:`. New CSS animation needs a reduced variant.
- **Import Motion from `motion/react`**, never `framer-motion` (ESLint error).
- **A layout switch moves what is already there.** When the same items are rearranged (projects: grid to rows), each one travels from its old box to its new one with a view transition, `duration-panel` and `ease-in-out`. Name the elements only for the length of the change and scope the CSS to a class on `<html>` (see `projects.tsx` and the end of `globals.css`), so the theme switch's own transition is left alone.
- **On a phone the navbar holds three things:** the menu, the theme toggle and "Book a call". The page links leave the bar below `md`, so the command menu's trigger reads "Menu" there and is how they are reached; GitHub and the sound switch leave below `sm`.
- **The command menu** (`src/components/command-menu.tsx`, mounted in the navbar) opens with Cmd/Ctrl+K or the search button, growing out of that button (origin-aware, 220ms). It is rounded because it floats above the sheet instead of being drawn on it; only it, the craft sidebar and `Menu` popovers take rounded corners. Its list fades at the bottom while more rows are below (`fade-bottom`). A new page goes in its `pages` list (with a free `go` letter for the "G then letter" shortcut) and a new craft in its `crafts` list.
- **The craft page's index is a ruler in the left gutter** (`CraftSidebar`, from `xl` up; below that the "Index" panel in the column takes over). Each craft is a tick, the open one is the long tick, and a `highlight` dot marks a new one. It is pinned to the left edge of the screen, centred vertically, and folds into its toggle; unfolding grows out of that toggle (220ms out, 150ms back, interruptible), while the toggle itself stays still. Like the command menu it floats above the sheet, so it shares that rounded shell; floating surfaces like these are the only rounded ones. It reads from `catalog.tsx`, so a new entry appears by itself. Its mirror on the right edge is "On this page" (`CraftOutline`): a tick for every panel of the open craft, the long tick on the one being read, a click to scroll there. It reads the panels from the page, so it needs no list of its own, and it does not fold.
- **Every craft has its own address** (`/craft/<id>`) and a Markdown view (`/craft/<id>/md`, built by `craft-page/markdown.ts`). `CraftActions` on the craft page copies that Markdown, opens it elsewhere, and shares the link. Share targets come from `shareItems()` in `src/components/share-items.tsx`, which the quote panel uses too; add a target there and both get it. A new craft needs `sourceFile` in its catalog entry for "Open in GitHub".
- **Every page has its own link preview.** Each route has an `opengraph-image.tsx` that calls `renderPageImage()` (`src/lib/page-image.tsx`) with a label, a title and one line: the dark sheet, a ruled frame, Instrument Serif. A new page gets one by copying a neighbour's file, and needs `twitter: { card: "summary_large_image" }` in its metadata or X falls back to the home page's picture. The home page keeps its hand-made `ankit-lotus-sage-green.png`.
- **The page does not rubber-band** (`overscroll-behavior-y: none` on `html`): pulling down at the top used to drag the page from under the sticky navbar.
- **A craft for a phone app is shown as a clip of the real thing**, not rebuilt for the browser. The App Icon Switcher's React Native source is not compiled here: it lives in `public/crafts/app-icon-switcher` (served as files, excluded from `tsconfig.json`), its listings in `craft/snippets.ts` are generated from those files, and its demo is the recording of the picker (`CraftVideo`, in colour).
- **Insights has a range** (24 hours, 7, 30 and 90 days, all time; `/api/insights?range=`). The last 24 hours are charted by the hour on the reader's own clock; the day ranges by whole UTC days; all time by the day up to 90 days of history and by the month beyond it, with no change figures (nothing came before). The footer's visitor count is the same table's all-time total plus a saved baseline (`getLifetimeTotals`). Changing range dims the old figures until the new ones land, then moves the lines to their new shape (500ms, `ease-in-out`): every period is drawn through the same number of samples, so any one can move into any other, and a change in mid-move carries on from where the lines are. The skeleton is for the first arrival only.
- **Quotes are shareable.** Each has a page (`/quote/67`, not indexed) whose link preview is a picture of the quote, drawn by `src/lib/quote-image.tsx` with the `quoteCard` colours in `ds/tokens.ts` (the picture is rendered outside the browser, so it cannot read CSS variables). The quote's Share menu posts that link to X and LinkedIn; Instagram gets the square picture (`/quote/67/square`) through the phone's share sheet, or as a download on desktop.
- **The navbar marks where you are.** `NavLinks` passes `active` to the `Button` for the current page; on the home page it follows the section crossing mid-screen. Controls on the right are separated by short vertical rules.
- **Switching craft opens the new one at its top.** The craft page swaps its content in place and rewrites the address, so it also resets the scroll (`craft-page.tsx`); a new way of switching must keep doing so.
- **A social link previews its profile** (`PeekGroup`, `Peek` and `ProfilePeek`, the Peek Card craft in `src/components/craft/peek-card.tsx`). The three profile links at the top of the home page share one card: it grows out of the first one pointed at, over the pointer, follows the pointer along the row to the next, and swings on its link behind it before settling. It is a floating surface, so it is rounded like `Menu`; its colours come from the `peek-sheet` class in `globals.css`. GitHub's figures are read from GitHub when the page is built (`src/lib/github-profile.ts`); a card never shows a figure that was typed in by hand. Email and Resume share the same card with an `ActionPeek`: a button that copies the address, and one that opens the resume. The card and that button are the one place outside the Tactile Button that is lit with shadows (a light top edge and a dark bottom one inside, a faint ring and a short drop outside); the values are the `--peek-*` variables on `peek-sheet`. The site uses the raised card; the filled `accent` card and its colours are shown only in the craft demo.
- **Soft Icons morph** (`SoftIcon` and `SoftIconToggle`, `src/components/craft/soft-icons.tsx`): twelve monochrome solid icons with every corner rounded off, each turning into an alternate (sound and mute, sun and moon) by moving the same path points on a spring. They are drawn in `currentColor`, so they need no tokens. For now they are shown on `/craft` and in their figure on the home page only; the site's own icons are still Lucide.
- **One accent colour, `highlight` (blue), for three things only:** the verified badge beside the name, "New" markers, and the selection frame in the profile's introduction. Everything else stays monochrome.
- **The introduction selects like layers** (`LayerSelect` and `Layer`, `src/components/home/layer-select.tsx`). Each marked name is a layer (the employer, sports, photography), and each brings its own frame colour (`ring`, from `layerRings` in `ds/tokens.ts`): one frame with resize handles and a size tag slides to the one pointed at (`duration-ui`, `ease-in-out`), the tag counts the size as it changes, and the frame stays on the last name pointed at. It starts on the `resting` layer (the employer). The size tag shows only while a layer is pointed at. A layer's logo rests in grey, fills with its colour from the edge the pointer came in by, and keeps it while the frame is on it (`duration-panel`). A layer need not be a link or have a logo. Used for the introduction: a few names, never a list. Those names are at the sentence's own weight, in `text-foreground` with an underline, because each has something behind it (a card on hover, a page on click).
- **A layer can preview itself in a Peek Card.** The three names in the introduction share one `PeekGroup`, so the card swings from one to the next: the employer shows its OG image (`ImagePeek`), sports a hand of outlined cut-out stickers and photography a hand of photo tiles (`FanPeek`, which draws no card surface). The pictures are in colour, since they only exist on hover. Sports reads its stickers from `public/images/fans/sports` (up to five, in file-name order). Photography shows five picked photographs (`PREVIEW` in `profile.tsx`) and links to `/photography`. Mouse and keyboard only: a tap follows the link.
- **Photographs go through `pnpm photos`** (`scripts/photos.mjs`). Originals go in `photos/photography` at the root, which is not served and not committed. The script turns each upright, cuts black bars off story exports, scales it to fit 1600px, writes it to `public/images/photography`, and lists every picture with its size in `src/data/photography.json`. `/photography` lays that list out as a masonry wall with CSS columns (two, three from `md`). The wall is the one place photographs are always in colour and have rounded corners (`rounded-xl`): they are the subject there, not decoration. Each is cropped about its middle to one of three shapes (3:2, 1:1, 4:5) so the wall reads as a set, and the order is stepped through by a fixed stride so pictures taken together land apart. A photograph saved on its side is turned by name in the script's `TURN` list. Run the script after adding or removing a photograph; never put originals in `public`.
- **The role line turns** (`RoleTicker`, `src/components/home/role-ticker.tsx`): small, over the name on the banner's foot (avatar, role and name, then the links at the far end of the same row; on a phone the links take a line of their own). One slot, with no lead-in, that changes every 2.6s through the roles in `ROLES` (`profile.tsx`), the two that are the job first. The old one leaves upwards and the new one comes up from below, both through a blur (420ms, ease-out), and the slot's width follows the words. It waits while pointed at or while the tab is hidden; a screen reader gets the whole list once.
- **The introduction is two tones**: the sentence in `text-muted-foreground`, and the phrases worth reading first (what the work is, the employer, the names) in `text-foreground`. The opening line ("I design and build websites, apps, and tools.") stands alone, a short gap above the rest.
- **The profile is set in PortfolioSans** (`font-portfolio`, on the section), except the name and handle, which keep Instrument Serif; controls and labels keep their own mono. Until the font is loaded, `font-portfolio` falls back to Geist.
- **A photograph opens in a viewer** (`PhotoWall`, `src/components/photography/photo-wall.tsx`): pressing one shows it whole and uncropped, with previous and next (buttons, arrow keys, or a drag), a count, and Escape or a press outside to close. It grows out of its tile and goes back into it with a shared layout (`layoutId`); a turn to the next photograph is a slide, not a second flight. The tiles are plain: a stand-in laid over the tile is the other end of the shared layout, mounted only for that move, and the picture inside travels in its own shape so it is never stretched. Rounded here too: 12px on the wall, 16px open.
- **A card that leads somewhere is one click target.** The title is the link, stretched over the card; other controls in the card sit above it (`relative z-10`).
- **The contribution graph is the one place hatching carries data.** Activity reads as denser pencil hatching (or, in Counts, the number on a tint), never as a colour ramp. Its tile, hatch and wave styles are the `graph-*` classes at the end of `globals.css`. Hovering lifts a tile and its neighbours; switching mode sends one wave across the grid. Both are skipped under reduced motion.
- **The Insights chart is drawn in colour, and it is the only data that is.** Each series is one colour, taken from the petal: its sky blue for views (`chart-views`) and its leaf green for visitors (`chart-visitors`), both in `globals.css` and deepened on the light sheet. The colour is on the line, faded out under it, and on the figure above it. A series is never a mix of hues. The dash still tells the two apart without colour, and a chart always comes with a legend, a hover readout and a visually hidden table. A new chart elsewhere stays monochrome (solid `foreground`, dashed `muted-foreground`) unless it is given tokens of its own here.
- **The Insights panel has test data** (`src/components/home/insights-fixtures.ts`): in development a switch at the foot of the screen, or `?data=worst | empty | one | huge`, feeds it a viral day, a dead week, the first day of counting, or ten years by the month. Run through them after changing the panel.
- Adjacent tooltips open instantly after the first. `Button` and `TextLink` play a soft tick on mouse hover; it comes from one document-level listener (`HoverSound`) keyed on `data-hover-sound`, so never attach per-element sound handlers.
- **Interface sounds come from one listener** (`SoundEffects` in `src/components/ui/sound.tsx`, mounted in the root layout; the Kobra registry's synthesised cues on `@web-kits/audio`). It hears every press on the document and picks the cue from the element: a button or link taps, `aria-pressed` toggles on or off, a `data-slot` ending in `-trigger` with `aria-expanded` opens or closes, one ending in `-item` selects. Name a cue with `data-sound` (`select` on `Segmented` and `Tabs`, `copy` on copy buttons, `command` in the command menu, `swoosh` on the quote's "Another") and silence a control that plays its own clip with `data-sound="none"` (the avatar toggle). The theme toggle names `toggleOn` going to light and `toggleOff` going to dark. A cue no press explains goes through `playSound(name)` from the same file: the command menu plays `open` and `close` that way, so Cmd K and Escape sound the same as the button. Never call the audio library from a component. The first press on a page is silent: the browser only lets audio start then.
- **One switch mutes everything** (`SoundSwitch` in the navbar, stored in `localStorage["kobra-sound-muted"]`): the cues, the hover tick, and every clip played through `useSound`. New audio must check `isSoundMuted()` (`src/hooks/use-sound.ts`).
- **The waterfall plays only while a mouse is over the banner** (`WaterfallSound`, `src/components/ambient-sound.tsx`): it fades in on enter and out on leave, and stays quiet when sound is muted or the Spotify preview is playing. Nothing on the site plays without the visitor doing something.
- **The Kobra file is vendored, with two changes to keep:** it does not render the library's `SoundProvider` (it uses React 19's context syntax and crashes the page on React 18), so `play()` reads the mute and volume itself; and three loops are written with `Array.from`/`forEach` for the TypeScript target. Re-apply both after re-running `npx shadcn add @kobra/sound`, and revert what the CLI appends to `globals.css`.

## What the linter does not cover

`src/vendor/transitions-ui-generation` is the wireframe-drawing runtime from transitions.dev, vendored unmodified (see its README and licence); its colours are set in `globals.css`. `src/components/ui` and `src/components/magicui` hold the two vendored primitives still in use (`sonner.tsx`, `company-logo.tsx`), which follow the tokens through CSS variables. `src/components/stageshow/kit` is the vendored Stageshow kit (MIT), used for the animated cursor walkthrough on `/split` and for the Tactile Button's figure on the home page (`craft-page/tactile-button-preview.tsx`, a live walkthrough in place of a recorded clip); `src/components/split-tool/split-demo.css` maps its tokens onto ours, so restyle it there and never edit the kit. `src/components/craft` holds the standalone demo components shown on `/craft` and the code snippets visitors copy, so those keep their own styling; the `/craft` page around them is linted like everything else. To add a demo, put the component in `src/components/craft` and add an entry to `src/components/craft-page/catalog.tsx`. A craft made of several files (Dia Footer, Dither Footer) is listed in `snippets.ts` as those files joined, so regenerate that listing when one of them changes. All exclusions are listed, with reasons, in `design-system.config.mjs`.
