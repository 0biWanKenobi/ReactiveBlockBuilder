<script lang="ts">
	import type { Snippet } from 'svelte';

	/** Lets `mount` render a snippet, which it cannot take directly. */
	let { content }: { content: Snippet } = $props();
</script>

{@render content()}
