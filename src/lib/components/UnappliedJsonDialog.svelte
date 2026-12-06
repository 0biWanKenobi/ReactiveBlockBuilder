<script lang="ts">
	import ConfirmationDialog from './ConfirmationDialog.svelte';

	let {
		labels,
		previewChanged,
		onSavePreview,
		onApplyAndSave,
		onClose
	}: {
		/** Panels with unapplied JSON edits, e.g. "Sheet Definition". */
		labels: string[];
		/** Whether applying would discard preview changes made since the last sync. */
		previewChanged: boolean;
		onSavePreview: () => void;
		onApplyAndSave: () => void;
		onClose: () => void;
	} = $props();

	const panels = $derived(
		labels.length === 1 ? `The ${labels[0]} panel has` : `The ${labels.join(' and ')} panels have`
	);

	// Actions are plain function references: the dialog closes (and the owner may
	// clear its prompt state) before the chosen action runs.
	const buttons = $derived([
		{ text: 'Cancel' },
		{ text: 'Save preview only', action: onSavePreview },
		{ text: 'Apply JSON & save', primary: true, danger: previewChanged, action: onApplyAndSave }
	]);
</script>

<ConfirmationDialog
	bind:open={() => true, (open) => !open && onClose()}
	title="Save unapplied JSON?"
	message={`${panels} edits that are not applied to the preview. ` +
		(previewChanged
			? 'The preview has also changed since the last sync: applying the JSON will discard those preview changes.'
			: 'Save the preview as it is, or apply the JSON first?')}
	{buttons}
/>
