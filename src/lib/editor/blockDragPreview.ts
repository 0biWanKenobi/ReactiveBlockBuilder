import { Extension } from '@tiptap/core';
import { DOMSerializer, Fragment, Slice, type Node as ProseMirrorNode } from '@tiptap/pm/model';
import { Plugin, PluginKey, NodeSelection } from '@tiptap/pm/state';
import { dropPoint } from '@tiptap/pm/transform';
import { Decoration, DecorationSet, type EditorView } from '@tiptap/pm/view';
import {
	blockSelector,
	blockBoundary,
	blockContent,
	isBlockDragMode,
	outermostCustomBlock
} from './blockInteraction';
import type { TypedNode } from '#lib/custom-blocks/types.ts';

/**
 * A temporary, layout-participating drop placeholder. Unlike a thin drop
 * cursor, it makes siblings in normal flow, flex and CSS grid move aside.
 * No preview information is persisted in the character sheet document.
 */
interface DragPreview {
	pos: number;
	width: number;
	height: number;
	source?: { from: number; to: number };
}

const previewKey = new PluginKey<DragPreview | null>('rbbBlockDropPreview');
const paletteMime = 'application/x-rbb-palette-block';
const paletteDrags = new WeakMap<EditorView, ProseMirrorNode>();

interface Point {
	x: number;
	y: number;
}

/**
 * Pointer-driven preview changes are deliberate, not immediate:
 * - a new target must stay under the pointer for `dwellMs` before the
 *   placeholder moves there, so passing over blocks doesn't shove the
 *   layout around while the user is still travelling to their target;
 * - showing or moving the placeholder reflows the sheet, which can put a
 *   different target under a motionless pointer and flip the preview back
 *   forever. `anchor` is where the last change happened, and a further
 *   change needs the pointer to travel `switchDistance` from there.
 */
interface PointerTracker {
	pointer: Point;
	anchor?: Point;
	pending?: { preview: DragPreview | null; timer: ReturnType<typeof setTimeout> };
}

const trackers = new WeakMap<EditorView, PointerTracker>();
const dwellMs = 150;
const switchDistance = 8;
const flipAnimation = { id: 'rbb-drop-flip', duration: 180, easing: 'cubic-bezier(0.2, 0, 0, 1)' };

/** Palette insertion is allowed in either design tool, but never in Play. */
function canInsertFromPalette(view: EditorView): boolean {
	return isBlockDragMode(view.state) || view.editable;
}

/** Keep the node locally: browsers hide drag payloads until the drop event. */
export function startPaletteDrag(view: EditorView, event: DragEvent, content: TypedNode): void {
	if (!canInsertFromPalette(view) || !event.dataTransfer) {
		event.preventDefault();
		return;
	}

	const node = view.state.schema.nodeFromJSON(content);
	const wrapper = document.createElement('div');
	wrapper.appendChild(DOMSerializer.fromSchema(view.state.schema).serializeNode(node));
	event.dataTransfer.effectAllowed = 'copy';
	event.dataTransfer.setData(paletteMime, node.type.name);
	event.dataTransfer.setData('text/html', wrapper.innerHTML);
	event.dataTransfer.setData('text/plain', node.textContent);
	paletteDrags.set(view, node);
}

export function endPaletteDrag(view: EditorView): void {
	paletteDrags.delete(view);
	if (!view.isDestroyed) clearPreview(view);
}

function paletteBlock(view: EditorView, event: DragEvent): ProseMirrorNode | null {
	return event.dataTransfer?.types.includes(paletteMime) ? (paletteDrags.get(view) ?? null) : null;
}

function draggedBlock(view: EditorView): NodeSelection | null {
	// ProseMirror records a directly dragged node separately from the editor
	// selection, which can remain a text cursor (or select another block).
	// The optional node is used by its native drop handler but isn't declared
	// in EditorView.dragging's public type.
	const dragging = view.dragging as
		| (NonNullable<EditorView['dragging']> & {
				node?: NodeSelection;
		  })
		| null;
	if (!dragging) return null;
	return (
		dragging.node ?? (view.state.selection instanceof NodeSelection ? view.state.selection : null)
	);
}

function isHorizontalLayout(element: Element): boolean {
	const parent = element.parentElement;
	if (!parent) return false;
	const style = getComputedStyle(parent);
	return (
		style.display.includes('grid') ||
		(style.display.includes('flex') && style.flexDirection.startsWith('row'))
	);
}

function insertAfter(element: Element, event: DragEvent): boolean {
	const rect = element.getBoundingClientRect();
	return isHorizontalLayout(element)
		? event.clientX >= rect.left + rect.width / 2
		: event.clientY >= rect.top + rect.height / 2;
}

function nearestBlock(container: Element, event: DragEvent): Element | null {
	let nearest: Element | null = null;
	let distance = Infinity;
	for (const child of Array.from(container.children)) {
		if (!child.matches(blockSelector)) continue;
		const rect = child.getBoundingClientRect();
		// Distance to the block's rectangle rather than its centre helps with
		// large nested containers and uneven grid-cell sizes.
		const dx = Math.max(rect.left - event.clientX, 0, event.clientX - rect.right);
		const dy = Math.max(rect.top - event.clientY, 0, event.clientY - rect.bottom);
		const next = dx * dx + dy * dy;
		if (next < distance) {
			distance = next;
			nearest = child;
		}
	}
	return nearest;
}

function targetPosition(view: EditorView, event: DragEvent): number | null {
	const rawTarget =
		event.target instanceof Element
			? event.target
			: event.target instanceof Node
				? event.target.parentElement
				: null;
	let block = rawTarget
		? (outermostCustomBlock(view, rawTarget) ?? rawTarget.closest(blockSelector))
		: null;
	if (block && !view.dom.contains(block)) block = null;

	// Over a block's own surface (not one of its children): drop among its children.
	// Custom blocks are indivisible, and a node view's chrome counts as its surface.
	const container =
		rawTarget === view.dom
			? view.dom
			: block instanceof HTMLElement &&
				  !block.matches('[data-custom-block-type]') &&
				  rawTarget?.closest(blockSelector) === block
				? blockContent(view, block)
				: null;
	if (container) {
		// Resolve gaps and outer gutters against direct children, including at
		// the document root. Coordinate mapping alone descends into the first
		// or last container, making their outer boundaries unreachable.
		const closestChild = nearestBlock(container, event);
		if (closestChild) block = closestChild;
		else {
			try {
				return view.posAtDOM(container, container.childNodes.length);
			} catch {
				// Fall back to ProseMirror's normal coordinate mapping.
			}
		}
	}

	if (block) {
		const boundary = blockBoundary(view, block);
		if (boundary) return insertAfter(block, event) ? boundary.to : boundary.from;
	}

	return view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos ?? null;
}

function calculatePreview(view: EditorView, event: DragEvent): DragPreview | null {
	const dragging = view.dragging;
	const palette = paletteBlock(view, event);
	const source = palette ? null : draggedBlock(view);
	if (
		!(palette ? canInsertFromPalette(view) : isBlockDragMode(view.state)) ||
		(!palette && (!source || !dragging))
	)
		return null;
	// source && !blockTypes.has(node.type.name as SheetNodeType) not needed as of now
	// if blockBoundary fails, evaluate if that is the cause
	const slice = palette ? new Slice(Fragment.from(palette), 0, 0) : dragging?.slice;
	if (!slice || slice.openStart !== 0 || slice.openEnd !== 0) return null;

	const origin = source ? view.nodeDOM(source.from) : null;
	const originRect = origin instanceof Element ? origin.getBoundingClientRect() : null;
	if (source && !originRect) return null;

	// While the pointer is over the existing placeholder, retain its position
	// instead of chasing blocks that the placeholder itself has displaced.
	const current = previewKey.getState(view.state);
	const existing = view.dom.querySelector('.rbb-drop-placeholder');
	if (current && existing) {
		const rect = existing.getBoundingClientRect();
		if (
			event.clientX >= rect.left &&
			event.clientX <= rect.right &&
			event.clientY >= rect.top &&
			event.clientY <= rect.bottom
		) {
			return current;
		}
	}

	const target = targetPosition(view, event);
	if (target === null) return null;
	const candidate = dropPoint(view.state.doc, target, slice);
	if (candidate === null) return null;

	// Never offer a target inside the dragged block's subtree or immediately
	// next to itself (which would be a no-op).
	if (source && candidate >= source.from && candidate <= source.to) return null;

	return {
		pos: candidate,
		width: Math.max(24, Math.ceil(originRect?.width ?? view.dom.clientWidth)),
		height: Math.max(24, Math.ceil(originRect?.height ?? 48)),
		source: source ? { from: source.from, to: source.to } : undefined
	};
}

function samePreview(a: DragPreview | null, b: DragPreview | null): boolean {
	return (
		a === b ||
		(!!a &&
			!!b &&
			a.pos === b.pos &&
			a.width === b.width &&
			a.height === b.height &&
			a.source?.from === b.source?.from &&
			a.source?.to === b.source?.to)
	);
}

function cancelPending(tracker: PointerTracker): void {
	if (tracker.pending) clearTimeout(tracker.pending.timer);
	tracker.pending = undefined;
}

/** Apply a pointer-driven preview once it settles, ignoring reflow flips. */
function followPointer(view: EditorView, event: DragEvent, next: DragPreview | null): void {
	const pointer = { x: event.clientX, y: event.clientY };
	let tracker = trackers.get(view);
	if (!tracker) trackers.set(view, (tracker = { pointer }));
	tracker.pointer = pointer;

	const current = previewKey.getState(view.state) ?? null;
	const { anchor } = tracker;
	if (
		samePreview(current, next) ||
		(current && anchor && Math.hypot(pointer.x - anchor.x, pointer.y - anchor.y) < switchDistance)
	) {
		cancelPending(tracker);
		return;
	}
	if (tracker.pending && samePreview(tracker.pending.preview, next)) return;

	cancelPending(tracker);
	const settled = tracker;
	settled.pending = {
		preview: next,
		timer: setTimeout(() => {
			settled.pending = undefined;
			if (view.isDestroyed) return;
			settled.anchor = settled.pointer;
			showPreview(view, next);
		}, dwellMs)
	};
}

/** Remove the preview immediately, dropping any pending change. */
function clearPreview(view: EditorView): void {
	const tracker = trackers.get(view);
	if (tracker) cancelPending(tracker);
	trackers.delete(view);
	showPreview(view, null);
}

function prefersReducedMotion(): boolean {
	return matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** The element whose block children the placeholder joins at `pos`. */
function placeholderContainer(view: EditorView, pos: number): Element | null {
	try {
		const { node } = view.domAtPos(pos);
		return node instanceof Element ? node : node.parentElement;
	} catch {
		return null;
	}
}

/**
 * FLIP the blocks that share a container with the old or new placeholder:
 * record where they are now, and return a function that, once the preview
 * has been redrawn, slides each from its old spot into its new one.
 * Offsets are measured against the container, so a container that moves
 * itself (animated by its own parent) doesn't double its children's motion.
 * Starting points are visual positions, so an interrupted slide continues
 * from wherever it was instead of jumping.
 */
function captureLayout(view: EditorView, next: DragPreview | null): (() => void) | null {
	if (prefersReducedMotion()) return null;
	const containers = new Set<Element>();
	const old = view.dom.querySelector('.rbb-drop-placeholder')?.parentElement;
	if (old) containers.add(old);
	const target = next ? placeholderContainer(view, next.pos) : null;
	if (target) containers.add(target);

	const first = new Map<HTMLElement, { container: Element; x: number; y: number }>();
	for (const container of containers) {
		const origin = container.getBoundingClientRect();
		for (const child of Array.from(container.children)) {
			if (!(child instanceof HTMLElement) || !child.matches(blockSelector)) continue;
			const rect = child.getBoundingClientRect();
			first.set(child, { container, x: rect.left - origin.left, y: rect.top - origin.top });
		}
	}
	if (first.size === 0) return null;

	return () => {
		for (const [element, { container, x, y }] of first) {
			if (element.parentElement !== container) continue;
			for (const running of element.getAnimations()) {
				if (running.id === flipAnimation.id) running.cancel();
			}
			const origin = container.getBoundingClientRect();
			const rect = element.getBoundingClientRect();
			const dx = x - (rect.left - origin.left);
			const dy = y - (rect.top - origin.top);
			if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue;
			element.animate(
				[{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }],
				flipAnimation
			);
		}
	};
}

function showPreview(view: EditorView, next: DragPreview | null): void {
	if (samePreview(previewKey.getState(view.state) ?? null, next)) return;
	const animate = captureLayout(view, next);
	view.dispatch(view.state.tr.setMeta(previewKey, next).setMeta('addToHistory', false));
	animate?.();
}

function decorations(preview: DragPreview, viewState: EditorView['state']): DecorationSet {
	return DecorationSet.create(viewState.doc, [
		Decoration.widget(
			preview.pos,
			() => {
				const element = document.createElement('div');
				element.className = 'rbb-drop-placeholder';
				element.dataset.dropPosition = String(preview.pos);
				element.style.height = `${preview.height}px`;
				// Grid column: up to N px wide, but no min-content floor, so shrink-to-fit
				// parents size to min(N, available) instead of collapsing or overflowing.
				element.style.gridTemplateColumns = `minmax(0, ${preview.width}px)`;
				element.setAttribute('aria-hidden', 'true');
				return element;
			},
			{ side: -1, key: `rbb-drop-${preview.pos}-${preview.height}-${preview.width}` }
		),
		...(preview.source
			? [
					Decoration.node(preview.source.from, preview.source.to, {
						class: 'rbb-drag-origin'
					})
				]
			: [])
	]);
}

function dropBlock(view: EditorView, event: DragEvent, slice: Slice, moved: boolean): boolean {
	const palette = paletteBlock(view, event);
	if (!(palette ? canInsertFromPalette(view) : isBlockDragMode(view.state))) return false;
	const preview = previewKey.getState(view.state) ?? calculatePreview(view, event);
	const source = palette ? null : draggedBlock(view);
	if (
		!preview ||
		(!palette &&
			(!source || slice.openStart !== 0 || slice.openEnd !== 0 || slice.content.childCount !== 1))
	)
		return false;

	const node = palette ?? slice.content.firstChild;
	// !blockTypes.has(node.type.name as SheetNodeType) not needed as of now
	// if blockBoundary fails, evaluate if that is the cause
	if (!node) return false;

	// Use the placeholder's exact boundary, including after removing a source.
	const transaction = view.state.tr;
	if (moved && source) source.replace(transaction);
	const pos = transaction.mapping.map(preview.pos);
	try {
		transaction.replaceRangeWith(pos, pos, node);
		if (transaction.doc.eq(view.state.doc)) return false;
		if (transaction.doc.nodeAt(pos)?.type === node.type && NodeSelection.isSelectable(node)) {
			transaction.setSelection(NodeSelection.create(transaction.doc, pos));
		}
		transaction.setMeta(previewKey, null).setMeta('uiEvent', 'drop');
		view.dispatch(transaction.scrollIntoView());
		view.focus();
		event.preventDefault();
		return true;
	} catch {
		return false;
	}
}

function dragCopies(view: EditorView, event: DragEvent): boolean {
	let copy: boolean | undefined;
	view.someProp('dragCopies', (test) => {
		copy = copy || test(event);
	});
	return copy ?? (/Mac|iPhone|iPad/.test(navigator.platform) ? event.altKey : event.ctrlKey);
}

export const BlockDragPreview = Extension.create({
	name: 'blockDragPreview',

	addProseMirrorPlugins() {
		let decoratedDocument: EditorView['state']['doc'] | undefined;
		let decoratedPreview: DragPreview | undefined;
		let previewDecorations = DecorationSet.empty;
		return [
			new Plugin<DragPreview | null>({
				key: previewKey,
				state: {
					init: () => null,
					apply(transaction, current, _oldState, newState) {
						// Existing-canvas drags belong to Drag mode. Palette
						// previews also remain valid when the editor is in Edit mode.
						if (!isBlockDragMode(newState) && current?.source) return null;
						const meta = transaction.getMeta(previewKey) as DragPreview | null | undefined;
						if (meta !== undefined) return meta;
						return transaction.docChanged ? null : current;
					}
				},
				props: {
					decorations(state) {
						const preview = previewKey.getState(state);
						if (!preview) return DecorationSet.empty;
						if (decoratedDocument !== state.doc || decoratedPreview !== preview) {
							decoratedDocument = state.doc;
							decoratedPreview = preview;
							previewDecorations = decorations(preview, state);
						}
						return previewDecorations;
					},
					handleDOMEvents: {
						dragover(view, event) {
							const palette = paletteBlock(view, event);
							if (!palette && !draggedBlock(view)) return false;
							followPointer(view, event, calculatePreview(view, event));
							if (palette ? canInsertFromPalette(view) : isBlockDragMode(view.state)) {
								event.preventDefault();
								if (event.dataTransfer) {
									event.dataTransfer.dropEffect =
										palette || dragCopies(view, event) ? 'copy' : 'move';
								}
								return true;
							}
							return false; // Keep ProseMirror's native drag handling intact.
						},
						dragleave(view, event) {
							if (!view.dom.contains(event.relatedTarget as Node | null)) {
								clearPreview(view);
							}
							return false;
						},
						dragend(view) {
							endPaletteDrag(view);
							return false;
						},
						drop(view, event) {
							const palette = paletteBlock(view, event);
							const canvasDrag = !palette && isBlockDragMode(view.state) && !!view.dragging;
							if (!palette && !canvasDrag) return false;

							// The same preview position, insertion transaction and cleanup
							// are used for palette drops in BOTH Edit and Drag modes.
							// Consume the event before editable ProseMirror can run its
							// native text/HTML drop handling.
							dropBlock(
								view,
								event,
								palette ? Slice.empty : (view.dragging?.slice ?? Slice.empty),
								!!canvasDrag && !dragCopies(view, event)
							);
							if (canvasDrag) view.dragging = null;
							endPaletteDrag(view);
							event.preventDefault();
							return true;
						}
					}
				}
			})
		];
	}
});
