<script lang="ts">
	import { resolve } from '$app/paths';
	import LaboratoryWorkspace from '#lib/laboratory/LaboratoryWorkspace.svelte';
	import PeriodicTable from '#lib/laboratory/PeriodicTable.svelte';
	import { avogadro, countingGroups, type MoleLaboratory, samples } from '#lib/moles/laboratory.svelte.js';

	let { lab }: { lab: MoleLaboratory } = $props();
	const individualCount = $derived(lab.group.id === 'mol' ? 0 : lab.group.count);
</script>

<svelte:head>
	<title>Contar partículas · Laboratorio de Moles · Luddens</title>
	<meta name="description" content="Compara una docena, una centena y un mol en el mismo recipiente." />
</svelte:head>

{#snippet scientificCount()}
	<span aria-hidden="true">{avogadro.coefficient} × 10<sup>{avogadro.exponent}</sup></span>
	<span class="sr-only">{avogadro.coefficient} por diez elevado a {avogadro.exponent}</span>
{/snippet}

<LaboratoryWorkspace title="Laboratorio de Moles" icon="tabler:scale"
	backHref={resolve('/quimica/moles')} layersLabel="Muestras" inspectorLabel="Unidad de conteo">
	{#snippet layers()}
		<div class="sidebar">
			<h2>Muestra en la mesa</h2>
			<p class="current" style:--sample={lab.sample.color}><strong>{lab.sample.symbol}</strong>{lab.sample.particles}</p>
			<fieldset>
				<legend>Muestras rápidas</legend>
				<div class="choices">
					{#each Object.entries(samples) as [id, sample] (id)}
						<button type="button" class="atom-control sample" aria-pressed={lab.sampleId === id}
							onclick={() => lab.sampleId = id as keyof typeof samples}>
							<strong style:color={sample.color}>{sample.symbol}</strong> {sample.particles}
						</button>
					{/each}
				</div>
			</fieldset>
			<PeriodicTable selected={lab.atomicNumber} onSelect={atom => lab.chooseElement(atom)} />
		</div>
	{/snippet}
	{#snippet canvas()}
		<div class="readout">
			<figure class="scene" style:--sample={lab.sample.color}>
				<div class="scene-header">
					<h2>Recipiente</h2>
					<span class="formula" aria-hidden="true">{lab.sample.symbol}</span>
				</div>
				<div class="stage" aria-hidden="true">
					<div class="vessel">
						<div class="glass-marks"></div>
						{#key lab.group.id}
							{#if individualCount}
								<div class="particles" class:hundred={lab.group.id === 'centena'}>
									{#each { length: individualCount } as _, i (i)}
										<span class="particle"></span>
									{/each}
								</div>
							{:else}
								<div class="cloud"></div>
							{/if}
						{/key}
					</div>
				</div>
				<figcaption>
					{individualCount ? 'Cada punto representa una partícula.' : 'Nube simbólica para representar el mol.'}
				</figcaption>
			</figure>
			<div class="result">
				<p role="status" aria-atomic="true">
					<span>{lab.group.label} de {lab.sample.particles}</span>
					<strong>
						<span aria-hidden="true">=</span><span class="sr-only">equivale a</span>
						{#if lab.group.id === 'mol'}{@render scientificCount()}{:else}{lab.group.count}{/if}
					</strong>
					<span>{lab.sample.particles}</span>
				</p>
				{#if lab.group.id === 'mol'}
					<p class="exact">
						<span>Número de Avogadro escrito completo</span>
						<span>{avogadro.exact}</span>
					</p>
				{/if}
			</div>
		</div>
	{/snippet}
	{#snippet inspector()}
		<div class="sidebar">
			<h2>Propiedades</h2>
			<fieldset>
				<legend>Unidad de conteo</legend>
				<div class="choices">
					{#each countingGroups as group (group.id)}
						<label for={'group-' + group.id} class="choice">
							<input id={'group-' + group.id} type="radio" name="counting-group"
								value={group.id} checked={lab.group === group} onchange={() => (lab.group = group)} />
							<span>{group.label}</span>
							<span class="choice-count">
								{#if group.id === 'mol'}{@render scientificCount()}{:else}{group.count}{/if}
							</span>
						</label>
					{/each}
				</div>
			</fieldset>
			<p class="note">Una docena significa 12 y una centena significa 100. «1 mol» también es una forma corta de escribir una cantidad fija.</p>
		</div>
	{/snippet}
</LaboratoryWorkspace>

<style>
	.sidebar { --gold: var(--color-warning); display: grid; gap: 1rem; padding: .9rem; }
	.sidebar h2 { padding-block-end: .65rem; border-block-end: 1px solid var(--workbench-border); }
	.choices { display: grid; gap: .5rem; }
	fieldset { min-inline-size: 0; }
	legend { margin-block-end: .5rem; font-size: .85rem; font-weight: 630; }
	.current, .sample { display: flex; align-items: center; gap: .4rem; font-size: .81rem; text-align: start; }
	.current strong, .sample strong { font: 650 .95rem var(--font-mono); }
	.current strong { color: var(--sample); }
	.sample[aria-pressed="true"] { border-color: var(--workbench-accent); }
	.note { color: var(--color-muted); font-size: .84rem; }
	.readout {
		--gold: var(--color-warning);
		display: grid; grid-template-rows: minmax(min-content, 1fr) auto; min-inline-size: 0; overflow: auto;
		background: var(--color-panel);
	}
	.choice {
		display: flex; flex-wrap: wrap; align-items: center; gap: .2rem .55rem; min-block-size: 2.75rem;
		padding: .5rem .65rem; border: 1px solid var(--color-line); border-radius: .6rem;
		background: var(--color-page); cursor: pointer; font-size: .88rem; font-weight: 630;
	}
	.choice:hover, .choice:has(input:checked) { border-color: var(--gold); }
	.choice:has(input:checked) { background: #2b2721; color: var(--gold); }
	.choice-count { margin-inline-start: auto; font: 550 .77rem var(--font-mono); white-space: nowrap; }
	.scene {
		--glass: #8aa5ac;
		display: grid; gap: .45rem; padding: clamp(.85rem, 2.5vw, 1.2rem);
		align-content: space-between;
		background: radial-gradient(circle, #93bdcf24 1px, transparent 1.25px) center / 17px 17px,
			radial-gradient(ellipse at 50% 90%, #20343b, #101a20 70%);
	}
	.scene-header { display: flex; align-items: center; justify-content: space-between; gap: .5rem; }
	h2 { font-size: .95rem; font-weight: 650; }
	.formula {
		padding: .22rem .48rem; border: 1px solid var(--color-line); border-radius: .4rem;
		background: var(--color-page); color: var(--sample); font: 600 .8rem var(--font-mono);
	}
	.stage { display: grid; place-items: center; padding-block: .65rem .45rem; }
	.vessel {
		position: relative; isolation: isolate; display: grid; align-items: end; justify-items: center;
		inline-size: min(100%, 14.5rem); block-size: 11.6rem; padding: 0 1.85rem 1.35rem 1rem;
	}
	.vessel::before, .vessel::after { content: ''; position: absolute; }
	.vessel::before {
		z-index: -1; inset: .8rem .25rem 0;
		border: 1px solid var(--glass); border-block-start: 0; border-radius: 0 0 22% 22% / 0 0 15% 15%;
		background: linear-gradient(90deg, #afd2dd26, #bfeafa08 36%, transparent 65%, #adcddd20);
		box-shadow: inset 0 -.36rem #a3c2ce20, 0 1.2rem 1.65rem -.95rem #0008;
	}
	.vessel::after {
		inset: 0 0 auto; block-size: 1.65rem; border: 1px solid var(--glass);
		border-radius: 50%; background: #0d181d; box-shadow: inset 0 -.22rem #aac7d731;
	}
	.glass-marks {
		position: absolute; inset: 2.7rem 1rem 1.65rem auto; inline-size: .65rem;
		background: repeating-linear-gradient(to top, #a9c5c56b 0 1px, transparent 1px .85rem);
	}
	.particles {
		--dot: clamp(.45rem, 2.8vw, .66rem);
		display: grid; grid-template-columns: repeat(6, var(--dot)); gap: .21rem;
	}
	.particles.hundred { grid-template-columns: repeat(10, var(--dot)); }
	.particle {
		aspect-ratio: 1; border-radius: 50%;
		background: radial-gradient(circle at 37% 29%, #fff, var(--sample) 38%, color-mix(in srgb, var(--sample), #0d181d) 91%);
	}
	.cloud {
		inline-size: 100%; block-size: 7.4rem; border-radius: 36% 42% 26% 20%;
		background:
			radial-gradient(circle, var(--sample) 1px, transparent 1.7px) 1px 1px / 6px 7px,
			radial-gradient(circle, var(--sample) .7px, transparent 1.5px) 3px 2px / 9px 5px,
			radial-gradient(ellipse at 50% 70%, color-mix(in srgb, var(--sample) 42%, transparent), transparent 75%);
	}
	@media (prefers-reduced-motion: no-preference) {
		.particles, .cloud { animation: settle .32s ease-out both; }
		@keyframes settle { from { opacity: 0; transform: translateY(-.75rem); } }
	}
	figcaption { color: var(--color-muted); font-size: .8rem; text-align: center; }
	.result { padding: .85rem 1rem 1rem; border-block-start: 1px solid var(--color-line); }
	.result p[role="status"] { display: grid; gap: .12rem; font-size: .95rem; }
	.result strong { color: var(--gold); font: 650 clamp(1.1rem, 4vw, 2rem) var(--font-mono); }
	.exact {
		display: grid; gap: .2rem; margin-block-start: .7rem; padding-block-start: .65rem;
		border-block-start: 1px solid var(--color-line); color: var(--color-muted); font-size: .82rem;
	}
	.exact span:last-child { font: .93rem var(--font-mono); color: var(--color-ink); }

</style>
