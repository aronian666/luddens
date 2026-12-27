<script lang="ts">
	import { tick, type Snippet } from 'svelte';
	import LaboratoryWorkspace from '#lib/laboratory/LaboratoryWorkspace.svelte';
	import { indicatorColor, maximumConcentration, maximumVolumeMl } from './acid-base.js';
	import type { SolutionField } from './acid-bench.svelte.js';
	import { displayFormula, formatDecimal, formatQuantity } from './format.js';
	import { dilutionMl, phSamples, type PhLaboratory, type PhSample } from './ph-laboratory.svelte.js';
	import LabDecimalField from './LabDecimalField.svelte';
	import PhScale from './PhScale.svelte';
	import TitrationPlot from './TitrationPlot.svelte';

	let { lab, headerActions, backHref }: { backHref: string; lab: PhLaboratory; headerActions: Snippet } = $props();
	let pane = $state<'canvas' | 'layers' | 'inspector'>('canvas');
	let heading: HTMLHeadingElement;
	let inputVersion = $state(0);
	const conditions = { acidic: 'Ácida', neutral: 'Neutra', basic: 'Básica' };
	const decimals = new Intl.NumberFormat('es', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
	const reading = $derived(lab.reading);
	const equivalence = $derived(lab.equivalenceMl);
	const volume = $derived(lab.totalVolume);
	const volumesMessage = 'Usa de 0 a ' + maximumVolumeMl + ' mL.';
	const concentrationMessage = 'Usa de 0 a ' + maximumConcentration + ' mol/L.';

	async function select(sample: PhSample) {
		if (sample !== lab.sample) {
			lab.select(sample);
			inputVersion++;
		}
		if (pane !== 'layers') return;
		pane = 'canvas';
		await tick();
		heading.focus({ preventScroll: true });
	}
</script>

<LaboratoryWorkspace title="Laboratorio de Disoluciones" icon="tabler:droplet"
	{backHref} {headerActions} layersLabel="Muestras" inspectorLabel="Cantidades" bind:pane>
	{#snippet layers()}
		<div class="side-panel">
			<p class="solvent"><span>Solvente</span><strong>Agua <span class="chem-formula">H₂O</span></strong></p>
			<h2>Muestras iniciales</h2>
			<ul class="solutes" role="list" aria-label="Muestras de pH">
				{#each phSamples as sample (sample.id)}
					<li>
						<button type="button" class="chem-button chem-preset" aria-pressed={lab.sample === sample}
							onclick={() => select(sample)}>
							<strong class="chem-formula">{sample.formula}</strong><span>{sample.name}</span>
						</button>
					</li>
				{/each}
			</ul>
		</div>
	{/snippet}
	{#snippet canvas()}
		<div class="board">
			<header>
				<h2 bind:this={heading} tabindex="-1">pH de la disolución</h2>
				<p class="chem-hint">Modelo de una disolución acuosa a 25 °C.</p>
			</header>
			<div class="indicator" style:--indicator={reading ? indicatorColor(reading.pH) : '#a3b3c7'}>
				<div class="glass" aria-hidden="true">
					<div class="rim"></div>
					{#if volume}
						<div class="liquid" style:block-size={Math.min(92, 12 + 72 * Math.sqrt(volume / 250)) + '%'}></div>
					{/if}
				</div>
				<div class="readout">
					<p class="ph-reading chem-mono"><span>pH</span> {reading ? decimals.format(reading.pH) : '—'}</p>
					{#if reading}
						<p class="condition">
							{conditions[reading.condition]}{reading.atEquivalence ? ' · Punto de equivalencia' : ''}
						</p>
					{:else}
						<p class="chem-hint">{lab.hasVolumes ? 'Comprueba las cantidades de la disolución.' : 'Añade agua, ácido o base para medir el pH.'}</p>
					{/if}
					<PhScale ph={reading?.pH} />
					<dl class="readings">
						<div><dt>Volumen total</dt><dd>{volume === undefined ? '—' : formatDecimal(volume) + ' mL'}</dd></div>
						<div><dt>Concentración de H₃O⁺</dt><dd>{lab.hydronium === undefined ? '—' : formatQuantity(lab.hydronium) + ' mol/L'}</dd></div>
					</dl>
				</div>
			</div>
			{#if equivalence !== undefined && lab.curve.length}
				<section class="curve" aria-label="Curva de titulación">
					<h3>Curva de titulación</h3>
					<TitrationPlot curve={lab.curve} end={lab.curveEnd} {equivalence}
						current={reading && lab.baseVolume !== undefined ? { volume: lab.baseVolume, pH: reading.pH } : undefined} />
				</section>
			{/if}
		</div>
	{/snippet}
	{#snippet inspector()}
		<div class="side-panel quantities">
			{#key inputVersion}
				<fieldset>
					<legend>{lab.acid.name} <span class="chem-formula">{displayFormula(lab.acid.formula)}</span></legend>
					{@render field('acidVolume', 'Volumen de ácido', 'mL', volumesMessage)}
					{@render field('acidMolarity', 'Concentración de ácido', 'mol/L', concentrationMessage)}
				</fieldset>
				<fieldset>
					<legend>{lab.base.name} <span class="chem-formula">{lab.base.formula}</span></legend>
					{@render field('baseVolume', 'Volumen de base', 'mL', volumesMessage)}
					{@render field('baseMolarity', 'Concentración de base', 'mol/L', concentrationMessage)}
				</fieldset>
				<fieldset>
					<legend>Agua para diluir</legend>
					{@render field('waterVolume', 'Volumen de agua añadida', 'mL', volumesMessage)}
				</fieldset>
			{/key}
		</div>
	{/snippet}
	{#snippet tools()}
		<button type="button" class="chem-button chem-primary" disabled={!lab.canDilute}
			onclick={() => { lab.dilute(); pane = 'canvas'; }}>Añadir {dilutionMl} mL de agua</button>
		{#if equivalence !== undefined && equivalence <= maximumVolumeMl}
			<button type="button" class="chem-button chem-preset"
				onclick={() => { lab.reachEquivalence(); pane = 'canvas'; }}>Ir a equivalencia</button>
		{/if}
		<button type="button" class="chem-button chem-preset" onclick={() => { lab.reset(); inputVersion++; }}>Reiniciar</button>
	{/snippet}
</LaboratoryWorkspace>

{#snippet field(key: SolutionField, label: string, unit: string, error: string)}
	<LabDecimalField {label} {unit} {error} value={lab.inputs[key]} valid={lab.isValid(key)}
		onChange={value => lab.setField(key, value)} />
{/snippet}

<style>
	.side-panel { display: grid; align-content: start; gap: .65rem; padding: .8rem; min-inline-size: 0; }
	.side-panel h2 { font-size: .88rem; }
	.solvent { display: grid; gap: .12rem; padding-block-end: .55rem; border-block-end: 1px solid var(--workbench-border); }
	.solvent > span { color: var(--lab-dim); font-size: .78rem; }
	.solvent strong span { color: var(--lab-accent); font-size: .85rem; }
	.solutes, fieldset { display: grid; min-inline-size: 0; gap: .45rem; }
	.solutes button {
		display: grid; justify-items: start; align-content: center; inline-size: 100%;
		gap: .1rem; padding-inline: .6rem; text-align: start; line-height: 1.25;
	}
	.solutes strong { color: var(--lab-accent); }
	.solutes span { font-size: .76rem; }
	.quantities { gap: .9rem; }
	legend { margin-block-end: .45rem; font-size: .88rem; font-weight: 650; }
	legend span { margin-inline-start: .3rem; color: var(--lab-accent); font-size: .8rem; }
	.board {
		display: grid; align-content: start; gap: .92rem; padding: clamp(.72rem, 2vw, 1.5rem);
		min-inline-size: 0; overflow: auto; container-type: inline-size;
		background: radial-gradient(ellipse at 36% 18%, #233752, #101824 75%);
	}
	.board header p { margin-block-start: .25rem; }
	.indicator {
		--indicator-ink: color-mix(in srgb, var(--indicator) 54%, #f4f9ff);
		display: grid; grid-template-columns: minmax(5rem, .75fr) minmax(0, 2fr); align-items: center; gap: clamp(.7rem, 3cqi, 1.3rem);
		padding: clamp(.75rem, 3cqi, 1.25rem); border: 1px solid var(--lab-edge);
		border-radius: .75rem; background: var(--lab-surface);
	}
	.glass {
		position: relative; display: grid; align-items: end; inline-size: min(100%, 9rem); block-size: clamp(6rem, 24cqi, 11rem);
		margin-inline: auto; overflow: hidden; border: 1px solid #b6cde6; border-radius: .35rem .35rem 1rem 1rem;
		background: linear-gradient(100deg, #b8d3f12c, #c1e5ff08 48%, #b8d3f12c);
	}
	.rim { position: absolute; z-index: 1; inset: 0 0 auto; block-size: .18rem; background: #b6cde6; }
	.liquid {
		border-block-start: 1px solid var(--indicator);
		background: linear-gradient(to top, color-mix(in srgb, var(--indicator) 65%, #192742), color-mix(in srgb, var(--indicator) 45%, #192742));
	}
	.ph-reading { color: var(--indicator-ink); font-size: clamp(1.8rem, 8cqi, 3.5rem); font-weight: 700; line-height: 1.15; }
	.ph-reading span { font-size: .49em; }
	.condition { color: var(--indicator-ink); font-size: .87rem; font-weight: 650; }
	.readings { display: flex; flex-wrap: wrap; gap: .5rem 1.3rem; }
	.readings dt { color: var(--lab-dim); font-size: .73rem; }
	.readings dd { font: 600 .85rem var(--font-mono); }
	.curve { min-inline-size: 0; }
	.curve h3 { font-size: .94rem; }
	@container (max-width: 24rem) {
		.indicator { grid-template-columns: minmax(0, 1fr); }
		.glass { inline-size: 5rem; block-size: 5.5rem; }
	}
	@media (max-width: 31rem) {
		.chem-button { min-inline-size: 0; padding-inline: .48rem; font-size: .77rem; }
	}
	@media (prefers-reduced-motion: no-preference) { .liquid { transition: block-size .18s ease; } }
</style>
