<script lang="ts">
	import BlockTypeDropdown from '#lib/blocks/HeaderBlock/BlockTypeDropdown.svelte';
	import PositionDropdown from '#lib/blocks/HeaderBlock/PositionDropdown.svelte';
	import type { BlockPosition } from '#lib/viewState.svelte';

	type HeaderBlockProps = {
		title: string;
		outputType: string;
		blockPosition: BlockPosition | '';
		itemClass: string;
		/** Inside a custom block only the title is editable: the definition owns the rest. */
		inCustomBlock: boolean;
		editAttribute: (attribute: string, value: string) => void;
	};

	let {
		title,
		outputType,
		blockPosition,
		itemClass,
		inCustomBlock,
		editAttribute
	}: HeaderBlockProps = $props();
</script>

<label class="property">
	<span>Title</span>
	<input
		type="text"
		aria-label="Selected header title"
		value={title}
		oninput={(event) => editAttribute('title', event.currentTarget.value)}
	/>
</label>
{#if inCustomBlock}
	<p class="muted">
		Edit the custom block to change what this header adds, where, and its item class.
	</p>
{:else}
	<div class="property">
		<span>On add</span>
		<BlockTypeDropdown
			bind:value={() => outputType, (value) => editAttribute('outputType', value)}
		/>
	</div>
	<div class="property">
		<span>Position</span>
		<PositionDropdown
			bind:value={() => blockPosition, (value) => editAttribute('blockPosition', value)}
		/>
	</div>
	<label class="property">
		<span>Item CSS classes</span>
		<input
			type="text"
			aria-label="Selected header item CSS classes"
			placeholder="Optional"
			value={itemClass}
			oninput={(event) => editAttribute('itemClass', event.currentTarget.value)}
		/>
	</label>
{/if}
