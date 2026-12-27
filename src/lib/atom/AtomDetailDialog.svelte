<script lang="ts">
	import { tick } from 'svelte';
	import AtomInspector from './AtomInspector.svelte';
	import AtomOrbitalScene from './AtomOrbitalScene.svelte';
	import AtomShellDiagram from './AtomShellDiagram.svelte';
	import { elementCategoryLabels, type PeriodicAtom } from './elements.js';
	import { AtomExplorer } from './explorer.svelte.js';

	const views = [
		{ id: 'rings', label: 'Anillos 2D', icon: 'tabler:planet' },
		{ id: 'orbitals', label: 'Orbitales 3D', icon: 'tabler:orbit' }
	] as const;
	const descriptionId = $props.id();
	let dialog: HTMLDialogElement;
	let explorer = $state.raw<AtomExplorer>();
	let view = $state<(typeof views)[number]['id']>('rings');
	let ringMotion = $state(false);

	export async function inspect(atom: PeriodicAtom, charge = 0) {
		explorer = new AtomExplorer(atom);
		if (charge !== 0) explorer.charge = charge;
		view = 'rings';
		ringMotion = false;
		await tick();
		if (dialog?.isConnected && !dialog.open) dialog.showModal();
	}

	function closed() {
		if (!dialog.open) explorer = undefined;
	}
</script>

<dialog bind:this={dialog} aria-labelledby="selected-element" closedby="any" onclose={closed}>
	{#if explorer}
		<header class="detail-header element-category" data-category={explorer.atom.category}>
			<span class="symbol" aria-hidden="true">{explorer.atom.symbol}</span>
			<div>
				<h1 id="selected-element">{explorer.atom.name}</h1>
				<p>Z {explorer.protons} · {elementCategoryLabels[explorer.atom.category]}{explorer.atom.isIon ? ' · Ion' : ''}{explorer.atom.hasAlternateMass ? ' · Isótopo' : ''}</p>
			</div>
			<form method="dialog">
				<!-- svelte-ignore a11y_autofocus (Native dialog moves focus to its close button when opened.) -->
				<button class="close" type="submit" aria-label="Cerrar detalle del átomo" autofocus>
					<span aria-hidden="true">×</span>
				</button>
			</form>
		</header>

		<div class="detail-body">
			<div class="model">
				<div class="views" role="group" aria-label="Modelo del átomo">
					{#each views as option (option.id)}
						<button type="button" aria-pressed={view === option.id} onclick={() => view = option.id}>
							<iconify-icon icon={option.icon} width="17" height="17" aria-hidden="true"></iconify-icon>
							{option.label}
						</button>
					{/each}
				</div>
				{#if view === 'rings'}
					<div class="rings">
						<div class="shell-figure" role="img" aria-label={'Anillos de ' + explorer.atom.name} aria-describedby={descriptionId}>
							<AtomShellDiagram shells={explorer.atom.electronShells} {descriptionId} playing={ringMotion} />
						</div>
						<p>Cada punto representa un electrón</p>
						{#if explorer.atom.electrons}
							<button class="motion" type="button" onclick={() => ringMotion = !ringMotion}>{ringMotion ? 'Pausar anillos' : 'Animar anillos'}</button>
						{/if}
					</div>
				{:else}
					<AtomOrbitalScene {explorer} />
				{/if}
			</div>
			<aside class="properties" aria-label="Propiedades del átomo">
				<AtomInspector {explorer} viewingOrbitals={view === 'orbitals'} />
			</aside>
		</div>
	{/if}
</dialog>

<style>
	dialog {
		--workbench-border: #2e4050;
		--workbench-muted: #a5b6c3;
		--workbench-accent: #a0efd4;
		position: fixed; inset: 0; margin: auto;
		inline-size: min(72rem, calc(100% - 2rem)); max-inline-size: none;
		block-size: min(46rem, calc(100dvh - 2rem)); max-block-size: none;
		border: 1px solid #415768; border-radius: 1rem;
		background: #151f2a; color: var(--color-ink); box-shadow: 0 1.4rem 6rem #03080dc9;
	}
	dialog[open] { display: grid; grid-template-rows: auto minmax(0, 1fr); }
	dialog:modal { overscroll-behavior: contain; }
	dialog::backdrop { background: #070e17cd; overflow: hidden; overscroll-behavior: contain; }
	.detail-header {
		display: flex; align-items: center; gap: .85rem; padding: .8rem 1rem;
		border-block-end: 1px solid var(--workbench-border); background: #182430;
	}
	.symbol {
		display: grid; place-items: center; inline-size: 3rem; block-size: 3rem; flex: none;
		border: 1px solid color-mix(in oklab, var(--element-color) 40%, #293d4d); border-radius: .55rem;
		color: var(--element-color); background: #20303e; font: 650 1.55rem var(--font-mono);
	}
	h1 { color: #f0f6f8; font-size: clamp(1.25rem, 2vw, 1.65rem); font-weight: 680; line-height: 1.2; }
	.detail-header p { margin-block-start: .25rem; color: var(--workbench-muted); font-size: .8rem; }
	form { margin-inline-start: auto; }
	.close, .motion {
		display: grid; place-items: center; min-block-size: 2.75rem; min-inline-size: 2.75rem;
		border: 1px solid var(--workbench-border); border-radius: .5rem; background: #15212c; color: #e4edf3; cursor: pointer;
	}
	.close:hover, .motion:hover { border-color: var(--workbench-accent); color: var(--workbench-accent); }
	.close { font: 400 1.65rem/1 var(--font-sans); }
	.detail-body {
		display: grid; grid-template-columns: minmax(0, 1fr) minmax(17rem, 29%);
		min-block-size: 0; overflow: auto; overscroll-behavior: contain;
	}
	.model { display: grid; grid-template-rows: auto minmax(0, 1fr); min-inline-size: 0; min-block-size: 0; }
	.views { display: flex; flex-wrap: wrap; gap: .3rem; padding: .55rem; border-block-end: 1px solid var(--workbench-border); }
	.views button {
		display: inline-flex; align-items: center; justify-content: center; gap: .35rem; min-block-size: 2.5rem;
		padding-inline: .65rem; border: 1px solid transparent; border-radius: .4rem;
		color: var(--workbench-muted); font-size: .78rem; font-weight: 650; cursor: pointer;
	}
	.views button:hover { color: #fff; }
	.views button[aria-pressed="true"] { border-color: #426158; background: #253d3b; color: var(--workbench-accent); }
	.properties { min-inline-size: 0; padding-block-start: .65rem; border-inline-start: 1px solid var(--workbench-border); overflow: auto; }
	.rings {
		display: grid; grid-template-rows: minmax(0, 1fr) auto auto; align-items: center; justify-items: center; gap: .55rem;
		min-block-size: 0; padding: .75rem; background: radial-gradient(ellipse at 50% 45%, #1f303d, #101923 78%);
	}
	.shell-figure { inline-size: 100%; block-size: 100%; min-block-size: 0; }
	.rings p { color: var(--workbench-muted); font-size: .76rem; text-align: center; }
	.motion { padding-inline: .75rem; font-size: .77rem; font-weight: 650; }
	@media (prefers-reduced-motion: reduce) { .motion { display: none; } }
	@media (max-width: 44rem) {
		dialog { inline-size: calc(100% - 1rem); block-size: calc(100dvh - 1rem); border-radius: .8rem; }
		.detail-header { padding: .6rem .8rem; }
		.detail-body { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto auto; }
		.model { block-size: clamp(21rem, 55dvh, 30rem); }
		.views { padding: .4rem; }
		.views button { flex: 1; min-block-size: 2.75rem; padding-inline: .25rem; font-size: .74rem; }
		.properties { border-inline-start: 0; border-block-start: 1px solid var(--workbench-border); overflow: visible; }
	}
	@media (max-width: 23rem) { .views button iconify-icon { display: none; } }
</style>
