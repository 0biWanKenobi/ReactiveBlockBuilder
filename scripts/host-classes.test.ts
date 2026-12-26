import { expect, test } from 'bun:test';
import { Glob } from 'bun';

// Obsidian styles these globally, and its rules reach our components: its `.menu` sets
// `display: flex`, which keeps a closed popover on screen.
const taken = ['dropdown', 'menu', 'message', 'notice', 'popover', 'tooltip'];

test('components avoid class names Obsidian styles', async () => {
	const clashes: string[] = [];
	for await (const path of new Glob('src/lib/**/*.svelte').scan('.')) {
		const source = await Bun.file(path).text();
		const used = [
			...source.matchAll(/\bclass="([^"]*)"|\bclass=\{([^\n]*)\}|\bclass:([\w-]+)/g)
		].flatMap(([, plain, expression, directive]) => [
			...(plain ?? '').split(/\s+/),
			...[...(expression ?? '').matchAll(/'([^']*)'/g)].flatMap(([, text]) => text.split(/\s+/)),
			directive
		]);
		for (const name of taken) if (used.includes(name)) clashes.push(`${path}: ${name}`);
	}
	expect(clashes).toEqual([]);
});
