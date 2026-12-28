---
name: ReactiveBlockBuilder
description: Themeable character sheets with ruled lines and clear numbers, and quiet tools around them. Sheet values are a sample theme.
colors:
  ledger-brass: '#ddbd8c'
  deep-brass: '#7d5a34'
  worn-brass: '#9c8668'
  focus-bronze: '#987451'
  marker-ochre: '#b48348'
  ink: '#312d2a'
  umber: '#5e4e3f'
  faded-umber: '#756b61'
  faded-ink: '#7c7165'
  desk: '#f1efea'
  panel: '#fdfbf9'
  sunken: '#eae4db'
  hover-sand: '#eee1cc'
  page: '#fdfaf4'
  card: '#fffaf1'
  hairline: '#dedad4'
  control-line: '#d4c7b7'
  card-line: '#cab89d'
  ruled-line: '#c3ad8f'
  brick: '#a74335'
  brick-wash: '#fff5f3'
  brick-line: '#e5c8c0'
  error-red: '#bb3434'
typography:
  roll-total:
    fontSize: '1.9rem'
    fontWeight: 800
    lineHeight: 1.15
  sheet-title:
    fontFamily: 'Inter, system-ui, -apple-system, sans-serif'
    fontSize: '1.45rem'
    fontWeight: 750
    letterSpacing: '0.08em'
  sheet-number:
    fontSize: '1.4rem'
    fontWeight: 750
  sheet-body:
    fontFamily: 'Inter, system-ui, -apple-system, sans-serif'
    fontSize: '0.85rem'
  sheet-heading:
    fontSize: '0.78rem'
    fontWeight: 750
    letterSpacing: '0.14em'
  sheet-label:
    fontSize: '0.68rem'
    fontWeight: 700
    letterSpacing: '0.12em'
  ui-l:
    fontSize: '1.05rem'
  ui-m:
    fontSize: '0.82rem'
  ui-s:
    fontSize: '0.75rem'
  ui-xs:
    fontSize: '0.7rem'
    fontWeight: 800
    letterSpacing: '0.09em'
  mono:
    fontFamily: "ui-monospace, 'Cascadia Code', Consolas, monospace"
    fontSize: '0.75rem'
rounded:
  s: '4px'
  m: '8px'
  l: '12px'
  xl: '16px'
  pill: '999px'
components:
  button:
    backgroundColor: '{colors.panel}'
    textColor: '{colors.umber}'
    typography: '{typography.ui-s}'
    rounded: '{rounded.m}'
    padding: '8px 11px'
  button-primary:
    backgroundColor: '{colors.ledger-brass}'
    textColor: '{colors.ink}'
    typography: '{typography.ui-s}'
    rounded: '{rounded.m}'
    padding: '8px 11px'
  button-danger:
    backgroundColor: '{colors.brick-wash}'
    textColor: '{colors.brick}'
    typography: '{typography.ui-s}'
    rounded: '{rounded.m}'
    padding: '8px 11px'
  input:
    backgroundColor: '{colors.panel}'
    textColor: '{colors.ink}'
    rounded: '{rounded.m}'
    padding: '8px'
  switch:
    backgroundColor: '{colors.sunken}'
    rounded: '{rounded.m}'
    padding: '3px'
  switch-active:
    backgroundColor: '{colors.ledger-brass}'
    textColor: '{colors.ink}'
  inset-form:
    backgroundColor: '{colors.sunken}'
    rounded: '{rounded.l}'
    padding: '16px'
  stat-card:
    backgroundColor: '{colors.card}'
    rounded: '{rounded.l}'
    padding: '18px 8px'
  element-block:
    backgroundColor: '{colors.card}'
    rounded: '{rounded.l}'
    padding: '12px'
  roll-popover:
    backgroundColor: '{colors.deep-brass}'
    textColor: '{colors.card}'
    rounded: '{rounded.m}'
    padding: '12px 14px 14px'
---

# Design System: ReactiveBlockBuilder

## Overview

**Creative North Star: "The Adventurer's Ledger"**

A well-kept record book: ruled lines, clear numbers and a place for everything. That describes how a sheet is organized, not its colors. The sheet is the star. The tools around it are compact and quiet, and they step back completely in Play mode.

There are two layers, each with its own tokens. The **editor UI** (`--ui-*`) covers sidebars, editor tools and their dialogs, and takes its look from the host app. The **sheet** (`--sheet-*`) covers blocks and everything opened from them, and its look belongs entirely to the user. **We design the editor UI; users design their sheets.** All of a sheet's CSS can be edited or replaced, so it can be parchment, neon Cyberpunk or anything else. We provide a sample theme, built on `--sheet-*` variables because they make theming easier and more consistent. Using them is optional: dialogs opened from the sheet use the host's `--ui-*` values for any that are missing. Nothing in this file is a requirement for a user's sheet. Sheet values and rules here describe that sample. Editor values are the demo's defaults, which each host replaces.

The editor UI and the sample theme reject two looks. They are not a generic SaaS app, with interchangeable dashboard cards and no character. They are not a dense spreadsheet, with tiny cells, grid lines everywhere and no hierarchy. Neither is about hue, and neither limits what users make.

**Key Characteristics:**

- Hosts color the editor and users style the sheet; warm neutrals and brass are only our defaults
- Numbers are the largest and heaviest text on a card
- Small, spaced capitals name sections and stats
- Thin borders and ruled lines organize the page
- Compact editor controls around a roomier sheet

## Colors

The default palette is warm paper and brown ink, with brass as the only accent. The names below describe these default values. The host sets the `--ui-*` values. The `--sheet-*` variables are the sample theme's own, and a user's theme may change or drop them.

### Primary

- **Ledger Brass** (#ddbd8c): the accent, for primary buttons, the active switch option and checked editor checkboxes. `--ui-accent`, `--sheet-accent`.
- **Deep Brass** (#7d5a34): accent text and icons, sheet section headings, rollable values, and the roll result background. `--ui-text-accent`, `--sheet-accent-strong`.
- **Worn Brass** (#9c8668): checked sheet checkmarks, dashed placeholders and dotted underlines. `--sheet-accent-soft`.
- **Focus Bronze** (#987451): focus outlines in both layers. `--ui-focus`, `--sheet-focus`.
- **Marker Ochre** (#b48348): highlights the selected or hovered block. `--ui-highlight`.

### Neutral

- **Ink** (#312d2a): main text in both layers. `--ui-text`, `--sheet-text`.
- **Umber** (#5e4e3f): control text and labels. `--ui-text-muted`, `--sheet-text-control`.
- **Faded Umber** (#756b61): hints and secondary text in the editor. `--ui-text-faint`.
- **Faded Ink** (#7c7165): subtitles, notes and empty states on the sheet. `--sheet-text-muted`.
- **Desk** (#f1efea): the background behind the sheet. `--ui-bg`.
- **Panel** (#fdfbf9): sidebars, dialogs, menus and controls. `--ui-bg-panel`.
- **Sunken** (#eae4db): switch tracks, recessed rows and inset forms. `--ui-bg-sunken`, `--sheet-surface-sunken`.
- **Hover Sand** (#eee1cc): hovered rows and highlighted menu options. `--ui-bg-hover`.
- **Page** (#fdfaf4): the sheet itself. `--sheet-bg`.
- **Card** (#fffaf1): cards on the sheet. `--sheet-surface`.
- **Hairline** (#dedad4) and **Control Line** (#d4c7b7): dividers, and control borders. `--ui-border`, `--ui-border-control`.
- **Card Line** (#cab89d) and **Ruled Line** (#c3ad8f): card borders, and the lines under headings and rows. `--sheet-border`, `--sheet-border-divider`.

### Status

- **Brick** (#a74335), on **Brick Wash** (#fff5f3) with **Brick Line** (#e5c8c0): destructive actions in the editor. `--ui-danger`, `--ui-danger-bg`, `--ui-danger-border`.
- **Error Red** (#bb3434): formula errors and destructive actions on the sheet. `--sheet-error`.

### Named Rules

**The User's Sheet Rule.** The sheet's look is 100% the user's. Put its styling in the editable theme CSS, never in component styles that a user can't change. Every `--sheet-*` variable is optional: where a component reads one, give it a fallback to the host's `--ui-*` value, as `Dialog.svelte` does.

**The Two Books Rule.** Editor UI uses `--ui-*`. The sample theme uses `--sheet-*`. Inside a dialog opened from the sheet, the `--ui-*` colors and radii are remapped to the sheet's where its theme defines them, so shared components fit in without changes.

**The Armed Red Rule.** Red means an action will destroy something or a formula has failed. A delete icon stays neutral, even on hover, until its first click arms it.

## Typography

**Body Font:** Inter, with system-ui, -apple-system and sans-serif as fallbacks
**Mono Font:** ui-monospace, with Cascadia Code and Consolas as fallbacks

One sans family throughout. Weight, spacing and capitals create the hierarchy more than size does. Monospace is for formulas and roll breakdowns.

### Hierarchy

- **Roll total** (800, 1.9rem, line height 1.15): the result of a roll, the largest text in the system.
- **Sheet title** (750, 1.45rem, 0.08em tracking): the character's name.
- **Sheet number** (750, 1.4rem): the main value on a stat card.
- **Sheet body** (0.85rem): row labels, values and notes. Values are bold.
- **Sheet heading** (750, 0.78rem, 0.14em tracking, capitals): section names, in Deep Brass over a ruled line.
- **Sheet label** (bold, 0.68rem, 0.12em tracking): the name of a stat.
- **Editor large** (1.05rem): `--ui-font-size-l`, for dialog titles.
- **Editor medium** (0.82rem): `--ui-font-size-m`, for longer text and text areas.
- **Editor small** (0.75rem): `--ui-font-size-s`, the default for buttons, fields and hints.
- **Editor extra small** (0.7rem): `--ui-font-size-xs`, for panel headings (800, 0.09em tracking, capitals) and badges.

### Named Rules

**The Four Sizes Rule.** Editor text uses the four `--ui-font-size-*` tokens. Only symbols, such as block palette icons, may set their own size. The sample theme writes its sizes directly.

**The Steady Numbers Rule.** Values in rows and roll results use tabular figures, so they line up and don't shift as they change.

## Layout

The editor places the sheet between a block palette and a properties panel. Sidebars are padded 22px by 16px, and the palette is a two-column grid with 8px gaps.

The sheet has a 28px margin, reduced to 15px when it is 480px wide or less. Stat cards sit in six columns, three at 760px and two at 480px. Other lists fill the available width with columns at least 120 to 230px wide.

Spacing has no tokens yet. Gaps of 8, 10 and 12px are the most common, with 24px between columns and 24 to 26px between sheet sections. Reuse these values rather than adding new ones.

### Named Rules

**The Sheet's Own Width Rule.** The sample theme responds to the sheet's width, through `@container rbb-sheet`, and not to the window. Only the editor around the sheet uses `@media`.

## Elevation & Depth

Surfaces at rest are flat, separated by thin borders and small changes of tone. Shadows mostly belong to things that float. In the editor they are tinted with `--ui-shadow` (#332c24 by default).

### Shadow Vocabulary

- **Sheet** (`0 10px 30px`, 6%): the sheet on the desk. Removed in Play mode on narrow screens.
- **Menu** (`0 8px 24px`, 15%): dropdowns and popover menus.
- **Dialog** (`0 24px 80px`, 25%, plus `0 4px 16px`, 10%): editor dialogs.
- **Roll result** (`0 10px 28px rgb(0 0 0 / .22)`): the roll popover on the sheet.
- **Hover lift** (`0 4px 14px rgb(0 0 0 / .14)`): element properties under the pointer.

### Agreed direction, not built yet

Cards should separate more clearly from their background, as inset forms now do. Today their fill is almost the same as what is behind them, so the border does nearly all the work. The separation should be adjustable through new `--ui-*` custom properties, so each host can match it to its own UI. Their names and defaults are undecided. This covers the editor UI only: cards on a sheet belong to its theme.

## Shapes

Gently rounded and consistent across both layers. Corners grow with the size of the object: 4px for checkboxes and menu options, 8px for buttons, inputs and small cards, 12px for large cards and inset forms, and 16px for editor dialogs. Pills and badges are fully round.

Borders are 1px. A solid line marks an edge, a dotted line separates rows, and a dashed line marks an empty place to fill. A dotted underline marks a value that can be rolled.

## Components

### Buttons

Compact and quiet, so that only the primary action stands out.

- **Shape:** gently rounded (8px), with 8px by 11px padding in the editor.
- **Default:** Umber text on Panel, with a Control Line border.
- **Primary:** Ink on Ledger Brass, weight 800.
- **Danger:** Brick on Brick Wash.
- **Hover:** slightly darker (`brightness(0.97)`).
- **Focus:** a 2px Focus Bronze outline, offset by 2px.
- **Disabled:** 50% opacity.

### Switch

Chooses between a few modes, such as Design and Play. A Sunken track with 3px padding holds borderless buttons, and the active one takes the primary style.

### Inputs and dropdowns

Ink on Panel with a Control Line border and 8px corners. Dropdowns open a floating menu that highlights options in Hover Sand and marks the selected one with a check.

### Checkboxes

18px in the editor, filled with Ledger Brass. 24px on the sheet, filled with Worn Brass, because players tap them during play.

### Cards

Stat cards center a small label above a large number. Element blocks stack their content with 8px gaps. Both use Card with a Card Line border and 12px corners. Smaller vital cards use 8px corners.

### Inset forms

Forms that add an item, such as a property or note, open in place as a recessed tray: Sunken, with a Control Line border, 12px corners and 16px padding. Don't use `--ui-bg` for it, because it can match the dialog behind.

### Dialogs

A fixed header and actions, with only the body scrolling. Editor dialogs use Panel and 16px corners. Sheet dialogs use the sheet's theme and 12px corners. The host may show either in its own container, which then supplies the frame.

### Roll result

The signature moment. A Deep Brass popover shows the expression in monospace, a large total and its breakdown, with a Ledger Brass button to roll again.

## Do's and Don'ts

### Do:

- **Do** use `--ui-*` for editor UI, and `--sheet-*` in the sample theme.
- **Do** define any new `--ui-*` token in every host, because the package ships no defaults.
- **Do** choose editor colors by token role, and check new editor UI against a dark host as well as the demo.
- **Do** make the number the strongest element on the sample theme's stat cards.
- **Do** give every control a visible focus outline (2px, offset by 2px).
- **Do** keep interface motion short, mostly 120 to 300ms, and turn it off for `prefers-reduced-motion`.

### Don't:

- **Don't** drift toward a generic SaaS app: no interchangeable dashboard cards. In our own defaults, also avoid cold grays and blue accents.
- **Don't** drift toward a dense spreadsheet: no tiny cells, grid lines everywhere or missing hierarchy.
- **Don't** impose a look on the user's sheet. Warm tones, type sizes and card styles are only the sample's.
- **Don't** hardcode colors or font sizes in the editor UI when a token exists.
- **Don't** use `@media` to lay out the sample theme.
- **Don't** use red for emphasis or for a delete icon that isn't armed.
