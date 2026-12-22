---
name: "Grow Up"
description: "Compact personal goals and daily progress in forest green."
colors:
  canvas: "#fafaf7"
  surface: "#ffffff"
  surface-muted: "#f0f1eb"
  text: "#242820"
  text-muted: "#62675e"
  accent: "#243d28"
  accent-hover: "#192e1d"
  accent-soft: "#edf1e9"
  on-accent: "#ffffff"
  border: "#e3e5de"
  border-strong: "#858b7e"
  hover: "rgba(36, 40, 32, 0.045)"
  danger: "#b42318"
  danger-hover: "#931c13"
  danger-soft: "#fdeceb"
  warning: "#8a5a00"
  warning-soft: "#fdf3dc"
  success: "#1e7a46"
  success-soft: "#e7f4ec"
typography:
  headline:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "24px"
    fontWeight: 500
    lineHeight: 1.25
    letterSpacing: "-0.01em"
  headline-mobile:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "21px"
    fontWeight: 500
    lineHeight: 1.25
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 500
    lineHeight: 1.25
  body:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 500
    lineHeight: 1.2
  caption:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.5
  navigation-label:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 400
    lineHeight: 1.15
  home-quote:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "21px"
    fontWeight: 500
    lineHeight: 1.55
  home-stage:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 500
    lineHeight: 1.5
  home-quote-mobile:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 500
    lineHeight: 1.55
  home-next-heading:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 500
    lineHeight: 1.4
  home-support-heading:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 600
  annual-title:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "21px"
    fontWeight: 500
    lineHeight: 1.5
  life-invitation:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "21px"
    fontWeight: 500
    lineHeight: 1.6
  planning-title-mobile:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 500
rounded:
  control: "6px"
  panel: "10px"
  frame: "14px"
  pill: "999px"
  dock: "22px"
  capture: "12px"
spacing:
  "1": "4px"
  "2": "8px"
  "3": "12px"
  "4": "16px"
  "5": "24px"
  "6": "32px"
  "7": "48px"
  "8": "64px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "0 16px"
    height: "44px"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "0 16px"
    height: "44px"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.text}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "0 16px"
    height: "44px"
  button-danger:
    backgroundColor: "{colors.danger}"
    textColor: "{colors.on-accent}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "0 16px"
    height: "44px"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "0 16px"
    height: "44px"
  badge-accent:
    backgroundColor: "{colors.accent-soft}"
    textColor: "{colors.accent-hover}"
    rounded: "{rounded.pill}"
    padding: "2px 10px"
    height: "24px"
  home-journey:
    backgroundColor: "{colors.accent-soft}"
    textColor: "{colors.text}"
    padding: "32px"
  home-journey-action:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "0 16px"
    height: "44px"
  home-quote:
    textColor: "{colors.accent}"
    typography: "{typography.home-quote}"
    padding: "8px 0 16px"
  mobile-dock:
    backgroundColor: "{colors.surface}"
    height: "72px"
---

# Design System: Grow Up

## Overview

**Creative North Star: "Cùng tiến lên mỗi ngày"**

Grow Up keeps its established forest green, warm light canvas and Be Vietnam Pro typography. It is a compact Vietnamese personal dashboard: clear actions, quiet supporting text and generous separation between practical groups. The existing SVG logo remains the identity asset.

Home is a familiar daily overview: visible greeting, Vietnam-calendar date and pending-task link; a prominent forest-green quote banner; one white current-stage panel with its next action; an open annual-goal list; and daily habits. Approved minimalist section illustrations remain shared by role, never by goal topic. The mobile dock keeps its five visible actions and avatar menu.

**Key Characteristics:**
- Forest green actions and warm neutral surfaces.
- Compact Vietnamese typography with clear diacritics.
- Flat content groups with selective navigation lift.

## Colors

Forest green anchors the actions; warm white and quiet gray-green layers keep dense information readable. The frontmatter preserves the canonical CSS values. Global custom properties in `src/app/globals.css` are authoritative. Home uses these shared tokens directly; the former feature-card, quote-card and habit-tile local colors are retired.

### Primary

- **Forest accent:** primary actions, active navigation, energy text, goal links and measured results.
- **On-accent:** primary-action labels and selected mobile navigation icons.
- **Deep forest hover:** primary hover and accent badge ink.
- **Soft forest:** selected navigation, accent badges, quiet hover feedback, the Home working band and result-entry forms outside that band.
### Neutral

- **Warm canvas:** the application background and desktop shell.
- **White surface:** controls, overlays and mobile dock.
- **Muted surface:** quiet supporting planes and shared progress tracks.
- **Text and muted text:** primary information and secondary descriptions.
- **Border and strong border:** content dividers and interactive field edges.
- **Danger, warning and success:** semantic feedback, paired with their existing soft surfaces; danger also has its own hover state.

**The Existing Green Rule.** Use the incumbent accent and its existing hover and soft states for primary actions and selection.

## Typography

**Display / Body Font:** Be Vietnam Pro, followed by system-ui and sans-serif; loaded by `next/font` with Vietnamese and Latin subsets and weights 400, 500 and 600.

**Label/Mono Font:** ordinary labels use the same sans family. The existing mono stack is ui-monospace, "JetBrains Mono", SFMono-Regular, Menlo, monospace; it is not the dashboard heading face.

**Character:** compact and direct, with Vietnamese diacritics kept within one face. Body numerals are tabular. There is no oversized display role.

### Hierarchy

- **Headline:** page titles use the headline token; mobile page titles step to the existing extra-large size (21px).
- **Title:** section headings use the title role; the energy quote uses its 18px/1.6, weight-500 home-quote role (16px on mobile). Home support headings use 16px, weight 600.
- **Home stage:** 21px, weight 500, line height 1.4 on desktop and mobile. The next-action heading uses 18px/1.4, weight 500. Home measured result numerals use 21px; annual-result numerals retain 24px.
- **Planning titles:** annual titles use 21px/1.5 and the Life invitation uses 21px/1.6, both weight 500. Below 768px both step to an intentional compact 18px size while retaining their own line heights.
- **Body:** standard reading uses the body role; descriptions and controls frequently use the small size (13px).
- **Label:** medium weight controls; captions and progress details use the extra-small size (12px).
- **Mobile adaptations:** dock labels (11px); inputs become 16px to avoid mobile zoom. These are observed local sizes, not a new global ramp.

**The Compact Type Rule.** Keep the existing compact hierarchy; do not inflate navigation or supporting text into display typography.

## Layout

Desktop uses a fixed sidebar (208px), sticky topbar (52px) and content maximum (1120px) with 32px horizontal gutters. Below 1024px the sidebar gives way to the avatar menu and 24px gutters. Below 768px the topbar is 48px high, gutters are 16px and the fixed bottom dock takes over. Content padding includes the dock height, an additional 32px and the bottom safe area.

Home is centered within1040px. A greeting/date/pending-task header precedes a full-width quote banner. Below, the dashboard is a1.25:0.9 grid with32px gaps and a260px minimum annual-goal column. The current-stage section contains one white bordered panel; the annual-goal list remains open beside it. Habits span the full width below and use auto-fit columns of at least220px, with12px/32px row/column gaps. Below768px, sections stack as journey, year goals and habits, with24px gaps and single-column habits. The visible date derives from the shared Vietnam day; pending count derives from unfinished tasks, not habits or invented activity.

Annual goals use a flat 1040px maximum region. Each goal separates recorded outcome from current stage/next action in a 1:1.2 grid with a 48px gap; mobile stacks it with 24px. The Life form uses two columns within 800px and stacks on mobile. These are surface compositions inside the shared shell; reuse the existing spacing scale.

## Elevation & Depth

Content is flat by default: solid fills, tonal contrast and fine borders establish groups. Overlays use the global overlay shadow; the inset mobile dock carries a softer green-tinted shadow. Keyboard focus remains explicit. Transitions generally use the global duration (150ms); reduced-motion media rules suppress animation and transitions.

### Shadow Vocabulary

- **Overlay:** `0 8px 28px rgba(36, 40, 32, 0.10)`.
- **Mobile dock:** `0 8px 32px rgba(36, 61, 40, 0.13)`.

**The Selective Lift Rule.** Reserve structural shadows for overlays and the floating mobile dock.

## Shapes

Shared controls retain the established radius scale. Home uses two14px silhouettes only: the filled quote banner and one bordered white journey panel. Annual goals and habits stay open, not individual cards. The energy illustration sits on a pale circular stage112px desktop/80px phone to retain contrast on forest green. No shadows or gradients are added. Result-entry forms retain their existing10px soft surface.

The white mobile dock floats 12px from both sides and 12px above the bottom safe area, with 22px corners. The center capture tile is 40px by 30px with a 12px radius, a pale green background and no border, shadow or top offset. Ordinary icon backings are 34px by 30px with a 10px radius. All labels occupy a consistent 26px-high area with 1.15 line height, centered and able to wrap to two lines; icon-to-label spacing is 4px.

## Components

### Buttons

Compact, medium weight controls use a 44px minimum height, 16px horizontal padding and the control radius. Primary and danger variants use white labels; secondary uses the strong border; ghost uses a transparent fill. Hover changes the relevant surface, focus uses the global two-layer ring, and active moves down 1px. Desktop small buttons are 36px high, growing to 44px on mobile. Disabled controls keep readable muted labels without reducing label opacity.

### Chips

Status badges are informational: 24px minimum height, 2px by 10px padding and pill corners. Neutral, accent, success, warning and danger each pair their existing ink and surface. Long labels wrap instead of overflowing.

### Cards / Containers

Home's quote banner is the single dominant colored region. Its copy is21px/1.55 white,18px on phones; source links use white at80% opacity and a white keyboard focus outline. Desktop padding is28px32px; mobile24px. The journey panel uses a1px shared border, white surface and24px inset (20px mobile). Stage heading18px, parent link12px, actual progress and next action stay together. A fine internal rule separates the next step. Annual-goal rows remain unboxed, with a book-count bar only when the measured annual result has one unit; running's distance+pace result is not converted into a misleading percentage. Supporting section headings are16px/600. Avoid returning to the rejected two-column pale working band or outlining every item.

### Inputs / Fields

White controls use a 44px minimum height, strong 1px border and control radius. Hover strengthens the border to text color; focus uses accent border and a 1px accent ring. Invalid fields use danger border and ring; disabled fields use muted surface and text. Labels, hints and errors remain separate and legible.

### Navigation

Desktop sidebar rows have 40px minimum height, 8px corners, compact text and 16px icons. Current rows use soft green, forest text and medium weight. The avatar next to the notification bell opens the right-hand navigation and account sheet on every screen size. There is no hamburger or bottom Menu position. The desktop Thêm việc action links directly to the Today add form; workshop preview routes remain in collapsed navigation groups.

Mobile uses five equal direct actions: Trang chủ (`/`) / Hôm nay (`/preview/today`) / Thêm việc (`/preview/today#new-task`) / Năm nay (`/preview/year`) / Cuộc đời (`/preview/life`). The white dock is 72px tall and positioned above the bottom safe area. Labels remain visible; selected items show a solid forest green icon backing, white icon and semibold forest label. The pale green center plus opens the task form directly; hover lifts it 1px and active/open moves it down 1px. Icon states transition over 180ms. Active state follows the route; on Hôm nay, `#new-task` selects Thêm việc instead. Keep its focus outline and two-line label area.

### Home Energy, Priority and Results

`DailyQuote` is the first content module after the greeting/date header. It uses the forest banner and existing energy illustration; citation and fallback remain visible. The asynchronous reviewed source, Vietnam-day rotation, cache and timeout fallback are unchanged.

The current journey panel includes the shared short-plan illustration at80px, its stage title and annual-parent link, actual result, next task and primary action. Running opens inline result entry; reading links to its unfinished step. Annual goals remain visible in their own open list, with explicit priority controls; the chosen stage and illustration semantics remain stable. Habits sit in their own full-width section rather than being merged into the goal panel.

`ResultEntry` opens inline from Home, Year or completion of the sample running/reading tasks. Its first field receives focus; save or “Để sau” closes it and restores focus to a matching result trigger, or Today’s stable completed-summary control. Skipping changes no measured result. Run distance must be greater than 0 and at most 1000km, with validated minutes:seconds pace. The latest distance/pace is separate from the best continuous distance used for stage progress; distances are never summed. Reading accepts integer pages 0–240. Annual books begin at 3/12; explicit completion at page 240 changes this to 4/12, and subsequent saves update the same sample book rather than adding more books.

### Shared Minimal Illustrations

The reusable set lives at `/art/shared/{name}-v1.webp`: `energy`, `daily`, `short`, `year`, `life`, `empty`. Built-in image_gen created all six, with native transparency and a restrained forest-green/pale-sage/ivory palette. Forms are simple paper layers and fine lines, not detailed 3D objects or colored topic illustrations. Do not generate or assign a distinct picture for running, reading or another user goal.

Use `Illustration` from `src/components/ui/Illustration.tsx`. Its `name` is a typed role; `size` defaults to96px, `className` allows placement and `eager` is for first-viewport art. It renders `next/image` with fixed3:2 proportions, responsive clipping to its container and decorative empty alt text. Keep functional controls in the existing Lucide set. No image-generation service runs in the browser.

Home uses `energy` for the daily quote, `short` for any selected current stage and `year` once in the annual-goal heading. The next action stays inside its journey panel without another illustration. PageHeader accepts an optional `illustration` role: Today uses `daily`, Year uses `year`, Life uses `life`. Do not repeat artwork per annual-goal row. EmptyState defaults to `empty`, remains unboxed and still accepts an explicit icon override. Life uses that shared empty state. The component gallery includes all six role examples above the controls.

Source PNGs and exact generation prompts are retained in `output/imagegen/shared/`; the six public WebPs total77272bytes. Previous shoe/book generations remain archived but are no longer shipped. The complete set is visible in `/preview/components`.

### Today and Shared Session State

Today presents unfinished focus work, due habits, other unfinished work, collapsed completed work and the add form. Linked task rows include their annual-goal context. Completion offers optional measurement for the sample running/reading tasks. Existing detail dialogs, focus limits, validation and preview loading/error/empty/long states remain; preview controls sit under a collapsed details element.

Daily walking and reading for 30 minutes appear every day; journaling appears Monday, Wednesday and Friday. The root `DailyActivityProvider` shares task/habit ticks, measurements and the chosen priority between Home, Today and Year. Request-time Vietnam date initializes the session; at Vietnam midnight only ticks reset and the due-habit schedule updates, while recorded measurements and priority remain. Reload resets the sample state. There is no backend, persisted history or connected AI plan generation; the interface labels the plan and measurements as sample data.

### Annual Direction and Lifetime Experiences

Both planning routes retain compact type, the forest palette and shared fields, buttons and checkboxes. Year has no intro banner: each goal shows its recorded outcome, measured current stage and next unfinished linked task, plus controls to update results or prioritize its Home journey. The year follows the Vietnam calendar. Task completion remains distinct from measured outcome.

Life begins with one invitation and a field/action form. Open wishes precede a completed group; rows have fine bottom dividers, a shared checkbox and a delete icon button. Additions accept 2–160 trimmed characters, show inline errors and announce results. Deletion returns focus to the input and offers undo for the most recently deleted item in its original position. The explicit demo warning says items exist only on the current page and disappear when leaving or reloading. The 100-experience idea is encouragement, not a cap. No new theme or component scale is introduced.

## Do's and Don'ts

### Do:
- **Do** preserve the existing logo, forest green and Be Vietnam Pro typography.
- **Do** keep active navigation visible with pale desktop selection and a solid forest mobile icon background.
- **Do** retain visible keyboard focus, accessible labels, reduced motion and mobile safe-area clearance.
- **Do** use real source links and explicit demo or fallback labels where the current components provide them.

### Don't:
- **Don't** replace the approved compact type with a new display face or oversized scale.
- **Don't** use shadows on every content card; retain the flat tonal surfaces.
- **Don't** present demo goal progress, quick capture or account states as persisted user data.
