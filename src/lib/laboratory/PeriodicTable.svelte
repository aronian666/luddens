<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import { periodicCatalog, periodicGroups, type PeriodicAtom } from '#lib/atom/elements.js';
	import PeriodicGrid from './PeriodicGrid.svelte';
	import { searchElements } from './element-search.js';

	const uid = $props.id();
	let {
		id = uid, label = 'Tabla periódica', trigger, selected, onSelect, onGroup, closeOnSelect = true,
		recentKey, status
	}: {
		id?: string;
		label?: string;
		trigger?: Snippet<[string]>;
		selected?: number;
		onSelect: (atom: PeriodicAtom) => void | boolean;
		onGroup?: (group: number) => void;
		closeOnSelect?: boolean;
		recentKey?: string;
		status?: Snippet;
	} = $props();

	let panel: HTMLElement;
	let invoker: HTMLElement | null = null;
	let query = $state('');
	let isOpen = $state(false);
	let recent = $state<number[]>([]);
	let shortcuts = $state<number[]>([]);
	const results = $derived(searchElements(query));

	onMount(() => {
		if (!Object.hasOwn(HTMLElement.prototype, 'popover')) void import('@oddbird/popover-polyfill');
		if (!recentKey) return;
		try {
			const stored: unknown = JSON.parse(localStorage.getItem(recentKey) ?? '[]');
			if (Array.isArray(stored)) recent = stored.filter(z => Number.isInteger(z) && periodicCatalog[z - 1]).slice(0, 8);
		} catch { /* Recent elements are optional. */ }
	});

	export function open(source?: HTMLElement) {
		if (source) invoker = source;
		panel.showPopover?.(source ? { source } : undefined);
	}

	function beforeToggle(event: ToggleEvent) {
		isOpen = event.newState === 'open';
		if (!isOpen) return;
		invoker = event.source instanceof HTMLElement ? event.source
			: document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : invoker;
		query = '';
		shortcuts = [...recent];
	}

	function close() {
		panel.hidePopover();
		invoker?.focus({ preventScroll: true });
	}

	function choose(atom: PeriodicAtom) {
		if (onSelect(atom) === false) return;
		if (recentKey) {
			recent = [atom.protons, ...recent.filter(z => z !== atom.protons)].slice(0, 8);
			try { localStorage.setItem(recentKey, JSON.stringify(recent)); }
			catch { /* The list is still available during the visit. */ }
		}
		if (closeOnSelect) close();
	}

</script>

{#if trigger}
	{@render trigger(id)}
{:else}
	<button type="button" class="atom-control inline-flex items-center gap-2" popovertarget={id}>
		<iconify-icon icon="tabler:table" width="18" height="18" aria-hidden="true"></iconify-icon>{label}
	</button>
{/if}

<section bind:this={panel} {id} popover="auto" class="periodic-popover" aria-labelledby={uid + '-title'} onbeforetoggle={beforeToggle}>
	<header>
		<h2 id={uid + '-title'}>Tabla periódica</h2>
		<button type="button" class="close" aria-label="Cerrar tabla periódica" onclick={close}>×</button>
	</header>
	<label for={uid + '-search'}>Buscar por nombre, símbolo o número atómico</label>
	<!-- svelte-ignore a11y_autofocus (The search only receives automatic focus when the popover opens.) -->
	<input id={uid + '-search'} type="search" autocomplete="off" autofocus bind:value={query} placeholder="Oxígeno, Na, 8…" />

	{#if isOpen && query.trim()}
		{#if results.length}
			<ul class="results" role="list" aria-label="Elementos encontrados">
				{#each results as atom (atom.protons)}
					<li>
						<button type="button" class="result element-category" data-category={atom.category}
							aria-pressed={selected === undefined ? undefined : selected === atom.protons} onclick={() => choose(atom)}>
							<strong>{atom.symbol}</strong><span>{atom.name}</span><small>{atom.protons}</small>
						</button>
					</li>
				{/each}
			</ul>
		{:else}
			<p class="empty" role="status">No se encontraron elementos.</p>
		{/if}
	{:else if isOpen}
		{#if shortcuts.length}
			<div class="recent" role="group" aria-label="Elementos recientes">
				<span>Recientes</span>
				{#each shortcuts as z (z)}
					<button type="button" class="atom-control" aria-label={'Reciente · ' + periodicCatalog[z - 1].name}
						onclick={() => choose(periodicCatalog[z - 1])}>{periodicCatalog[z - 1].symbol}</button>
				{/each}
			</div>
		{/if}
		{#if onGroup}
			<label class="group-picker">
				<span>Añadir grupo de la tabla</span>
				<select onchange={event => {
					const group = Number(event.currentTarget.value);
					if (group) onGroup?.(group);
					event.currentTarget.value = '';
				}}>
					<option value="">Elegir grupo</option>
					{#each periodicGroups as group (group)}<option value={group}>Grupo {group}</option>{/each}
				</select>
			</label>
		{/if}
		<PeriodicGrid {selected} onSelect={choose} />
	{/if}
	{@render status?.()}
</section>

<style>
	.periodic-popover {
		position: fixed;
		inset: auto 0 max(1rem, env(safe-area-inset-bottom));
		inline-size: min(69rem, calc(100% - 1.5rem));
		max-inline-size: none;
		max-block-size: calc(100dvh - 2rem);
		margin: 0 auto;
		padding: clamp(.75rem, 2.5vw, 1.3rem);
		overflow: auto;
		overscroll-behavior: contain;
		border: 1px solid #3f5262;
		border-radius: 1rem;
		background: #17212b;
		color: var(--color-ink);
		box-shadow: 0 1.1rem 4rem #05090edb;
	}
	@supports not selector(:popover-open) {
		.periodic-popover:not(.\:popover-open) { display: none; }
	}
	header { display: flex; justify-content: space-between; align-items: center; gap: .75rem; margin-block-end: .5rem; }
	h2 { font-size: 1.2rem; font-weight: 650; letter-spacing: -.025em; }
	.close, input, select { min-block-size: 2.6rem; border: 1px solid #40505d; border-radius: .5rem; background: #101923; color: inherit; }
	.close { min-inline-size: 2.6rem; cursor: pointer; font-size: 1.3rem; }
	.close:hover { border-color: var(--color-mint); }
	label, .recent span { color: var(--color-muted); font-size: .8rem; }
	input { display: block; inline-size: min(100%, 26rem); margin-block: .25rem .8rem; padding-inline: .65rem; }
	.group-picker, .recent { display: flex; flex-wrap: wrap; align-items: center; gap: .45rem; margin-block: .55rem; }
	select { padding-inline: .55rem; }
	.result { border: 1px solid color-mix(in oklab, var(--element-color) 28%, #324251); border-radius: .35rem;
		background: color-mix(in oklab, var(--element-color) 10%, #15212c); color: var(--element-color); cursor: pointer; }
	.result:hover, .result[aria-pressed='true'] { border-color: var(--element-color); background: color-mix(in oklab, var(--element-color) 21%, #15212c); }
	small { font: .65rem var(--font-mono); color: var(--color-muted); }
	.results { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr)); gap: .4rem; }
	.result { display: grid; grid-template-columns: 2rem 1fr auto; align-items: center; gap: .45rem; inline-size: 100%; min-block-size: 2.75rem; padding: .45rem .6rem; text-align: start; }
	.result strong { font-family: var(--font-mono); }
	.result span, .empty { font-size: .85rem; color: var(--color-ink); }
</style>
