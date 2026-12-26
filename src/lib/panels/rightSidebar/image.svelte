<script lang="ts">
	type ImageProps = {
		url: unknown | undefined;
		imgAlt: unknown | undefined;
		editAttribute: (attribute: string, value: string) => void;
	};

	let { url, imgAlt, editAttribute }: ImageProps = $props();
</script>

<label class="property">
	<span>Image URL</span>
	<input
		type="text"
		aria-label="Selected image URL"
		value={String(url ?? '')}
		oninput={(event) => editAttribute('src', event.currentTarget.value)}
	/>
</label>
<label class="property">
	<span>Alt text</span>
	<input
		type="text"
		aria-label="Selected image description"
		value={String(imgAlt ?? '')}
		oninput={(event) => editAttribute('alt', event.currentTarget.value)}
	/>
</label>
