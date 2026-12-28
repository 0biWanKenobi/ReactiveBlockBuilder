# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Svelte developers** who add a character-sheet builder to their app. Obsidian is one possible host, not the only one.
- **Technical players**, who create their own sheet templates, including formulas and CSS.
- **Regular players**, who start from an imported template and customize it for their own needs. They should not need CSS to do so.

## Product Purpose

A Svelte 5 library for building interactive character sheets from blocks, then playing with them. The host app supplies the surroundings; the library supplies the sheet and the tools to edit it.

## Positioning

- A sheet is composed from blocks and custom blocks rather than filled into a fixed layout.
- Formulas are live: they resolve against the sheet's shared fields and roll dice on request.
- Each sheet has an editable theme, with a stylesheet per block type plus a shared one.

## Operating Context

- **Design** mode builds the sheet, with Edit and Drag tools, a block palette and a properties panel. **Play** mode uses it.
- The RPG Player Plugin for Obsidian uses this library. There, the main scene is a player at the table, often on a phone.
- The app in `src/routes` is a demo, not part of the packaged library.

## Capabilities and Constraints

- Styling is split by place. Sidebars and editor tools follow the host app. Dialogs and menus opened from the sheet follow the sheet's theme.
- The sheet can be much narrower than the window. Narrow layouts follow the sheet's own width, through the `rbb-sheet` container, not the window's.
- The host can decide where dialogs are shown.
- The package does not ship defaults for the `--ui-*` tokens. Each host app defines them, so adding a token means every host must be updated.
- Animations must respect `prefers-reduced-motion`.
- User CSS is not sandboxed. Untrusted styles must be isolated before sheets or templates can be shared.
- Direction, not confirmed as available: importing a template as a regular player. The packaged library does not currently export a template import.

## Accessibility & Inclusion

Reduced motion is supported throughout. Undecided: no formal standard has been set.
