<script lang="ts">
	import type { Sheet } from '#lib';
	import { countFieldRefs } from '#lib/editor/fieldRefs';
	import { baseDieUsers, nameProblem, referencingFormulas } from '#lib/formula/fieldModel';
	import type { Node } from '@tiptap/pm/model';

	type NameInputProps = {
		doc: Node;
		sheet: Sheet;
		original: string | null;
		name: string;
	};

	let { doc, sheet, original, name = $bindable() }: NameInputProps = $props();

	const id = $props.id();

	const nameError = $derived(nameProblem(sheet, name, original));

	/** What a rename would also update, so the user sees it before saving. */
	const renameNote = $derived.by(() => {
		if (!original || !name || name === original || nameError) return '';
		const plural = (count: number, one: string, many: string) =>
			`${count} ${count === 1 ? one : many}`;
		const touched = [
			[referencingFormulas(sheet, original).length, 'formula', 'formulas'],
			[countFieldRefs(doc, original), 'block reference', 'block references'],
			[baseDieUsers(sheet, original).length, 'base-die link', 'base-die links']
		] as const;
		const parts = touched
			.filter(([count]) => count > 0)
			.map(([count, one, many]) => plural(count, one, many));
		return parts.length
			? `Saving renames ${original} → ${name} and updates ${parts.join(', ')}.`
			: `Saving renames ${original} → ${name}. Nothing else uses it.`;
	});
</script>

<input
	aria-label="Formula id"
	placeholder="FORMULA_NAME.."
	spellcheck="false"
	aria-invalid={!!nameError}
	aria-describedby={nameError || renameNote ? `${id}-name-message` : undefined}
	bind:value={() => name, (value) => (name = value.toUpperCase().replace(/\s+/g, '_'))}
/>
{#if nameError}
	<p id={`${id}-name-message`} class="message error" role="status">{nameError}</p>
{:else if renameNote}
	<p id={`${id}-name-message`} class="message" role="status">{renameNote}</p>
{/if}

<style>
	input {
		box-sizing: border-box;
		width: 100%;
		min-width: 0;
		font:
			0.8rem ui-monospace,
			'Cascadia Code',
			Consolas,
			monospace;
	}
	input[aria-invalid='true'] {
		border-color: var(--ui-danger-border);
	}
	.message {
		margin: 0;
		font-size: 0.75rem;
		color: var(--ui-text-faint);
	}
	.message.error {
		color: var(--ui-danger);
	}
</style>
