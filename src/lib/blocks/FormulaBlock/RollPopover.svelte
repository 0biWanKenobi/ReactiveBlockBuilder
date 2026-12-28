<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { cubicInOut, cubicOut } from 'svelte/easing';
	import { prefersReducedMotion } from 'svelte/motion';
	import type { TransitionConfig } from 'svelte/transition';
	import type { RollOutcome } from '#lib/formula/engine';
	import { describeRoll } from '#lib/formula/fieldModel';

	type RollPopoverProps = {
		/** What was rolled, as the sheet names it. */
		title: string;
		/** The dice expression, e.g. "1d20 + 5". */
		expression: string;
		roll: () => RollOutcome;
		onclose: () => void;
		/** Shown as a Details button when set (element blocks keep their details reachable). */
		ondetails?: () => void;
		/** The control that opened the popover: it anchors the popover, and pressing it is
		 * not an outside click. */
		trigger: HTMLElement;
	};

	let { title, expression, roll, onclose, ondetails, trigger }: RollPopoverProps = $props();

	type Roll = { id: number; total: number; detail: string };
	/** The latest roll plus up to four earlier ones; older ones are dropped first. */
	const MAX_ROLLS = 5;
	/** Earlier rolls share one row height, so a row coming in and one dropping out trade
	 * height exactly and the popover keeps its size once the history is full. */
	const ROW = 20;

	let rolls = $state<Roll[]>([]);
	let error = $state('');
	let nextId = 0;
	let root: HTMLElement;
	/** Unique per popover, so each one anchors to its own trigger. */
	const uid = $props.id();
	const anchor = `--rbb-roll-${uid}`;

	const motion = $derived(prefersReducedMotion.current ? 0 : 1);
	const latest = $derived(rolls.at(-1));
	const earlier = $derived(rolls.slice(0, -1).reverse());

	function rollAgain() {
		try {
			const outcome = roll();
			rolls = [
				...rolls,
				{ id: nextId++, total: outcome.total, detail: describeRoll(outcome) }
			].slice(-MAX_ROLLS);
			error = '';
		} catch (problem) {
			error = problem instanceof Error ? problem.message : String(problem);
		}
	}

	onMount(() => {
		// Top layer: escapes scroll containers and dialogs, so the position can flip.
		root.showPopover();
		untrack(rollAgain);
	});

	$effect(() => {
		trigger.style.setProperty('anchor-name', anchor);
		return () => trigger.style.removeProperty('anchor-name');
	});

	/* Non-modal: a press outside or Escape closes it, and the sheet stays usable. */
	$effect(() => {
		const outside = (event: PointerEvent) => {
			const target = event.target as Node;
			if (!root.contains(target) && !trigger.contains(target)) onclose();
		};
		const escape = (event: KeyboardEvent) => {
			if (event.key !== 'Escape') return;
			event.stopPropagation();
			onclose();
			trigger.focus({ preventScroll: true });
		};
		document.addEventListener('pointerdown', outside, true);
		document.addEventListener('keydown', escape);
		return () => {
			document.removeEventListener('pointerdown', outside, true);
			document.removeEventListener('keydown', escape);
		};
	});

	function pop(_node: HTMLElement, { out = false } = {}): TransitionConfig {
		return {
			duration: (out ? 140 : 160) * motion,
			easing: cubicOut,
			css: (t) =>
				`opacity: ${t}; transform: translateY(${(1 - t) * -4}px) scale(${0.97 + 0.03 * t});`
		};
	}

	function grow(_node: Element): TransitionConfig {
		return {
			duration: 260 * motion,
			easing: cubicInOut,
			css: (t) => `height: ${t * ROW}px; opacity: ${t * 0.75};`
		};
	}

	/** The dropped roll flashes the error colour while it collapses. */
	function drop(_node: Element): TransitionConfig {
		return {
			duration: 260 * motion,
			easing: cubicInOut,
			css: (t, u) =>
				`height: ${t * ROW}px; opacity: ${t * 0.75};` +
				`background-color: color-mix(in srgb, var(--sheet-error, var(--ui-danger)) ${Math.min(1, u * 3) * 100}%, transparent);`
		};
	}

	function bump(_node: Element): TransitionConfig {
		return {
			duration: 200 * motion,
			easing: cubicOut,
			css: (t) => `transform: scale(${0.8 + 0.2 * t}); opacity: ${0.3 + 0.7 * t};`
		};
	}
</script>

<div
	bind:this={root}
	class="rbb-roll-popover"
	popover="manual"
	style:position-anchor={anchor}
	role="dialog"
	aria-label={`Roll result for ${title}`}
	in:pop|global
	out:pop|global={{ out: true }}
>
	<div class="head">
		<span class="rbb-roll-title">
			{title} <span class="rbb-roll-expression">· {expression}</span>
		</span>
		<button type="button" class="rbb-roll-close" aria-label="Close roll result" onclick={onclose}>
			<svg inline-src="close" />
		</button>
	</div>
	{#if latest}
		{#key latest.id}
			<div class="latest" aria-live="polite" in:bump>
				<strong class="rbb-roll-total">{latest.total}</strong>
				<span class="rbb-roll-detail">{latest.detail}</span>
			</div>
		{/key}
	{/if}
	{#if error}
		<p class="rbb-roll-error">⚠ {error}</p>
	{/if}
	<ol class="history" aria-label="Earlier rolls">
		{#each earlier as item (item.id)}
			<li class="rbb-roll-row" in:grow out:drop>
				<strong>{item.total}</strong>
				<span class="rbb-roll-detail">{item.detail}</span>
			</li>
		{/each}
	</ol>
	<div class="actions">
		<button type="button" class="rbb-roll-again" onclick={rollAgain}>Roll again</button>
		{#if ondetails}
			<button type="button" class="rbb-roll-details" onclick={ondetails}>Details</button>
		{/if}
	</div>
</div>

<style>
	/* Structure only; colours and type live in the theme's Formula stylesheet. */
	/* Below the trigger, flipped above (or leftwards) when the viewport has no room. */
	.rbb-roll-popover {
		position: fixed;
		position-area: block-end span-inline-end;
		position-try-fallbacks:
			flip-block,
			flip-inline,
			flip-block flip-inline;
		inset: auto;
		margin: 8px 0;
		border: 0;
		overflow: visible;
		box-sizing: border-box;
		width: min(260px, calc(100vw - 32px));
		display: flex;
		flex-direction: column;
		gap: 6px;
		cursor: auto;
		text-align: left;
	}
	.head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
	}
	.rbb-roll-close {
		display: grid;
		place-items: center;
		width: 30px;
		height: 30px;
		margin: -6px -8px -6px 0;
		padding: 0;
		flex: none;
	}
	.rbb-roll-close :global(svg) {
		width: 16px;
		height: 16px;
	}
	.latest {
		display: flex;
		align-items: baseline;
		gap: 10px;
		transform-origin: left center;
	}
	.history {
		display: flex;
		flex-direction: column;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.rbb-roll-row {
		box-sizing: border-box;
		height: 20px;
		display: flex;
		align-items: center;
		gap: 10px;
		overflow: hidden;
		margin: 0 -6px;
		padding: 0 6px;
		opacity: 0.75;
	}
	.actions {
		display: flex;
		gap: 8px;
		margin-top: 6px;
	}
	.rbb-roll-again {
		flex: 1;
	}
</style>
