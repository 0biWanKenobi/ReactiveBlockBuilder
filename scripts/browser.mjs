/**
 * Runs the browser scenarios (`scripts/test-*.mjs`, each exporting `test*(page)`) in
 * headless Chromium. Every scenario gets a fresh context: same viewport, empty storage.
 *
 *   node scripts/browser.mjs [filter...]   run scenarios whose file or name contains a filter
 *   node scripts/browser.mjs --changed[=ref]   run what the changes since ref (default: HEAD)
 *                                          need, including new files; see browser-areas.mjs
 *   BASE_URL=http://localhost:5173 ...     use a running app instead of starting Vite
 *   JOBS=1 ...                             scenarios at a time; defaults to the CPU count
 */
import { execFileSync, spawn } from 'node:child_process';
import { readdir, readFile } from 'node:fs/promises';
import { availableParallelism } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { scenariosFor } from './browser-areas.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const changed = process.argv.find((arg) => /^--changed(=|$)/.test(arg));
const filters = process.argv.slice(2).filter((arg) => arg !== changed);
const PORT = 5189;

async function scenarios() {
	const files = (await readdir(join(root, 'scripts'))).filter((file) =>
		/^test-.*\.mjs$/.test(file)
	);
	const found = [];
	for (const file of files.sort()) {
		const path = join(root, 'scripts', file);
		// Only modules that export scenarios: importing anything else would run it.
		if (!/^export async function test\w*\(\w+\)/m.test(await readFile(path, 'utf8'))) continue;
		const module = await import(pathToFileURL(path).href);
		for (const [name, run] of Object.entries(module)) {
			if (!name.startsWith('test') || typeof run !== 'function') continue;
			if (filters.length && !filters.some((f) => file.includes(f) || name.includes(f))) continue;
			found.push({ file, name, run });
		}
	}
	return found;
}

async function startVite() {
	const vite = spawn(
		process.execPath,
		[
			join(root, 'node_modules/vite/bin/vite.js'),
			'dev',
			'--host',
			'127.0.0.1',
			'--port',
			String(PORT),
			'--strictPort'
		],
		{ cwd: root, stdio: ['ignore', 'pipe', 'pipe'] }
	);
	let log = '';
	vite.stdout.on('data', (chunk) => (log += chunk));
	vite.stderr.on('data', (chunk) => (log += chunk));
	const url = `http://127.0.0.1:${PORT}`;
	for (let attempt = 0; attempt < 60; attempt++) {
		if (vite.exitCode !== null) break;
		if (
			await fetch(url).then(
				(response) => response.ok,
				() => false
			)
		) {
			return { url, stop: () => vite.kill(), log: () => log };
		}
		await new Promise((resolve) => setTimeout(resolve, 500));
	}
	vite.kill();
	throw new Error(`Vite did not start on ${url}:\n${log}`);
}

/** Files changed since `ref`: committed, uncommitted and new. A move counts at both paths. */
function changedFiles(ref) {
	const git = (...args) =>
		execFileSync('git', args, { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean);
	return [
		...git('diff', '--name-only', '--no-renames', ref),
		...git('ls-files', '--others', '--exclude-standard')
	];
}

let list = await scenarios();
if (changed) {
	const { names, everything } = scenariosFor(changedFiles(changed.split('=')[1] || 'HEAD'));
	if (everything.length) console.log(`Running everything, for: ${everything.join(', ')}`);
	list = list.filter(({ file }) => names.includes(file.slice('test-'.length, -'.mjs'.length)));
	if (!list.length) {
		console.log('No browser scenario covers these changes');
		process.exit(0);
	}
	console.log(`${list.length} scenarios: ${names.join(', ')}\n`);
}
if (!list.length) {
	console.error(`No scenario matches ${filters.join(', ')}`);
	process.exit(1);
}

const server = process.env.BASE_URL ? { url: process.env.BASE_URL, stop() {} } : await startVite();
let failed = 0;

async function runScenario(browser, { file, name, run }) {
	const context = await browser.newContext({
		baseURL: server.url,
		viewport: { width: 1440, height: 900 },
		permissions: ['clipboard-read', 'clipboard-write'],
		// Scenarios check where things end up; a slow machine could measure them mid-motion.
		reducedMotion: 'reduce'
	});
	const page = await context.newPage();
	const pageErrors = [];
	page.on('pageerror', (error) => pageErrors.push(error.message));
	const started = performance.now();
	try {
		await page.goto('/', { waitUntil: 'networkidle' });
		await page.locator('.main-pane .sheet-document').waitFor();
		const result = await run(page);
		if (pageErrors.length) throw new Error(`Page errors:\n  ${pageErrors.join('\n  ')}`);
		const seconds = ((performance.now() - started) / 1000).toFixed(1);
		console.log(`✓ ${file} › ${name} (${seconds}s)${result ? ` — ${result}` : ''}`);
	} catch (error) {
		failed++;
		console.log(`✗ ${file} › ${name}\n  ${String(error?.stack ?? error).replace(/\n/g, '\n  ')}`);
	} finally {
		await context.close();
	}
}

/** Runs queued scenarios one by one. Its own browser means its own clipboard and focus. */
async function worker(queue) {
	const browser = await chromium.launch({ headless: true });
	try {
		for (let next = queue.shift(); next; next = queue.shift()) await runScenario(browser, next);
	} finally {
		await browser.close();
	}
}

try {
	const queue = [...list];
	const jobs = Math.min(Number(process.env.JOBS) || availableParallelism(), queue.length);
	await Promise.all(Array.from({ length: jobs }, () => worker(queue)));
} finally {
	server.stop();
}
if (failed && server.log) console.log(`\nVite log:\n${server.log()}`);
console.log(`\n${list.length - failed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
