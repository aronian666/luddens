<script lang="ts">
	import { resolve } from '$app/paths';
	import { tick, type Snippet } from 'svelte';
	import LaboratoryWorkspace from '#lib/laboratory/LaboratoryWorkspace.svelte';
	import ReactionPanel from './ReactionPanel.svelte';
	import AcidPanel from './AcidPanel.svelte';
	import { formatDecimal, formatQuantity } from './format.js';
	import { inTemperatureUnit } from './phase.js';
	import { materialAppearance } from './chamber-species.js';
	import type { ChemistryLaboratory } from './laboratory.svelte.js';
	import ChamberCanvas from './ChamberCanvas.svelte';
	import ChamberInstruments from './ChamberInstruments.svelte';
	import { ReactionStoryboard } from './reaction-storyboard.js';

	let { lab, preparation, headerActions }: {
		lab: ChemistryLaboratory;
		preparation: 'reaction' | 'solution';
		headerActions: Snippet;
	} = $props();
	const phase = $derived(lab.phase);
	const chamberViews = [
		{ id: 'chamber', label: 'Recipiente', icon: 'tabler:flask-2' },
		{ id: 'reaction', label: 'Reacción', icon: 'tabler:arrows-exchange' },
		{ id: 'solution', label: 'Disolución', icon: 'tabler:droplet' }
	] as const;
	let chamberOpen = $state(false);
	const view = $derived(chamberOpen ? 'chamber' : preparation);
	let pane = $state<'canvas' | 'layers' | 'inspector'>('canvas');

	function showView(next: typeof view) {
		chamberOpen = next === 'chamber';
		pane = 'canvas';
	}

	async function showChamber(loaded: boolean) {
		if (!loaded) return;
		showView('chamber');
		await tick();
		document.getElementById('workbench-heading')?.focus({ preventScroll: true });
	}

	async function showControl(anchor: string) {
		pane = 'inspector';
		await tick();
		document.getElementById(anchor)?.focus();
	}
	let collisionCount = $state(0);
	const symbol = $derived(lab.loading === 'element' ? lab.species.formula : lab.loading === 'solution' ? 'pH' : '→');
	const specimenColor = $derived(lab.loading === 'element' ? lab.species.sites[0].color
		: lab.specimen.layers[0]?.shade ?? '#a8c6ff');
	const temperature = $derived(formatDecimal(inTemperatureUnit(phase.temperatureK, phase.unit)) + ' ' + phase.unit);
	const mixture = $derived(lab.loading === 'reaction' ? lab.reaction.chamberMixture : undefined);
	const storyboard = $derived(lab.loading === 'reaction' && lab.reaction.reaction
		? ReactionStoryboard.fromReaction(lab.reaction.reaction) : undefined);
	const chamberDescription = $derived(lab.name + '. ' + lab.stateLabel + ' a ' + temperature + ' y '
		+ formatDecimal(phase.pressure) + ' atm.' + (phase.magnetic ? ' Campo magnético aplicado.' : ''));

	function report(collisions: number) {
		collisionCount = collisions;
	}

</script>

<LaboratoryWorkspace title="Laboratorio de Reacciones" icon="tabler:flask-2"
	backHref={resolve('/quimica/[unidad=reactionUnit]', { unidad: 'reacciones' })} {headerActions} bind:pane>
	{#snippet layers()}
		{#if lab.loading !== 'element'}
			<div class="side-panel">
				<h2>Muestra en la mesa</h2>
				<div class="specimen" style:--specimen-color={specimenColor}>
					<span class="specimen-symbol chem-mono" aria-hidden="true">{symbol}</span>
					<div aria-live="polite" aria-atomic="true"><h3>{lab.name}</h3><span class="state">{lab.stateLabel}</span></div>
				</div>

			</div>
		{/if}
	{/snippet}
	{#snippet canvas()}
		<div class="chamber-wrap">
			<section id="recipiente" class="chamber-card" hidden={view !== 'chamber'} aria-labelledby="workbench-heading">
				<div class="chamber-head">
					<h2 id="workbench-heading" tabindex="-1">Mesa de trabajo</h2>
					{#if !storyboard}<div class="view-options" role="group" aria-label="Vista del recipiente">
						<button type="button" class="chem-button chem-preset" aria-pressed={phase.view === 'particles'}
							onclick={() => phase.view = 'particles'}>Partículas</button>
						{#if lab.loading !== 'reaction'}
							<button type="button" class="chem-button chem-preset" aria-pressed={phase.view === 'sample'}
								onclick={() => phase.view = 'sample'}>Material</button>
						{/if}
					</div>{/if}
				</div>
				{#if !storyboard}<div class="compact-readings">
					<button type="button" onclick={() => showControl('temperature')}><small>Temperatura</small><b class="chem-mono">{temperature}</b></button>
					<button type="button" onclick={() => showControl('pressure')}><small>Presión</small><b class="chem-mono">{formatDecimal(phase.pressure)} atm</b></button>
					<span><small>{lab.rmsSpeed !== undefined ? 'Velocidad' : 'Agitación'}</small>
						<b class="chem-mono">{lab.rmsSpeed !== undefined ? formatDecimal(Math.round(lab.rmsSpeed)) + ' m/s' : formatDecimal(lab.relativeMotion) + '×'}</b></span>
				</div>{/if}

				{#if storyboard}
					{#if view === 'chamber'}
						{#await import('./ReactionScene.svelte')}
							<p class="chem-hint" role="status">Cargando la reacción 3D…</p>
						{:then { default: ReactionScene }}
							<ReactionScene bench={lab.reaction} {storyboard} />
						{:catch}
							<p class="chem-error" role="status">No se pudo abrir la reacción 3D.</p>
						{/await}
					{/if}
				{:else}
					<ChamberCanvas specimen={lab.specimen} temperatureK={phase.temperatureK} playing={view === 'chamber' && phase.playing} playback={phase.playback}
						particles={phase.view === 'particles'} trails={phase.trails} electric={false}
						magnetic={phase.magnetic} hydrogen={false} label={chamberDescription}
						onStats={report} onReduceMotion={() => phase.playing = false} />

					<div class="transport">
						<div class="playback">
							<button type="button" class="chem-button play" onclick={() => phase.playing = !phase.playing}>
								<iconify-icon {...{icon: phase.playing ? 'tabler:player-pause' : 'tabler:player-play', width: 18, height: 18}} aria-hidden="true"></iconify-icon>
								{phase.playing ? 'Pausar' : 'Reproducir'}
							</button>
							<label class="sr-only" for="playback">Ritmo de reproducción</label>
							<select class="chem-input chem-mono" id="playback" name="playback" value={phase.playback}
								onchange={event => phase.playback = Number(event.currentTarget.value)}>
								<option value={0.25}>¼×</option><option value={0.5}>½×</option>
								<option value={1}>1×</option><option value={2}>2×</option>
							</select>
						</div>
						{#if phase.view === 'particles'}
							<dl class="scene-stats">
								<div><dt>Choques del modelo</dt><dd class="chem-mono">{collisionCount}</dd></div>
							</dl>
						{/if}
					</div>
				{/if}

				{#if lab.loading === 'reaction'}
					{#if !storyboard}<div class="advance">
						<label class="chem-label" for="chamber-progress">Avance teórico de la reacción</label>
						<strong class="chem-mono">{lab.reaction.progress} %</strong>
						<input class="chem-range" id="chamber-progress" name="chamber-progress" type="range" min="0" max="100"
							value={lab.reaction.progress} aria-valuetext={lab.reaction.progress + ' por ciento'}
							oninput={event => lab.reaction.progress = event.currentTarget.valueAsNumber} />
					</div>{/if}
					{#if mixture}
						<dl class="composition">
							<div><dt>Reactivos que quedan</dt>
								{#each mixture.reactants as row (row.species.display)}
									<dd><span class="chem-formula">{row.species.display}</span> {formatQuantity(row.remaining)} mol</dd>
								{/each}
							</div>
							<div><dt>Productos formados</dt>
								{#each mixture.products as row (row.species.display)}
									<dd><span class="chem-formula">{row.species.display}</span> {formatQuantity(row.moles)} mol</dd>
								{/each}
							</div>
						</dl>
					{/if}
				{/if}



				<div class="observations">
					{#if lab.loading === 'element'}
						<p>{phase.reading.detail}
							{#if phase.view === 'sample' && materialAppearance(phase.sample.symbol, phase.reading.state)}
								<span class="chem-hint">{materialAppearance(phase.sample.symbol, phase.reading.state)}</span>
							{/if}
							{#if phase.sample.note}<span class="chem-hint">{phase.sample.note}</span>{/if}
						</p>
					{:else if lab.loading === 'reaction'}
						<p>Las proporciones de reactivos y productos cambian con el avance que indiques.</p>
					{:else}
						<p>La escena sigue los cambios de fase del agua. El indicador toma su color del pH calculado a 25 °C.</p>
					{/if}
					{#if phase.magnetic}
						<p class="chem-hint magnetic">
							{lab.specimen.magneticResponse === 'paramagnetic'
								? 'Los dos electrones desapareados del O₂ dan lugar a un momento magnético. Las flechas pequeñas amplifican su tendencia a alinearse con el campo.'
								: lab.specimen.magneticResponse === 'diamagnetic'
									? 'La muestra es diamagnética. Las flechas pequeñas amplifican el momento inducido en sentido opuesto al campo aplicado.'
									: 'Las líneas violetas indican la dirección del campo magnético aplicado entre los polos.'}
						</p>
					{/if}

				</div>
				<details class="model-details">
					<summary>Cómo se calcula lo que ves</summary>
					<p class="chem-hint">El pistón representa la compresión del gas ideal. Al subir la presión a igual temperatura, se reduce su volumen. La rapidez molecular RMS depende de la temperatura y de la masa de la partícula.</p>
					<p class="chem-hint">La ebullición se ajusta con la presión para agua, hidrógeno, nitrógeno, oxígeno y sodio. La fusión usa una temperatura de referencia. Las demás fases se consultan a 1 atm. Las formas, colores de partículas y tiempos de animación son esquemáticos.</p>
					<p class="chem-source">
						<a href="https://pubchem.ncbi.nlm.nih.gov/periodic-table/" target="_blank" rel="noreferrer">PubChem</a> ·
						<a href="https://webbook.nist.gov/chemistry/fluid/" target="_blank" rel="noreferrer">NIST</a> ·
						<a href="https://www.osti.gov/servlets/purl/2999035#page=134" target="_blank" rel="noreferrer">Presión de vapor del sodio</a> ·
						<a href="https://sciencedemonstrations.fas.harvard.edu/presentations/paramagnetism-oxygen" target="_blank" rel="noreferrer">Magnetismo del oxígeno</a> ·
						<a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC1201598/" target="_blank" rel="noreferrer">Puentes de hidrógeno</a>
					</p>
				</details>
			</section>
			{#if view === 'reaction'}
				<div id="ecuacion" class="preparation"><ReactionPanel bench={lab.reaction} onLoad={() => showChamber(lab.placeReaction())} /></div>
			{:else if view === 'solution'}
				<div id="disoluciones" class="preparation">
					<a class="chem-button chem-preset" href={resolve('/quimica/soluciones/laboratorio')}>Abrir laboratorio de pH</a>
					<a class="chem-button chem-preset" href={resolve('/quimica/soluciones/laboratorio') + '?vista=molaridad'}>Explorar molaridad</a>
					<AcidPanel bench={lab.acid} onLoad={() => showChamber(lab.placeSolution())} onTransfer={() => showChamber(lab.prepareNeutralization())} />
				</div>

			{/if}
		</div>
	{/snippet}
	{#snippet inspector()}
		{#if lab.loading !== 'element'}
			<div class="side-panel work-controls">
				<h2>Propiedades</h2>
				<ChamberInstruments {lab} />
				<fieldset class="overlays">
					<legend class="chem-label">Capas de observación</legend>
					<label style:--overlay-color="#adc6ff">
						<input type="checkbox" name="trails" checked={phase.trails} onchange={event => {
							phase.trails = event.currentTarget.checked;
							if (phase.trails) phase.view = 'particles';
						}} /> Trayectorias
					</label>
					<label style:--overlay-color="#d0b0ff">
						<input type="checkbox" name="magnetic" checked={phase.magnetic} onchange={event => phase.magnetic = event.currentTarget.checked} />
						Campo magnético
					</label>
				</fieldset>
			</div>
		{/if}
	{/snippet}
	{#snippet tools()}
		{#each chamberViews.filter(tool => tool.id === preparation || (tool.id === 'chamber' && lab.loading !== 'element')) as tool (tool.id)}
			<button type="button" class="chem-button chem-preset" aria-pressed={view === tool.id} onclick={() => showView(tool.id)}>
				<iconify-icon icon={tool.icon} width="18" height="18" aria-hidden="true"></iconify-icon>{tool.label}
			</button>
		{/each}
	{/snippet}
</LaboratoryWorkspace>

<style>
	.side-panel { display: grid; align-content: start; gap: .75rem; padding: .8rem; }
	.side-panel h2 { font-size: .86rem; padding-block-end: .5rem; border-block-end: 1px solid var(--workbench-border); }
	.chamber-wrap { min-inline-size: 0; min-block-size: 0; overflow: auto; }
	.chamber-card[hidden] { display: none; }
	.preparation { min-inline-size: 0; padding: .65rem; container: preparation / inline-size; }
	.chamber-card {
		min-inline-size: 0;
		padding: clamp(.7rem, 2vw, 1rem);
		border: 1px solid #56628a;
		border-radius: .9rem;
		background: linear-gradient(126deg, #232a4a, #162035 70%);
	}
	.chamber-card { min-block-size: 100%; border: 0; border-radius: 0; }
	.chamber-head { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: .6rem; margin-block-end: .64rem; }
	.chamber-head h2 { font-size: 1rem; }
	.compact-readings { display: none; }
	.specimen { display: flex; gap: .6rem; align-items: center; }
	.specimen-symbol {
		display: grid;
		place-items: center;
		min-inline-size: 3.2rem;
		min-block-size: 3.2rem;
		padding-inline: .48rem;
		border: 1px solid color-mix(in srgb, var(--specimen-color) 60%, #6173a7);
		border-radius: .65rem;
		background: color-mix(in srgb, var(--specimen-color) 30%, #1a2540);
		color: #f3f4ff;
		font-size: 1.36rem;
		font-weight: 720;
	}
	.specimen h3 { font-size: .95rem; line-height: 1.12; }
	.state { color: #bfcee9; font-size: .87rem; }
	.view-options, .playback { display: flex; gap: .33rem; align-items: center; }
	.view-options .chem-button, .playback .chem-button { min-block-size: 2.65rem; }
	.view-options .chem-button[aria-pressed='true'] { border-color: #a191e8; background: #382b58; color: #eadfff; }
	.transport { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: .48rem; margin-block-start: .55rem; }
	.playback select { inline-size: auto; min-block-size: 2.65rem; padding-inline: .38rem; }
	.scene-stats { display: flex; align-items: center; flex-wrap: wrap; gap: .35rem .75rem; color: #d3dcf3; font-size: .76rem; }
	.scene-stats div { display: flex; gap: .35rem; align-items: baseline; }
	.scene-stats dd { color: #ffd69c; font-weight: 700; }
	.overlays, .advance { margin-block-start: .68rem; padding-block-start: .3rem; border-block-start: 1px solid #4b597b; }
	.overlays legend { padding-inline-end: .5rem; }
	.overlays label { display: inline-flex; align-items: center; gap: .4rem; min-block-size: 2.7rem; margin: 0 .35rem .28rem 0;
		padding: .3rem .55rem; border: 1px solid color-mix(in srgb, var(--overlay-color) 38%, #3e4a6c); border-radius: .46rem; color: var(--overlay-color);
		background: color-mix(in srgb, var(--overlay-color) 9%, #182239); font-size: .82rem; cursor: pointer; }
	.overlays input { inline-size: .98rem; block-size: .98rem; accent-color: var(--overlay-color); }
	.advance { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; padding-block-start: .58rem; }
	.advance .chem-range { grid-column: 1/-1; }
	.advance .chem-label { margin: 0; }
	.composition { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .5rem; font-size: .82rem; }
	.composition > div { min-inline-size: 0; padding: .42rem .52rem; border: 1px solid #4b597b; border-radius: .42rem; background: #151f34; }
	.composition dt { color: #ccd7f2; margin-block-end: .17rem; }
	.composition dd { color: #ffd79d; }
	.composition div:last-child dd { color: #a6f0de; }
	.observations { display: grid; gap: .31rem; margin-block-start: .33rem; color: #e3ecfb; font-size: .86rem; }
	.observations .magnetic { color: #e3ceff; }
	.model-details { margin-block-start: .56rem; }
	.model-details summary { color: #d8c6ff; padding-block: .4rem .28rem; font-size: .85rem; cursor: pointer; }
	.model-details p { margin-block: .3rem; }
	@media (max-width: 53rem) {
		.compact-readings { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: .3rem; margin-block-end: .58rem; }
		.compact-readings > * { display: grid; gap: .1rem; padding: .36rem .4rem; border-radius: .36rem; text-align: center;
			border: 1px solid #56628a; background: #141e34; font-size: .79rem; }
		.compact-readings small { color: #d4dff4; font-size: .66rem; }
		.compact-readings > :first-child { color: #ffc188; }
		.compact-readings > :nth-child(2) { color: #c3adff; }
		.compact-readings > :last-child { color: #86eddc; }
	}
</style>
