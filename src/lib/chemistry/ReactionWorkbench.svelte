<script lang="ts">
	import { resolve } from '$app/paths';
	import { tick, type Snippet } from 'svelte';
	import LaboratoryWorkspace from '#lib/laboratory/LaboratoryWorkspace.svelte';
	import { formatQuantity } from './format.js';
	import { reactionEquation } from './reaction.js';
	import { experimentCollections, type ReactionCollection } from './reaction-experiments.js';
	import type { ReactionLaboratory } from './reaction-laboratory.svelte.js';
	import { ReactionStoryboard } from './reaction-storyboard.js';
	import ReactionElectronTransfer from './ReactionElectronTransfer.svelte';
	import ReactionInspector from './ReactionInspector.svelte';
	import ReactionPlayback from './ReactionPlayback.svelte';

	let { lab, collection, headerActions }: {
		lab: ReactionLaboratory;
		collection: ReactionCollection;
		headerActions: Snippet;
	} = $props();

	const id = $props.id();
	const experiment = $derived(lab.experiment(collection));
	const bench = $derived(lab.bench(collection));
	const reaction = $derived(bench.reaction);
	const mixture = $derived(bench.chamberMixture);
	const storyboard = $derived(reaction && ReactionStoryboard.fromReaction(reaction));
	const transfer = $derived(collection === 'redox' ? experiment.transfer : undefined);

	let pane = $state<'layers' | 'canvas' | 'inspector'>('canvas');
	let visualization = $state<'particles' | 'transfer' | 'equation'>();
	const view = $derived(visualization ?? (collection === 'redox' ? 'transfer' : 'particles'));
	let heading: HTMLHeadingElement;

	async function selectExperiment(next: string) {
		lab.select(collection, next);
		if (pane !== 'layers') return;
		pane = 'canvas';
		await tick();
		heading.focus({ preventScroll: true });
	}

	function showVisualization(next: typeof view) {
		visualization = next;
		pane = 'canvas';
	}
</script>

<LaboratoryWorkspace title="Laboratorio de Reacciones" icon="tabler:flask-2"
	backHref={resolve('/quimica/[unidad=reactionUnit]', { unidad: 'reacciones' })} layersLabel="Experimentos" inspectorLabel="Propiedades"
	{headerActions} bind:pane>
	{#snippet layers()}
		<ul class="experiment-list" aria-label="Experimentos disponibles" role="list">
			{#each experimentCollections[collection] as choice (choice.id)}
				<li>
					<button type="button" aria-pressed={choice.id === experiment.id} onclick={() => selectExperiment(choice.id)}>
						<iconify-icon icon={choice.icon} width="19" height="19" aria-hidden="true"></iconify-icon>
						<span><strong>{choice.name}</strong><small>{choice.id === 'peroxido' && collection === 'redox' ? 'Dismutación' : choice.category}</small></span>
					</button>
				</li>
			{/each}
		</ul>
	{/snippet}
	{#snippet canvas()}
		<div class="board">
			<header class="board-heading">
				<h2 bind:this={heading} tabindex="-1">{experiment.name}</h2>
				<p class="chem-hint">{experiment.description}</p>
			</header>
			{#if reaction}
				<p class="equation chem-formula"><span class="sr-only">Ecuación balanceada. </span>{reactionEquation(reaction)}</p>
			{/if}

			{#if view === 'transfer' && transfer}
				<ReactionElectronTransfer {transfer} progress={bench.progress} />
			{:else if view === 'particles' && storyboard}
				{#key experiment.id}
					{#await import('./ReactionScene.svelte')}
						<p class="chem-hint" role="status">Cargando la reacción 3D…</p>
					{:then { default: ReactionScene }}
						<ReactionScene {bench} {storyboard} controls={false} />
					{:catch}
						<p class="chem-hint" role="status">La vista 3D no está disponible. Puedes recorrer la ecuación y sus cantidades.</p>
					{/await}
				{/key}
			{/if}

			<div class="timeline">
				<label for={id + '-advance'}>Avance teórico</label>
				<span class="chem-mono" aria-hidden="true">{Math.round(bench.progress)} %</span>
				<input id={id + '-advance'} type="range" class="chem-range" min="0" max="100"
					value={Math.round(bench.progress)} aria-valuetext={Math.round(bench.progress) + ' por ciento'}
					oninput={event => bench.seek(event.currentTarget.valueAsNumber)} />
			</div>
			{#if reaction}
				<div class="composition">
					<dl>
						<dt>Reactivos que quedan</dt>
						{#each reaction.reactants as species, index (species.display)}
							<dd><span class="chem-formula">{species.display}</span> <span>{mixture ? formatQuantity(mixture.reactants[index].remaining) + ' mol' : '—'}</span></dd>
						{/each}
					</dl>
					<dl>
						<dt>Productos formados</dt>
						{#each reaction.products as species, index (species.display)}
							<dd><span class="chem-formula">{species.display}</span> <span>{mixture ? formatQuantity(mixture.products[index].moles) + ' mol' : '—'}</span></dd>
						{/each}
					</dl>
				</div>
			{/if}
		</div>
	{/snippet}
	{#snippet inspector()}
		{#key bench}<ReactionInspector {bench} electrons={transfer?.electrons} />{/key}
	{/snippet}
	{#snippet tools()}
		<div class="views" role="group" aria-label="Visualización de la reacción">
			{#if transfer}
				<button type="button" class="chem-button chem-preset" aria-pressed={view === 'transfer'} onclick={() => showVisualization('transfer')}>Transferencia</button>
			{:else}
				<button type="button" class="chem-button chem-preset" aria-pressed={view === 'equation'} onclick={() => showVisualization('equation')}>Cantidades</button>
			{/if}
			<button type="button" class="chem-button chem-preset" aria-pressed={view === 'particles'}
				onclick={() => showVisualization('particles')}>Partículas 3D</button>
		</div>
		<ReactionPlayback {bench} />
	{/snippet}
</LaboratoryWorkspace>

<style>
	.experiment-list { display: grid; align-content: start; gap: .28rem; padding: .6rem; }
	.experiment-list button {
		display: flex; align-items: center; gap: .55rem; inline-size: 100%; min-block-size: 3rem;
		padding: .4rem .5rem; border: 1px solid transparent; border-radius: .47rem; text-align: start;
	}
	.experiment-list button:hover { background: #203041; }
	.experiment-list button[aria-pressed='true'] { border-color: #74ad9c; background: #203b3c; }
	.experiment-list iconify-icon { flex: none; inline-size: 19px; color: var(--workbench-accent); }
	.experiment-list strong, .experiment-list small { display: block; }
	.experiment-list strong { font-size: .83rem; font-weight: 640; line-height: 1.25; }
	.experiment-list small { color: var(--workbench-muted); font-size: .73rem; }
	.board {
		display: grid; align-content: start; gap: .65rem; min-inline-size: 0; overflow: auto;
		padding: clamp(.7rem, 2vw, 1.5rem); background: linear-gradient(153deg, #1a2640, #101824 65%);
	}
	.board-heading h2 { margin-block-end: .24rem; }
	.equation {
		min-inline-size: 0; padding: .67rem .75rem; border: 1px solid var(--lab-edge); border-radius: .6rem;
		background: var(--lab-recess); color: var(--lab-accent); font-weight: 650; overflow-wrap: anywhere;
	}
	.timeline { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: .05rem .5rem; font-size: .86rem; }
	.timeline span { color: var(--lab-accent); }
	.timeline input { grid-column: 1 / -1; min-block-size: 2.75rem; }
	.composition { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .5rem; }
	.composition dl {
		padding: .55rem .65rem; border: 1px solid var(--lab-edge); border-radius: .55rem;
		background: var(--lab-recess); font-size: .86rem;
	}
	.composition dt { margin-block-end: .2rem; color: var(--lab-dim); font-size: .78rem; }
	.composition dd { display: flex; flex-wrap: wrap; justify-content: space-between; gap: .15rem .4rem; }
	.views { display: flex; flex-wrap: wrap; justify-content: center; gap: .25rem; }
	.views button { min-block-size: 2.75rem; }
</style>
