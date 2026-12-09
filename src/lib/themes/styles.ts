import type { SheetNodeType } from '#lib/editor/nodeTypes.ts';

export type StockBlockType = SheetNodeType;
export type ThemeStylesheet = 'base' | StockBlockType;

/** Full editable defaults, shared by the canvas and definition preview. */
export const defaultBaseCSS = `
/* Shared sheet appearance in the canvas and definition preview. */
.sheet-content {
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
  --sheet-focus: #987451;
  --sheet-error: #bb3434;
  --sheet-radius-lg: 12px;
  --sheet-radius-md: 8px;
  --sheet-radius-sm: 4px;
  background: var(--sheet-bg);
  border-radius: inherit;
  color: var(--sheet-text);
  font-family: Inter, system-ui, -apple-system, sans-serif;
}
.sheet-content, .sheet-content * { box-sizing: border-box; }
/* Keep the sheet gutters inside the document so they receive drag events. */
.sheet-content .sheet-document { padding: 28px; }
@media (max-width: 620px) {
  .sheet-content .sheet-document { padding: 15px; }
}
`;

export const stockBlockStyles = {
	container: {
		label: 'Container',
		css: `
.sheet-content .sheet-header {
  margin-bottom: 24px;
  border-bottom: 1px solid var(--sheet-border-divider);
  padding-bottom: 18px;
}
.sheet-content .stats-grid { display: grid; grid-template-columns: repeat(4, minmax(0,1fr)); gap: 14px; }
.sheet-content .stat-card { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; border: 1px solid var(--sheet-border); border-radius: var(--sheet-radius-lg); background: var(--sheet-surface); padding: 18px 8px; min-height: 125px; }
.sheet-content .sheet-footer { margin-top: 26px; display: flex; flex-direction: column; gap: 12px; align-items: flex-start; }
@media (max-width: 720px) {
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
`
	},
	formula: {
		label: 'Formula',
		css: `
.sheet-content .rbb-formula { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.sheet-content .rbb-formula-error { color: var(--sheet-error); font-size: .75rem; }
.sheet-content .rbb-roll { border: 1px solid var(--sheet-border-control); border-radius: var(--sheet-radius-md); background: var(--sheet-bg); color: var(--sheet-text-control); padding: 8px 11px; font: inherit; font-size: .76rem; cursor: pointer; }
.sheet-content .rbb-roll:enabled:hover { filter: brightness(.97); }
.sheet-content .rbb-roll:focus-visible { outline: 2px solid var(--sheet-focus); outline-offset: 2px; }
.sheet-content .rbb-roll:disabled { opacity: .5; cursor: not-allowed; }
.sheet-content .rbb-roll-total { color: var(--sheet-text-control); }
.sheet-content .rbb-roll-detail { font-size: .68rem; color: var(--sheet-text-muted); }
.sheet-content .stat-number { font-size: 1.4rem; font-weight: 750; }
.sheet-content .stat-mod { font-size: .85rem; color: var(--sheet-text-control); }
`
	},
	image: {
		label: 'Image',
		css: `
.sheet-content .rbb-image { display: block; max-width: 100%; height: auto; }
.sheet-content .rbb-empty-image { display: inline-block; border: 1px dashed var(--sheet-accent-soft); padding: 16px; color: var(--sheet-text-muted); font-size: .8rem; }
.sheet-content .sheet-image img { max-width: 100%; border-radius: var(--sheet-radius-md); }
`
	},
	checkmark: {
		label: 'Checkmark',
		css: `
.custom-cb { appearance: none; width: 24px; height: 24px; border: 1px solid var(--sheet-accent-soft); border-radius: var(--sheet-radius-sm); background: var(--sheet-bg); margin: 0; box-sizing: border-box; padding: 3px }		
.custom-cb:disabled { opacity: .5; cursor: not-allowed; }
.custom-cb:checked { background-color: var(--sheet-accent-soft); border-color: var(--sheet-accent-soft); }
.custom-cb:checked::before { content: ''; background-color: var(--sheet-surface); display: block; width: 100%; height: 100%; clip-path: polygon(14% 44%, 0% 65%, 50% 100%, 100% 20%, 80% 0%, 43% 62%); }
.custom-cb:focus-visible { outline: 2px solid var(--sheet-focus); outline-offset: 2px; }
.rbb-checkmark-label { display: flex; align-items: center; column-gap: 8px; }
.rbb-checkmark-text { font-size: .85rem; color: var(--sheet-text-control);}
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
.rbb-dialog h2 { margin: 0}
`
	}
} satisfies Record<StockBlockType, { label: string; css: string }>;

export const defaultThemeStylesheets = {
	base: defaultBaseCSS,
	...(Object.keys(stockBlockStyles) as StockBlockType[]).reduce(
		(acc, key) => {
			acc[key] = stockBlockStyles[key].css;
			return acc;
		},
		{} as Record<StockBlockType, string>
	)
} satisfies ThemeStylesheets;

export type ThemeStylesheets = Record<ThemeStylesheet, string>;
export const themeStylesheetIds = Object.keys(defaultThemeStylesheets) as ThemeStylesheet[];

/** Shared CSS follows block styles to allow theme-wide overrides. */
export function composeThemeCSS(styles: ThemeStylesheets): string {
	const blocks = Object.keys(stockBlockStyles) as StockBlockType[];
	return [...blocks.map((type) => styles[type]), styles.base].join('\n');
}
