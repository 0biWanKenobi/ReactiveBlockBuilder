<script lang="ts">
	type Group = { name: string; options: { id: string; expression: string }[] };

	type RollPickerProps = {
		/** The chosen formula id, '' when none. */
		value: string;
		groups: Group[];
		onchange: (id: string) => void;
	};

	let { value, groups, onchange }: RollPickerProps = $props();

	const id = $props.id();
	let input: HTMLInputElement;
	let open = $state(false);
	let query = $state('');
	let activeIndex = $state(0);

	/** Prefix match, like the element dialog's searches: lists stay predictable while typing. */
	const visible = $derived(
		groups
			.map((group) => ({
				...group,
				options: group.options.filter((option) =>
					option.id.toLowerCase().startsWith(query.trim().toLowerCase())
				)
			}))
			.filter((group) => group.options.length)
	);
	const flat = $derived(visible.flatMap((group) => group.options));

	function show() {
		query = '';
		open = true;
		activeIndex = Math.max(
			0,
			flat.findIndex((option) => option.id === value)
		);
	}

	function choose(optionId: string) {
		onchange(optionId);
		open = false;
		query = '';
	}

	function keydown(event: KeyboardEvent) {
		if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
			event.preventDefault();
			if (!open) return show();
			const step = event.key === 'ArrowDown' ? 1 : -1;
			if (flat.length) activeIndex = (activeIndex + step + flat.length) % flat.length;
		} else if (event.key === 'Enter' && open) {
			event.preventDefault();
			if (flat[activeIndex]) choose(flat[activeIndex].id);
		} else if (event.key === 'Escape' && open) {
			event.preventDefault();
			event.stopPropagation();
			open = false;
			query = '';
		}
	}
</script>

<div class="picker">
	<div class="field">
		<svg inline-src="search" class="icon" />
		<input
			type="text"
			bind:this={input}
			class="mono"
			role="combobox"
			aria-label="Formula to roll"
			aria-expanded={open}
			aria-controls={`${id}-list`}
			aria-autocomplete="list"
			aria-activedescendant={open && flat[activeIndex]
				? `${id}-${flat[activeIndex].id}`
				: undefined}
			autocomplete="off"
			spellcheck="false"
			placeholder="Search formula…"
			value={open ? query : value}
			onfocus={show}
			onblur={() => {
				open = false;
				query = '';
			}}
			oninput={(event) => {
				query = event.currentTarget.value;
				open = true;
				activeIndex = 0;
			}}
			onkeydown={keydown}
		/>
		<button
			type="button"
			class="toggle"
			aria-label="Show formulas"
			tabindex="-1"
			onpointerdown={(event) => event.preventDefault()}
			onclick={() => (open ? (open = false) : input.focus())}
		>
			<svg inline-src="chevron-down" />
		</button>
	</div>
	{#if open}
		<div id={`${id}-list`} class="list" role="listbox" aria-label="Rollable formulas">
			{#each visible as group (group.name)}
				<div class="group" role="group" aria-label={group.name}>
					<div class="group-name" aria-hidden="true">{group.name}</div>
					{#each group.options as option (option.id)}
						{@const index = flat.indexOf(option)}
						<!-- The input drives the keyboard (aria-activedescendant); options only take the pointer. -->
						<!-- svelte-ignore a11y_click_events_have_key_events -->
						<div
							id={`${id}-${option.id}`}
							class="option"
							class:active={index === activeIndex}
							role="option"
							tabindex="-1"
							aria-selected={option.id === value}
							onpointerdown={(event) => event.preventDefault()}
							onpointermove={() => (activeIndex = index)}
							onclick={() => choose(option.id)}
						>
							<span class="mono">{option.id}</span>
							<span class="mono expression">{option.expression}</span>
						</div>
					{/each}
				</div>
			{:else}
				<p class="empty">
					{query.trim()
						? `No rollable formula starts with “${query.trim()}”.`
						: 'No formula can roll yet.'}
				</p>
			{/each}
		</div>
	{/if}
</div>

<style>
	.picker {
		position: relative;
	}
	.field {
		display: flex;
		align-items: center;
		border: 1px solid var(--ui-border-control);
		border-radius: var(--ui-radius-m);
		background: var(--ui-bg-panel);
		padding-left: 10px;
	}
	.field:focus-within {
		outline: 2px solid var(--ui-focus);
		outline-offset: 2px;
	}
	.icon {
		width: 15px;
		height: 15px;
		flex: none;
		color: var(--ui-text-faint);
	}
	.field input {
		flex: 1;
		min-width: 0;
		border: 0;
		background: transparent;
		outline: none;
	}
	.toggle {
		display: grid;
		place-items: center;
		align-self: stretch;
		width: 40px;
		padding: 0;
		border: 0;
		border-left: 1px solid var(--ui-border-control);
		border-radius: 0;
		background: transparent;
	}
	.toggle :global(svg) {
		width: 14px;
		height: 14px;
	}
	.list {
		position: absolute;
		top: calc(100% + 4px);
		left: 0;
		right: 0;
		z-index: 5;
		max-height: 240px;
		overflow: auto;
		border: 1px solid var(--ui-border-control);
		border-radius: var(--ui-radius-m);
		background: var(--ui-bg-panel);
		padding: 4px;
		box-shadow: 0 8px 24px color-mix(in srgb, var(--ui-shadow) 16%, transparent);
	}
	.group-name {
		padding: 8px 10px 4px;
		color: var(--ui-text-faint);
		font-size: var(--ui-font-size-xs);
		font-weight: 800;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}
	.option {
		display: flex;
		justify-content: space-between;
		gap: 8px;
		padding: 8px 10px;
		border-radius: var(--ui-radius-s);
		color: var(--ui-text);
		font-size: var(--ui-font-size-s);
		cursor: pointer;
	}
	.option.active {
		background: var(--ui-bg-hover);
	}
	.expression {
		color: var(--ui-text-accent);
	}
	.empty {
		margin: 0;
		padding: 10px;
		color: var(--ui-text-faint);
		font-size: var(--ui-font-size-s);
	}
	.mono {
		font-family: ui-monospace, 'Cascadia Code', Consolas, monospace;
	}
</style>
