<script lang="ts">
	import type { Snippet } from 'svelte';
	import { formatQuantity } from '#lib/chemistry/format.js';
	import LaboratoryWorkspace from '#lib/laboratory/LaboratoryWorkspace.svelte';
	import { solutes, type MolarityLaboratory, type Solution } from './molarity.svelte.js';

	let { lab, headerActions, backHref }: { backHref: string; lab: MolarityLaboratory; headerActions: Snippet } = $props();
	const id = $props.id();
	let pane = $state<'layers' | 'canvas' | 'inspector'>('canvas');
	let seed = 42;
	function scatter() {
		seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
		return (8 + seed / 2 ** 32 * 82) + '%';
	}
	const particles = Array.from({ length: 50 }, () => ({ x: scatter(), y: scatter() }));
</script>

{#snippet cylinder(label: string, solution: Solution)}
	<article class="sample">
		<header>
			<h3>{label}</h3>
			<strong>{formatQuantity(solution.molarity)} <small>mol/L</small></strong>
		</header>
		<div class="glass" aria-hidden="true">
			<div class="scale">
				{#each [1000, 750, 500, 250] as ml (ml)}<span>{ml}</span>{/each}
			</div>
			<div class="liquid" style:--fill={(100 * solution.volumeMl / lab.maxVolume) + '%'}>
				{#each particles.slice(0, Math.round(solution.moles * 100)) as particle (particle)}
					<span class="particle" style:inset-inline-start={particle.x} style:inset-block-end={particle.y}></span>
				{/each}
			</div>
		</div>
		<p class="substitution">{formatQuantity(solution.moles)} mol ÷ {formatQuantity(solution.volumeLiters)} L</p>
	</article>
{/snippet}

<LaboratoryWorkspace title="Laboratorio de Molaridad" icon="tabler:flask-2"
	{backHref} {headerActions} bind:pane layersLabel="Solutos" inspectorLabel="Cantidades">
	{#snippet layers()}
		<fieldset class="side-panel">
			<legend class="sr-only">Soluto en agua</legend>
			<h2>Solutos</h2>
			{#each solutes as solute (solute.formula)}
				<div class="choice">
					<input class="sr-only" id={id + '-' + solute.formula} type="radio" name={id + '-solute'}
						value={solute.formula} checked={lab.solute === solute} onchange={() => lab.selectSolute(solute.formula)} />
					<label for={id + '-' + solute.formula} style:--solute={solute.color}>
						<strong>{solute.display}</strong>
						<span>{solute.name}</span>
					</label>
				</div>
			{/each}
		</fieldset>
	{/snippet}

	{#snippet canvas()}
		<div class="stage" style:--solute={lab.solute.color}>
			<div class="stage-content">
				<header class="stage-header">
					<h2>{lab.solute.name} en agua</h2>
					<p>Molaridad = moles de soluto ÷ litros de solución</p>
				</header>
				<div class="samples">
					{@render cylinder('Referencia', lab.reference)}
					{@render cylinder('Solución actual', lab.solution)}
				</div>
				<p class="legend"><span aria-hidden="true"></span> Los puntos representan la cantidad de soluto. La escala del recipiente está en mL.</p>
			</div>
		</div>
	{/snippet}

	{#snippet inspector()}
		<div class="side-panel">
			<h2>Cantidades</h2>
			<div class="measure">
				<label for={id + '-moles'}>Cantidad de soluto</label>
				<output for={id + '-moles'}>{formatQuantity(lab.solution.moles)} mol</output>
				<input id={id + '-moles'} name="moles" type="range" min="0" max={lab.maxMoles} step="0.01" value={lab.solution.moles}
					aria-valuetext={formatQuantity(lab.solution.moles) + ' moles'}
					oninput={event => lab.setMoles(event.currentTarget.valueAsNumber)} />
			</div>
			<div class="measure">
				<label for={id + '-volume'}>Volumen final de la solución</label>
				<output for={id + '-volume'}>{lab.solution.volumeMl} mL</output>
				<input id={id + '-volume'} name="volume" type="range" min={lab.minVolume} max={lab.maxVolume} step="10" value={lab.solution.volumeMl}
					aria-valuetext={lab.solution.volumeMl + ' mililitros'}
					oninput={event => lab.setVolume(event.currentTarget.valueAsNumber)} />
			</div>
			<dl class="conversion">
				<div><dt>Masa molar</dt><dd>{formatQuantity(lab.solute.molarMass)} g/mol</dd></div>
				<div><dt>Masa de soluto</dt><dd>{formatQuantity(lab.grams)} g</dd></div>
				<div><dt>Molaridad</dt><dd>{formatQuantity(lab.solution.molarity)} mol/L</dd></div>
			</dl>
		</div>
	{/snippet}

	{#snippet tools()}
		<button type="button" class="atom-control" onclick={() => { lab.saveReference(); pane = 'canvas'; }}>Fijar referencia</button>
		<button type="button" class="atom-control dilute" disabled={!lab.canDoubleVolume}
			onclick={() => { lab.doubleVolume(); pane = 'canvas'; }}>Duplicar volumen</button>
		<button type="button" class="atom-control" onclick={() => lab.reset()}>Reiniciar</button>
	{/snippet}
</LaboratoryWorkspace>

<style>
	.side-panel { display: grid; gap: .65rem; min-inline-size: 0; padding: .85rem; }
	.side-panel h2 { padding-block-end: .5rem; border-block-end: 1px solid var(--workbench-border); font-weight: 650; }
	.choice label {
		display: grid; gap: .12rem; min-block-size: 3rem; padding: .5rem .65rem; border: 1px solid var(--workbench-border);
		border-radius: .55rem; background: var(--workbench-base); cursor: pointer; font-size: .84rem;
	}
	.choice strong { color: var(--solute); font: 650 1rem var(--font-mono); }
	.choice input:checked + label, .choice label:hover { border-color: var(--solute); }
	.choice input:checked + label { background: color-mix(in srgb, var(--solute) 13%, var(--workbench-base)); }
	.choice input:focus-visible + label { outline: 2px solid var(--color-focus); outline-offset: 2px; }
	.measure { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: start; gap: .2rem .45rem; font-size: .87rem; }
	.measure output { color: var(--workbench-accent); font: 600 .88rem var(--font-mono); }
	.measure input { grid-column: 1 / -1; inline-size: 100%; min-block-size: 3rem; accent-color: var(--workbench-accent); }
	.conversion { display: grid; gap: .45rem; font-size: .83rem; }
	.conversion div { display: flex; flex-wrap: wrap; justify-content: space-between; gap: .15rem .4rem; padding-block: .55rem; border-block-start: 1px solid var(--workbench-border); }
	.conversion dt { color: var(--workbench-muted); }
	.conversion dd { font: 580 .87rem var(--font-mono); }
	.stage {
		display: grid; align-items: safe center; overflow: auto; container-type: inline-size;
		background: radial-gradient(ellipse at 55% 90%, #243743, transparent 78%),
			radial-gradient(circle, #95a9c033 1px, transparent 1.2px) 0 0 / 20px 20px, #101924;
	}
	.stage-content { inline-size: min(100%, 47rem); margin-inline: auto; padding: clamp(.65rem, 3cqi, 1.5rem); }
	.stage-header { margin-block-end: .9rem; }
	.stage-header h2 { font-size: clamp(1.1rem, 4cqi, 1.65rem); font-weight: 680; text-wrap: balance; }
	.stage-header p, .legend { color: #b6c9d5; font-size: .84rem; }
	.samples { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: clamp(.4rem, 2cqi, 1rem); }
	.sample {
		display: grid; align-content: space-between; gap: .85rem; min-inline-size: 0; padding: clamp(.5rem, 2.6cqi, 1.2rem);
		border: 1px solid #425968; border-radius: .9rem; background: #141f2bd9;
	}
	.sample h3 { color: #b6c9d5; font-size: .8rem; font-weight: 600; }
	.sample strong { display: block; color: var(--solute); font: 650 clamp(1.1rem, 4.6cqi, 2.15rem) var(--font-mono); }
	.sample small { font-size: max(.67rem, .47em); }
	.glass {
		position: relative; isolation: isolate; display: grid; align-items: end; inline-size: min(100%, 10rem);
		block-size: clamp(8rem, 27cqi, 14rem); margin-inline: auto;
		border: 1px solid #9ab9ce; border-block-start: 0; border-radius: 0 0 .85rem .85rem; overflow: hidden;
		background: linear-gradient(90deg, #bdddfb16, transparent 45%, #bfe5ff12);
	}
	.scale {
		position: absolute; inset: 0 0 auto auto; block-size: 100%; display: grid; grid-template-rows: repeat(4, 1fr);
		color: #dbe7ee; font: .66rem var(--font-mono); z-index: 1;
	}
	.scale span { display: flex; align-items: flex-start; gap: .13rem; }
	.scale span::after { content: ''; inline-size: .45rem; border-block-start: 1px solid #c8dded; }
	.liquid {
		position: relative; block-size: var(--fill); border-block-start: 2px solid color-mix(in srgb, var(--solute) 65%, #c9e4ef);
		background: linear-gradient(0deg, color-mix(in srgb, var(--solute) 35%, #142a3d), #254557);
	}
	.particle, .legend span {
		inline-size: .35rem; block-size: .35rem; border-radius: 50%; background: var(--solute);
		box-shadow: 0 0 .32rem color-mix(in srgb, var(--solute) 50%, transparent);
	}
	.particle { position: absolute; }
	.substitution { color: #e3edf1; font: 550 .78rem/1.45 var(--font-mono); text-align: center; }
	.legend { display: flex; gap: .45rem; align-items: baseline; margin-block-start: .7rem; }
	.legend span { flex: none; }
	button.dilute:enabled { border-color: var(--color-selection); color: var(--color-mint); background: var(--color-selected); }
	@media (pointer: coarse) { button { min-block-size: 3rem; } }
	@media (prefers-reduced-motion: no-preference) { .liquid { transition: block-size .22s ease-out; } }
</style>
