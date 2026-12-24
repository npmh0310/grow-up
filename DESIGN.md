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
    fontFamily: "Nunito, system-ui, sans-serif"
    fontSize: "24px"
    fontWeight: 500
    lineHeight: 1.25
    letterSpacing: "-0.01em"
  headline-mobile:
    fontFamily: "Nunito, system-ui, sans-serif"
    fontSize: "21px"
    fontWeight: 500
    lineHeight: 1.25
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Nunito, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 500
    lineHeight: 1.25
  body:
    fontFamily: "Nunito, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Nunito, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 500
    lineHeight: 1.2
  caption:
    fontFamily: "Nunito, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.5
  navigation-label:
    fontFamily: "Nunito, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 400
    lineHeight: 1.15
  home-quote:
    fontFamily: "Nunito, system-ui, sans-serif"
    fontSize: "21px"
    fontWeight: 500
    lineHeight: 1.55
  home-stage:
    fontFamily: "Nunito, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 500
    lineHeight: 1.5
  home-quote-mobile:
    fontFamily: "Nunito, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 500
    lineHeight: 1.55
  home-next-heading:
    fontFamily: "Nunito, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 500
    lineHeight: 1.4
  home-support-heading:
    fontFamily: "Nunito, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 600
  annual-title:
    fontFamily: "Nunito, system-ui, sans-serif"
    fontSize: "21px"
    fontWeight: 500
    lineHeight: 1.5
  life-invitation:
    fontFamily: "Nunito, system-ui, sans-serif"
    fontSize: "21px"
    fontWeight: 500
    lineHeight: 1.6
  planning-title-mobile:
    fontFamily: "Nunito, system-ui, sans-serif"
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

Grow Up keeps its established forest green, warm light canvas and Nunito typography. It is a compact Vietnamese personal dashboard: clear actions, quiet supporting text and generous separation between practical groups. The existing SVG logo remains the identity asset.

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

**Display / Body Font:** Nunito, followed by system-ui and sans-serif; loaded by `next/font` with Vietnamese and Latin subsets and a variable weight. Rounded to match the mascot. Small sizes are 12, 13 and 14px.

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

Phone first (390px). Every screen opens with the same `PageHeader` band: title 25px/600, one muted line, then an optional week strip (`WeekStrip`, with arrows through `WeekStepper`) and hatched bar with its count in a small pill (`HeaderProgress`; up to ten items show one piece each). On phones the band fills the top behind the avatar and the page rises over it with 28px round shoulders; from 768px it is a rounded block. A child screen has a back button above the title. Lists use the shared rows in `src/components/ui/Rows.module.css`: `Section`, `Tick`, `HabitRow` (52px), `TaskRow` (44px, important ones have an orange ring with a small star; importance is set in the task sheet), `GoalPill` (44px, its own hatched progress bar). Goal pages put their options menu in the header. Floating pill tab bar, 64px, icons only (labels stay for screen readers). Rows are separated by space: no boxes, no hairlines. A count or "see all" goes beside the section heading. Reminders sit where the action belongs, never in a block of their own. From 1024px a 208px sidebar replaces the tab bar and screens may use two columns.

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

Tab bar: Trang chủ, Hôm nay, Thêm, Năm nay, 100 điều. The current tab has an orange disc behind its icon. The add button keeps the mascot art and opens the single add form. The avatar opens "Cá nhân" (`ProfileSheet`), a bottom sheet of grouped settings-style rows: weekly review, feedback, theme, data. Phone sheets have a grabber and close when pulled down.

### Sheets and feedback

One app-wide sheet (`src/components/sheets/SheetHost.tsx`), opened with `openSheet`. One toast, styled like an iPhone notification: frosted white, app icon, slides in at the top, swipe up to close, gone after 7 seconds; deletions and ticks offer "Hoàn tác".

### Colour wash

Headers use one flat picture, `public/brand/header-summit.webp` (a mountain with a flag and a dotted trail of milestones, made with Codex image generation; the flag sits between the title and the avatar, the rest is quiet teal behind the text), under `--header-shade`, which darkens it in the dark theme. `--wash-page` puts peach, mint and coral behind every page. No grain.

### Forms and errors

Errors show only as a toast (`fail` in the store); the first wrong field turns red and gets the focus, its message stays for screen readers. Never print error text under a field. A new item starts from one round input. Days are picked in `DayPicker` (seven round days, the month title opens the calendar), either-or choices use `segments`.

### Dark theme

Soft, not black: teal-grey surfaces and muted pastels. All values are tokens under `:root[data-theme="dark"]` in `globals.css`; components never hard-code a surface or text colour. Sáng, Tối or Theo máy (default) is chosen in the avatar menu and kept on the device (`src/lib/theme.ts`).

### Icons

Thin lucide line icons, stroke 1.7, on flat pastel tiles; habits go through `ItemIcon`. No glossy 3D icons, glowing scenes or picture headers: tried on 24/12/2026 and rejected as looking AI-made. Row titles are weight 500 to 600, headings 15px on Home.

### Mascot

Ginger appears on the avatar, empty states and completion only (`Illustration`), never inside lists.

## Do's and Don'ts

### Do:
- **Do** preserve the existing logo, forest green and Nunito typography.
- **Do** keep active navigation visible with pale desktop selection and a solid forest mobile icon background.
- **Do** retain visible keyboard focus, accessible labels, reduced motion and mobile safe-area clearance.
- **Do** use real source links and explicit demo or fallback labels where the current components provide them.

### Don't:
- **Don't** replace the approved compact type with a new display face or oversized scale.
- **Don't** use shadows on every content card; retain the flat tonal surfaces.
- **Don't** present demo goal progress, quick capture or account states as persisted user data.
