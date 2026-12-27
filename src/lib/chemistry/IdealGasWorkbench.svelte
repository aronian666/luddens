<script lang="ts">
	import { resolve } from '$app/paths';
	import { tick } from 'svelte';
	import LaboratoryWorkspace from '#lib/laboratory/LaboratoryWorkspace.svelte';
	import ChamberCanvas from './ChamberCanvas.svelte';
	import GasPistonHandle from './GasPistonHandle.svelte';
	import { formatQuantity } from './format.js';
	import { gasVariables, type GasVariable, type PistonMode } from './ideal-gas.js';
	import type { IdealGasLaboratory } from './ideal-gas.svelte.js';

	let { lab }: { lab: IdealGasLaboratory } = $props();
	const id = $props.id();
	let pane = $state<'canvas' | 'layers' | 'inspector'>('canvas');
	let equation: HTMLHeadingElement;
	const gas = $derived(lab.state);
	const result = $derived(lab.calculated === 'pressure' ? gasVariables[0] : gasVariables[1]);
	const modes = [
		{ id: 'volume', name: 'Mover el pistón', detail: 'Fija el volumen. La presión cambia.' },
		{ id: 'pressure', name: 'Aplicar presión', detail: 'Fija la presión. El pistón se ajusta.' }
	] as const;
	const actions = {
		volume: ['Comprimir', 'Expandir'],
		pressure: ['Reducir la presión aplicada', 'Aumentar la presión aplicada'],
		temperature: ['Enfriar', 'Calentar'],
		moles: ['Quitar gas', 'Añadir gas']
	} satisfies Record<GasVariable, [string, string]>;

	async function selectMode(mode: PistonMode) {
		lab.setMode(mode);
		if (pane !== 'layers') return;
		pane = 'canvas';
		await tick();
		equation.focus({ preventScroll: true });
	}

	async function focusVolume() {
		pane = 'inspector';
		await tick();
		document.getElementById(id + '-volume')?.focus();
	}
</script>

<LaboratoryWorkspace title="Laboratorio de gases ideales" icon="tabler:wind"
	backHref={resolve('/quimica/gases')} layersLabel="Pistón" inspectorLabel="Controles" bind:pane>
	{#snippet layers()}
		<div class="mode-panel">
			<h2>Control del pistón</h2>
			<div class="mode-list" role="group" aria-label="Control del pistón">
				{#each modes as mode (mode.id)}
					<button type="button" class="mode" aria-pressed={mode.id === lab.mode} onclick={() => selectMode(mode.id)}>
						<strong>{mode.name}</strong><small>{mode.detail}</small>
					</button>
				{/each}
			</div>
		</div>
	{/snippet}
	{#snippet canvas()}
		<div class="board">
			<header class="equation">
				<div>
					<h2 class="chem-formula" bind:this={equation} tabindex="-1" aria-label="P por V es igual a n por R por T"><span data-variable="pressure">P</span><span data-variable="volume">V</span> = <span data-variable="moles">n</span>R<span data-variable="temperature">T</span></h2>
					<p class="chem-hint">R = 8,31446 kPa·L/(mol·K)</p>
				</div>
				<dl class="balance">
					<dt>Valor de ambos lados</dt>
					<dd class="chem-mono">{formatQuantity(gas.pressure * gas.volume)} <small>kPa·L</small></dd>
				</dl>
			</header>
			<dl class="readings">
				{#each gasVariables as field (field.id)}
					<div class:calculated={field.id === lab.calculated} data-variable={field.id}>
						<dt><span>{field.symbol}</span> {field.name}</dt>
						<dd class="chem-mono">{formatQuantity(gas[field.id])} <small>{field.unit}</small></dd>
						{#if field.id === lab.calculated}<dd class="result-label">Resultado</dd>{/if}
					</div>
				{/each}
			</dl>
			<ChamberCanvas specimen={lab.specimen} temperatureK={gas.temperature} playing={lab.playing}
				playback={1} particles={true} trails={lab.trails} electric={false} magnetic={false} hydrogen={false}
				label="Cámara transparente con un pistón y partículas de gas ideal."
				onReduceMotion={() => lab.playing = false}>
				{#snippet piston(layout)}
					{#if lab.mode === 'volume'}<GasPistonHandle {layout} {lab} onClick={focusVolume} />{/if}
				{/snippet}
			</ChamberCanvas>
			<p class="chem-hint">
				{lab.mode === 'volume' ? 'Arrastra el pistón hacia abajo para comprimir el gas.' : 'El pistón se mueve hasta equilibrar la presión aplicada.'}
			</p>
		</div>
	{/snippet}
	{#snippet inspector()}
		<div class="side-panel">
			<h2>Ajustes del gas</h2>
			<dl class="inspector-result" data-variable={result.id}>
				<dt>{result.name} resultante</dt>
				<dd class="chem-mono">{formatQuantity(gas[result.id])} {result.unit}</dd>
			</dl>
			{#each gasVariables.filter(field => field.id !== lab.calculated) as field (field.id)}
				{@const limits = lab.range(field.id)}
				{@const name = field.id === 'pressure' ? 'Presión aplicada' : field.name}
				{@const value = formatQuantity(gas[field.id]) + ' ' + field.unit}
				<div class="control" data-variable={field.id}>
					<div class="control-heading">
						<label for={id + '-' + field.id}>{name}</label>
						<span class="chem-mono control-value">{value}</span>
					</div>
					<div class="stepper">
						<button type="button" class="step" title={actions[field.id][0]} aria-label={actions[field.id][0]}
							disabled={gas[field.id] <= limits.min} onclick={() => lab.adjust(field.id, -1)}>−</button>
						<input class="chem-range" type="range" id={id + '-' + field.id}
							min={limits.min} max={limits.max} step="any" value={gas[field.id]} aria-valuetext={value}
							disabled={limits.min === limits.max}
							oninput={event => lab.setValue(field.id, event.currentTarget.valueAsNumber)} />
						<button type="button" class="step" title={actions[field.id][1]} aria-label={actions[field.id][1]}
							disabled={gas[field.id] >= limits.max} onclick={() => lab.adjust(field.id, 1)}>+</button>
					</div>
				</div>
			{/each}
			{#if lab.mode === 'pressure'}
				<p class="chem-hint">El recorrido del pistón limita los ajustes a presión fija.</p>
			{:else}
				<p class="chem-hint">Los moles cambian la cantidad de partículas. La temperatura cambia su velocidad.</p>
			{/if}
		</div>
	{/snippet}
	{#snippet tools()}
		<button type="button" class="chem-button chem-primary" onclick={() => { lab.playing = !lab.playing; pane = 'canvas'; }}>
			<iconify-icon icon={lab.playing ? 'tabler:player-pause' : 'tabler:player-play'} width="18" height="18" aria-hidden="true"></iconify-icon>
			{lab.playing ? 'Pausar' : 'Animar'}
		</button>
		<button type="button" class="chem-button chem-preset" aria-pressed={lab.trails}
			onclick={() => { lab.trails = !lab.trails; pane = 'canvas'; }}>Trayectorias</button>
		<button type="button" class="chem-button chem-preset" onclick={() => lab.reset()}>Reiniciar</button>
	{/snippet}
</LaboratoryWorkspace>

<style>
	[data-variable='pressure'] { --variable: #a9c4ff; }
	[data-variable='volume'] { --variable: #8ee5f0; }
	[data-variable='moles'] { --variable: #a5edba; }
	[data-variable='temperature'] { --variable: #ffc293; }

	.mode-panel, .side-panel {
		display: grid;
		align-content: start;
		gap: .75rem;
		padding: clamp(.75rem, 1.6vw, 1.25rem);
	}
	.mode-panel h2, .side-panel h2 { font-size: .98rem; letter-spacing: 0; }
	.mode-list { display: grid; gap: .55rem; }
	.mode {
		padding: .72rem;
		border: 1px solid var(--workbench-border);
		border-radius: .6rem;
		background: #192431;
		text-align: start;
		cursor: pointer;
	}
	.mode strong, .mode small { display: block; }
	.mode strong { font-size: .85rem; }
	.mode small { margin-block-start: .2rem; color: var(--lab-dim); font-size: .77rem; line-height: 1.4; }
	.mode[aria-pressed='true'] { border-color: #578b87; background: #203535; }
	.mode[aria-pressed='true'] strong { color: var(--lab-accent); }
	.mode:hover { border-color: var(--lab-accent); }
	.board {
		display: grid;
		align-content: start;
		gap: .72rem;
		overflow: auto;
		padding: clamp(.8rem, 2vw, 1.6rem);
		background: radial-gradient(ellipse at top, #1c2d43, #111924 75%);
	}
	.equation { display: flex; align-items: end; justify-content: space-between; flex-wrap: wrap; gap: .6rem 1rem; }
	.equation h2 { font-size: clamp(1.85rem, 4vw, 3.1rem); letter-spacing: -.05em; }
	.equation h2 span { color: var(--variable); }
	.equation .chem-hint { margin-block-start: .3rem; }
	.balance { padding: .55rem .75rem; border-inline-start: 1px solid #4c6478; }
	.balance dt { color: var(--lab-dim); font-size: .75rem; }
	.balance dd { font-size: .95rem; }
	.balance small, .readings small { color: var(--lab-dim); font-size: .75em; }
	.readings { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: .45rem; }
	.readings > div {
		min-inline-size: 0;
		padding: .48rem .65rem;
		border: 1px solid #36495f;
		border-radius: .55rem;
		background: #172435;
	}
	.readings > .calculated { border-color: var(--variable); }
	.readings dt { color: var(--lab-dim); font-size: .75rem; }
	.readings dt span { color: var(--variable); font: 650 .93rem var(--font-mono); }
	.readings dd { font-size: clamp(.92rem, 1.4vw, 1.2rem); overflow-wrap: anywhere; }
	.readings .result-label { color: var(--variable); font-size: .68rem; }
	.inspector-result { display: none; }
	.control {
		display: grid;
		gap: .4rem;
		padding: .7rem;
		border: 1px solid var(--workbench-border);
		border-radius: .6rem;
		background: #101923;
	}
	.control-heading { display: flex; justify-content: space-between; align-items: baseline; flex-wrap: wrap; gap: .2rem .5rem; }
	.control-heading label { font-size: .84rem; font-weight: 650; }
	.control-value { color: var(--variable); font-size: .82rem; }
	.stepper { display: grid; grid-template-columns: 2.75rem minmax(0, 1fr) 2.75rem; align-items: center; gap: .42rem; }
	.stepper .chem-range { accent-color: var(--variable); min-block-size: 2.75rem; }
	.step {
		display: grid;
		place-items: center;
		min-block-size: 2.75rem;
		border: 1px solid #426078;
		border-radius: .45rem;
		background: #213347;
		font: 600 1.15rem var(--font-mono);
		cursor: pointer;
	}
	.step:hover:enabled { border-color: var(--variable); }
	.step:disabled { opacity: .5; cursor: default; }
	.mode:focus-visible, .step:focus-visible, input:focus-visible { outline: 2px solid var(--color-focus); outline-offset: 2px; }
	@media (max-width: 56rem) {
		.inspector-result {
			display: flex;
			flex-wrap: wrap;
			justify-content: space-between;
			align-items: baseline;
			gap: .25rem .5rem;
			padding: .65rem .75rem;
			border-inline-start: 2px solid var(--variable);
			background: #1c2a3b;
			font-size: .86rem;
		}
		.inspector-result dd { color: var(--variable); }
	}
	@media (max-width: 40rem) {
		.balance { padding: 0; border: 0; }
		.readings { grid-template-columns: repeat(2, minmax(0, 1fr)); }
	}
</style>
