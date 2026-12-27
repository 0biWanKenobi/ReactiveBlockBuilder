import type { SheetNodeType } from '#lib/editor/nodeTypes';

export type StockBlockType = SheetNodeType;
export type ThemeStylesheet = 'base' | 'dialog' | StockBlockType;

/** Full editable defaults, shared by the canvas and definition preview. */
const defaultBaseCSS = `
/* Shared sheet appearance in the canvas, definition preview and sheet dialogs. */
.sheet-content, .rbb-dialog {
  /* Theme tokens: block stylesheets read these, so override them here. */
  --sheet-bg: #fdfaf4;
  --sheet-surface: #fffaf1;
  --sheet-text: #312d2a;
  --sheet-text-control: #5e4e3f;
  --sheet-text-muted: #7c7165;
  --sheet-border: #cab89d;
  --sheet-border-control: #d4c7b7;
  --sheet-border-divider: #c3ad8f;
  --sheet-accent-soft: #9c8668;
  --sheet-surface-sunken: #eae4db;
  --sheet-accent: #ddbd8c;
  --sheet-accent-strong: #7d5a34;
  --sheet-focus: #987451;
  --sheet-error: #bb3434;
  --sheet-radius-lg: 12px;
  --sheet-radius-md: 8px;
  --sheet-radius-sm: 4px;
  background: var(--sheet-bg);
  color: var(--sheet-text);
  font-family: Inter, system-ui, -apple-system, sans-serif;
}
.sheet-content { border-radius: inherit; }
.sheet-content, .sheet-content *, .rbb-dialog, .rbb-dialog * { box-sizing: border-box; }
/* Keep the sheet gutters inside the document so they receive drag events. */
.sheet-content .sheet-document { padding: 28px; }
/* Narrow layouts follow the sheet's own width, not the window's: use @container, not @media. */
@container rbb-sheet (max-width: 480px) {
  .sheet-content .sheet-document { padding: 15px; }
}
`;

/** Dialogs opened from sheet blocks (Element details, Formula rolls). */
const defaultDialogCSS = `
.rbb-dialog { width: min(480px, calc(100vw - 32px)); border: 1px solid var(--sheet-border); border-radius: var(--sheet-radius-lg); box-shadow: 0 24px 80px rgb(0 0 0 / .25); }
.rbb-dialog::backdrop { background: rgb(0 0 0 / .35); }
.rbb-dialog-header { display: flex; align-items: center; gap: 12px; padding: 16px 20px; border-bottom: 1px solid var(--sheet-border-divider); }
.rbb-dialog-header h2 { margin: 0; font-size: 1.05rem; line-height: 1.35; overflow-wrap: anywhere; }
.rbb-dialog-icon { display: none; }
.rbb-dialog-body { padding: 24px 20px; }
.rbb-dialog-message { margin: 0; color: var(--sheet-text-muted); font-size: .85rem; line-height: 1.6; white-space: pre-line; }
.rbb-dialog-actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; padding: 12px 20px; border-top: 1px solid var(--sheet-border-divider); background: var(--sheet-surface); }
.rbb-dialog .rbb-dialog-button { border: 1px solid var(--sheet-border-control); border-radius: var(--sheet-radius-md); background: var(--sheet-bg); color: var(--sheet-text-control); padding: 8px 12px; font: inherit; font-size: .8rem; cursor: pointer; }
.rbb-dialog .rbb-dialog-button:hover { filter: brightness(.97); }
.rbb-dialog .rbb-dialog-button:focus-visible { outline: 2px solid var(--sheet-focus); outline-offset: 2px; }
.rbb-dialog .rbb-dialog-button.primary { border-color: var(--sheet-accent-soft); background: var(--sheet-accent-soft); color: var(--sheet-surface); }
.rbb-dialog .rbb-dialog-button.danger { border-color: var(--sheet-error); color: var(--sheet-error); }
`;

/** Every theme stylesheet; key order is the editor dropdown order. */
export const themeSections = {
	base: { label: 'Shared', css: defaultBaseCSS },
	container: {
		label: 'Container',
		css: `
.sheet-content .sheet-header {
  margin-bottom: 24px;
  border-bottom: 1px solid var(--sheet-border-divider);
  padding-bottom: 18px;
}
.sheet-content .sheet-identity { display: flex; flex-wrap: wrap; align-items: center; gap: 20px; margin-bottom: 24px; }
.sheet-content .identity-details { flex: 1 1 280px; display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 0 24px; }
.sheet-content .stats-grid { display: grid; grid-template-columns: repeat(6, minmax(0,1fr)); gap: 14px; }
.sheet-content .stat-card { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; border: 1px solid var(--sheet-border); border-radius: var(--sheet-radius-lg); background: var(--sheet-surface); padding: 18px 8px; min-height: 125px; }
.sheet-content .vitals-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); gap: 10px; margin-top: 14px; }
.sheet-content .vital-card { display: flex; flex-direction: column; align-items: center; gap: 4px; border: 1px solid var(--sheet-border); border-radius: var(--sheet-radius-md); background: var(--sheet-surface); padding: 10px 6px; text-align: center; }
.sheet-content .sheet-section { margin-top: 26px; display: flex; flex-direction: column; gap: 10px; }
.sheet-content .check-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 0 24px; }
.sheet-content .check-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 5px 0; border-bottom: 1px dotted var(--sheet-border-divider); }
.sheet-content .slot-row { display: flex; align-items: center; gap: 8px; }
.sheet-content .element-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 10px; }
.sheet-content .diary-entry { display: flex; flex-direction: column; gap: 6px; }
.sheet-content .sheet-footer { margin-top: 26px; display: flex; flex-direction: column; gap: 12px; align-items: flex-start; }
@container rbb-sheet (max-width: 760px) {
  .sheet-content .stats-grid { grid-template-columns: repeat(3, minmax(0,1fr)); }
}
@container rbb-sheet (max-width: 480px) {
  .sheet-content .stats-grid { grid-template-columns: repeat(2, minmax(0,1fr)); }
}
`
	},
	textBlock: {
		label: 'Text',
		css: `
.sheet-content .sheet-title { display: block; font-size: 1.45rem; font-weight: 750; letter-spacing: .08em; }
.sheet-content .sheet-subtitle { display: block; color: var(--sheet-text-muted); font-size: .9rem; margin-top: 4px; }
.sheet-content .stat-label { font-size: .68rem; letter-spacing: .12em; color: var(--sheet-text-control); font-weight: bold; }
.sheet-content .sheet-note { font-size: .85rem; color: var(--sheet-text-muted); }
.sheet-content .sheet-heading { display: block; border-bottom: 1px solid var(--sheet-border-divider); padding-bottom: 4px; font-size: .78rem; font-weight: 750; letter-spacing: .14em; text-transform: uppercase; color: var(--sheet-accent-strong); }
.sheet-content .row-label { font-size: .85rem; color: var(--sheet-text-control); }
.sheet-content .slot-row .row-label { min-width: 140px; }
.sheet-content .diary-title { font-size: .92rem; font-weight: 700; }
`
	},
	formula: {
		label: 'Formula',
		css: `
.sheet-content .rbb-formula { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.sheet-content .rbb-formula-error { color: var(--sheet-error); font-size: .75rem; }
/* A value that rolls when tapped. Restyle it with --rbb-roll-color, --rbb-roll-cursor and
   --rbb-roll-decoration (a text-decoration value); add an icon with ::before or ::after. */
.sheet-content .rbb-formula-roll { border: 0; border-radius: var(--sheet-radius-sm); background: none; margin: -2px -4px; padding: 2px 4px; font: inherit; color: var(--rbb-roll-color, var(--sheet-accent-strong)); cursor: var(--rbb-roll-cursor, pointer); text-decoration: var(--rbb-roll-decoration, underline dotted var(--sheet-accent-soft)); text-underline-offset: 4px; }
.sheet-content .rbb-formula-roll:focus-visible { outline: 2px solid var(--sheet-focus); outline-offset: 2px; }
@media (hover: hover) { .sheet-content .rbb-formula-roll:hover { background: var(--sheet-surface-sunken); } }
.sheet-content .rbb-roll-tip { border-radius: 6px; background: var(--sheet-text); color: var(--sheet-bg); padding: 5px 9px; font-size: .75rem; font-weight: 600; }
/* Roll result popover, for formula and element blocks */
.sheet-content .rbb-roll-popover { border-radius: var(--sheet-radius-md); background: var(--sheet-accent-strong); color: var(--sheet-surface); padding: 12px 14px 14px; box-shadow: 0 10px 28px rgb(0 0 0 / .22); font-size: .8rem; }
.sheet-content .rbb-roll-title { font-weight: 700; }
.sheet-content .rbb-roll-expression { font-family: ui-monospace, 'Cascadia Code', Consolas, monospace; font-weight: 600; opacity: .85; }
.sheet-content .rbb-roll-total { font-size: 1.9rem; font-weight: 800; line-height: 1.15; font-variant-numeric: tabular-nums; }
.sheet-content .rbb-roll-detail { font-family: ui-monospace, 'Cascadia Code', Consolas, monospace; font-size: .75rem; opacity: .9; }
.sheet-content .rbb-roll-row { border-radius: var(--sheet-radius-sm); font-size: .8rem; font-variant-numeric: tabular-nums; }
.sheet-content .rbb-roll-error { margin: 0; font-size: .75rem; }
.sheet-content .rbb-roll-popover button { border: 0; border-radius: var(--sheet-radius-md); font: inherit; cursor: pointer; }
.sheet-content .rbb-roll-close { background: transparent; color: inherit; }
.sheet-content .rbb-roll-again { background: var(--sheet-accent); color: var(--sheet-text); padding: 10px 12px; font-weight: 800; }
.sheet-content .rbb-roll-details { border: 1px solid rgb(255 255 255 / .5) !important; background: transparent; color: inherit; padding: 9px 12px; font-weight: 700; }
.sheet-content .rbb-roll-popover button:focus-visible { outline: 2px solid var(--sheet-surface); outline-offset: 2px; }
.sheet-content .stat-number { font-size: 1.4rem; font-weight: 750; }
.sheet-content .stat-mod { font-size: .85rem; color: var(--sheet-text-control); }
.sheet-content .row-value { font-size: .85rem; font-weight: 700; font-variant-numeric: tabular-nums; }
`
	},
	image: {
		label: 'Image',
		css: `
.sheet-content .rbb-image { display: block; max-width: 100%; height: auto; }
.sheet-content .rbb-empty-image { display: inline-block; border: 1px dashed var(--sheet-accent-soft); padding: 16px; color: var(--sheet-text-muted); font-size: .8rem; }
.sheet-content .sheet-image img { max-width: 100%; border-radius: var(--sheet-radius-md); }
.sheet-content .sheet-avatar img { width: 132px; aspect-ratio: 1; object-fit: cover; }
`
	},
	checkmark: {
		label: 'Checkmark',
		css: `
.sheet-content .custom-cb { appearance: none; width: 24px; height: 24px; border: 1px solid var(--sheet-accent-soft); border-radius: var(--sheet-radius-sm); background: var(--sheet-bg); margin: 0; box-sizing: border-box; padding: 3px }		
.sheet-content .custom-cb:disabled { opacity: .5; cursor: not-allowed; }
.sheet-content .custom-cb:checked { background-color: var(--sheet-accent-soft); border-color: var(--sheet-accent-soft); }
.sheet-content .custom-cb:checked::before { content: ''; background-color: var(--sheet-surface); display: block; width: 100%; height: 100%; clip-path: polygon(14% 44%, 0% 65%, 50% 100%, 100% 20%, 80% 0%, 43% 62%); }
.sheet-content .custom-cb:focus-visible { outline: 2px solid var(--sheet-focus); outline-offset: 2px; }
.rbb-checkmark-label { display: flex; align-items: center; column-gap: 8px; }
.rbb-checkmark-text { font-size: .85rem; color: var(--sheet-text-control);}
.sheet-content .prof-check .custom-cb { order: -1; }
`
	},
	element: {
		label: 'Element',
		css: `
.sheet-content .rbb-element-block { display: block; border: 1px solid var(--sheet-border); border-radius: var(--sheet-radius-lg); background: var(--sheet-surface); padding: 12px; }
.sheet-content .rbb-element-block[role="button"] { cursor: pointer; }
.sheet-content .rbb-element-block:focus-visible { outline: 2px solid var(--sheet-focus); outline-offset: 2px; }
.sheet-content .rbb-element-body > [data-sheet-content] { display: flex; flex-direction: column; gap: 8px; }
.sheet-content .rbb-element-placeholder { border: 1px dashed var(--sheet-accent-soft); border-radius: var(--sheet-radius-md); padding: 16px; color: var(--sheet-text-muted); font-size: .8rem; font-style: italic; text-align: center; }
/* Element details dialog */
.rbb-dialog .rbb-element-search input { border: 1px solid var(--sheet-border); border-radius: var(--sheet-radius-md); background: var(--sheet-surface); box-shadow: inset 0 1px 2px rgb(0 0 0 / .06); padding-block: 9px; padding-right: 12px; font: inherit; font-size: .85rem; color: var(--sheet-text); outline-color: var(--sheet-focus); }
.rbb-dialog .rbb-element-search input::placeholder { color: var(--sheet-text-muted); }
.rbb-dialog .rbb-element-search-icon { color: var(--sheet-text-muted); }
.rbb-dialog .rbb-element-property { border-radius: var(--sheet-radius-md); background: var(--sheet-surface-sunken); transition: box-shadow .16s ease; }
.rbb-dialog .rbb-element-property:hover { box-shadow: 0 4px 14px rgb(0 0 0 / .14); }
.rbb-dialog .rbb-element-property-label { font-weight: 700; font-size: .82rem; letter-spacing: .01em; }
.rbb-dialog .rbb-element-property-value { font-size: .82rem; color: var(--sheet-text-control); }
.rbb-dialog .rbb-element-property-formula { font-size: .76rem; color: var(--sheet-text-control); }
.rbb-dialog .rbb-element-property-formula.long { color: var(--sheet-text-control); text-decoration: underline dotted var(--sheet-accent-soft); text-underline-offset: 3px; cursor: pointer; }
.rbb-dialog .rbb-element-property-formula.full { font-size: .82rem; line-height: 1.5; }
.rbb-dialog .rbb-element-formula-collapse { border: 0; border-radius: var(--sheet-radius-sm); background: transparent; color: var(--sheet-text-muted); cursor: pointer; }
.rbb-dialog .rbb-element-formula-collapse:hover { background: rgb(0 0 0 / .06); color: var(--sheet-text); }
.rbb-dialog .rbb-element-property-formula.long:focus-visible, .rbb-dialog .rbb-element-formula-collapse:focus-visible { outline: 2px solid var(--sheet-focus); outline-offset: 2px; }
.rbb-dialog .rbb-element-property-error { font-size: .75rem; color: var(--sheet-error); }
.rbb-dialog .rbb-element-property.rolled { background: transparent; box-shadow: none; }
.rbb-dialog .rbb-element-property.rolled::before { border-radius: var(--sheet-radius-md); background: var(--sheet-surface-sunken); transition: box-shadow .16s ease; }
.rbb-dialog .rbb-element-property.rolled:hover::before { box-shadow: 0 4px 14px rgb(0 0 0 / .14); }
@media (prefers-reduced-motion: reduce) {
  .rbb-dialog .rbb-element-property, .rbb-dialog .rbb-element-property.rolled::before { transition: none; }
}
.rbb-dialog .rbb-element-roll { border: 0; border-radius: 6px; background: var(--sheet-accent); color: var(--sheet-accent-strong); cursor: pointer; }
.rbb-dialog .rbb-element-roll:hover { filter: brightness(.96); }
.rbb-dialog .rbb-element-roll:focus-visible, .rbb-dialog .rbb-element-rolls-clear:focus-visible { outline: 2px solid var(--sheet-focus); outline-offset: 2px; }
.rbb-dialog .rbb-element-rolls { border-radius: 6px; background: var(--sheet-accent-strong); color: var(--sheet-surface); box-shadow: 0 4px 14px rgb(0 0 0 / .14); }
.rbb-dialog .rbb-element-roll-row + .rbb-element-roll-row { border-top: 1px solid rgb(255 255 255 / .18); }
.rbb-dialog .rbb-element-roll-total { font-weight: 800; font-size: 1.05rem; }
.rbb-dialog .rbb-element-roll-detail { font-size: .75rem; color: var(--sheet-surface-sunken); }
.rbb-dialog .rbb-element-rolls-clear { border: 0; border-radius: 6px; background: var(--sheet-surface); color: var(--sheet-accent-strong); cursor: pointer; }
.rbb-dialog .rbb-element-rolls-clear:hover { background: var(--sheet-surface-sunken); color: var(--sheet-text); }
.rbb-dialog .rbb-element-note { border-radius: var(--sheet-radius-md); }
.rbb-dialog .rbb-element-note:hover, .rbb-dialog .rbb-element-note.open { background: var(--sheet-surface); }
.rbb-dialog .rbb-element-note.open { box-shadow: inset 0 0 0 1px var(--sheet-border); }
.rbb-dialog .rbb-element-note-title { border-radius: var(--sheet-radius-sm); color: var(--sheet-text); }
.rbb-dialog .rbb-element-note-title:focus-visible { outline: 2px solid var(--sheet-focus); outline-offset: 2px; }
.rbb-dialog .rbb-element-note-title { font-weight: 700; font-size: .88rem; }
.rbb-dialog .rbb-element-note-chevron { color: var(--sheet-text-muted); }
.rbb-dialog .rbb-element-note-content { font-size: .8rem; line-height: 1.55; color: var(--sheet-text-control); }
.rbb-dialog .rbb-element-empty { font-size: .82rem; font-style: italic; color: var(--sheet-text-muted); }
`
	},
	dialog: { label: 'Dialogs', css: defaultDialogCSS },
	header: {
		label: 'Header',
		css: `
.sheet-content .rbb-header-block { 
display: flex; border-bottom: 1px solid var(--sheet-border); background: var(--sheet-surface); padding: 6px; 
justify-content:space-between; align-items: center;
}
/* The blocks added by the header's button */
.sheet-content .rbb-header-content > [data-sheet-content]:not(:empty) { display: flex; flex-direction: column; gap: 8px; margin-top: 8px; }
.sheet-content {
	.rbb-header .rbb-dialog-button {
		border: 1px solid var(--sheet-border-control);
		border-radius: var(--sheet-radius-md);
		padding: 4px 6px;
		font: inherit;
		font-size: 0.4rem;
		cursor: pointer;
		&:hover {
			filter: brightness(0.97);
		}
		&:focus-visible {
			outline: 2px solid var(--sheet-focus);
			outline-offset: 2px;
		}
		&.primary {
			border-color: var(--sheet-accent-soft);
			background: var(--sheet-accent-soft);
			color: var(--sheet-surface);
		}
	}
}
`
	}
} satisfies Record<ThemeStylesheet, { label: string; css: string }>;

export type ThemeStylesheets = Record<ThemeStylesheet, string>;
export const themeStylesheetIds = Object.keys(themeSections) as ThemeStylesheet[];

export const defaultThemeStylesheets = Object.fromEntries(
	themeStylesheetIds.map((section) => [section, themeSections[section].css])
) as ThemeStylesheets;

/** Shared CSS comes last to allow theme-wide overrides. */
export function composeThemeCSS(styles: ThemeStylesheets): string {
	const sections = themeStylesheetIds.filter((section) => section !== 'base');
	return [...sections.map((section) => styles[section]), styles.base].join('\n');
}
