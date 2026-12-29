import path from 'node:path';
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { inlineSvg } from '@svelte-put/inline-svg/preprocessor';
import { defineConfig } from 'vite';
import wasm from 'vite-plugin-wasm';
import { icons } from './vite-plugins/icons.ts';

// `<svg inline-src="name" />` is replaced at compile time with src/lib/icons/name.svg.
const iconDir = 'src/lib/icons';

export default defineConfig({
	plugins: [
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},

			// Here rather than as a Vite plugin so svelte-package inlines icons into dist too.
			// Absolute because the editor's Svelte server may run from another folder.
			preprocess: [inlineSvg({ directories: path.resolve(import.meta.dirname, iconDir) })],

			// SPA build (ssr is off) deployed to Cloudflare Pages on version tags.
			adapter: adapter({ fallback: 'index.html' })
		}),
		icons({ dir: iconDir, types: 'src/icons.d.ts' }),
		wasm()
	]
});
