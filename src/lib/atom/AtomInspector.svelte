<script lang="ts">
	import type { AtomExplorer } from './explorer.svelte.js';
	import { electronShellColors } from './orbital-colors.js';
	import AtomOrbitalDiagram from './AtomOrbitalDiagram.svelte';

	let { explorer, viewingOrbitals }: {
		explorer: AtomExplorer;
		viewingOrbitals: boolean;
	} = $props();

	const fields = $derived([
		{ name: 'Protones', field: 'protons', min: 1, max: explorer.maxProtons },
		{ name: 'Neutrones', field: 'neutrons', min: 0, max: explorer.maxMass - explorer.protons },
		{ name: 'Número de masa', field: 'mass', min: explorer.protons, max: explorer.maxMass },
		{ name: 'Carga', field: 'charge', min: explorer.atom.minCharge, max: explorer.atom.maxCharge }
	] as const);
</script>

<fieldset>
	<legend>Composición</legend>
	<div class="fields">
		{#each fields as { name, field, min, max } (field)}
			<label>
				<span>{name}</span>
				<input type="number" {min} {max} step="1" value={explorer[field]}
					aria-invalid={explorer.editError?.field === name || undefined}
					aria-describedby={explorer.editError?.field === name ? 'nuclide-feedback' : undefined}
					onchange={event => {
						explorer[field] = event.currentTarget.valueAsNumber;
						event.currentTarget.value = String(explorer[field]);
					}} />
			</label>
		{/each}
	</div>
	<p class="electrons"><span>Electrones</span><strong>{explorer.atom.electrons} e⁻</strong></p>
</fieldset>
<div id="nuclide-feedback" role="status">
	{#if explorer.feedback}
		<p class="feedback" data-tone={explorer.feedback.tone}>{explorer.feedback.message}</p>
	{/if}
</div>

<section class="configuration" aria-label="Configuración electrónica">
	<div class="section-head"><h3>Configuración electrónica</h3></div>
	<code>{explorer.atom.configuration || 'Sin electrones'}</code>
	{#if explorer.atom.estimated || explorer.atom.isIon}<p class="feedback">Configuración electrónica aproximada.</p>{/if}
	{#if viewingOrbitals}
		<dl class="radius-reference">
			<dt>Radio covalente de referencia</dt><dd>{explorer.atom.covalentRadiusPm} pm</dd>
		</dl>
		<details>
			<summary>Subniveles y espines</summary>
			<AtomOrbitalDiagram {explorer} />
		</details>
		<details>
			<summary>Cómo se calcula el modelo</summary>
			<p class="model">En Globo, un orbital s es esférico. Cada p tiene dos lóbulos separados por un plano nodal. Probabilidad muestra la densidad electrónica como un volumen translúcido. La escala toma como referencia los radios covalentes de enlace simple. Para los iones, el tamaño de la nube se estima con el apantallamiento y la configuración electrónica.</p>
		</details>
	{:else}
		<h4>Electrones por capa</h4>
		{#if explorer.atom.electronShells.length}
			<dl class="shell-counts">
				{#each explorer.atom.electronShells as shell (shell.n)}
					<div style:--shell-color={electronShellColors[shell.n - 1]}><dt>n = {shell.n}</dt><dd>{shell.electrons} e⁻</dd></div>
				{/each}
			</dl>
		{:else}
			<p class="model">Este ion conserva solo el núcleo.</p>
		{/if}
	{/if}
</section>

<style>
	h3, legend { font-weight: 660; }
	label span, .model { color: var(--workbench-muted); font-size: .77rem; }
	fieldset, .configuration { padding: 0 .95rem .85rem; min-inline-size: 0; }
	legend, .section-head { padding-block: .3rem .55rem; font-size: .84rem; }
	.fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .55rem; }
	label { display: grid; gap: .24rem; }
	input[type="number"], code {
		min-inline-size: 0; min-block-size: 2.3rem; padding: .4rem .55rem; border: 1px solid var(--workbench-border);
		border-radius: .45rem; background: #111923; color: #eef5fa; font: 500 .83rem var(--font-mono);
	}
	input[aria-invalid="true"] { border-color: #f58b9b; }
	.electrons { display: flex; justify-content: space-between; gap: .55rem; }
	.electrons { margin-block-start: .65rem; color: var(--workbench-muted); font-size: .8rem; }
	.electrons strong { color: #eef5fa; font-family: var(--font-mono); }
	.feedback { margin: 0 .95rem .7rem; color: #f1d0a4; font-size: .75rem; }
	.feedback[data-tone="error"] { color: #ffabb6; }
	.configuration { border-block-start: 1px solid var(--workbench-border); padding-block-start: .65rem; }
	code { display: block; color: var(--workbench-accent); }
	.configuration .feedback { margin: .45rem 0; }
	.radius-reference { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: .25rem .5rem;
		margin-block: .6rem; color: var(--workbench-muted); font-size: .74rem; }
	.radius-reference dd { color: var(--workbench-accent); font: 650 .75rem var(--font-mono); }
	h4 { margin-block: .7rem .4rem; font-size: .77rem; font-weight: 650; }
	.shell-counts { display: flex; flex-wrap: wrap; gap: .35rem; }
	.shell-counts div { padding: .3rem .45rem; border: 1px solid var(--workbench-border); border-radius: .4rem;
		background: #111923; text-align: center; white-space: nowrap; }
	.shell-counts dt { color: var(--workbench-muted); font: .64rem var(--font-mono); }
	.shell-counts dd { margin-block-start: .12rem; color: var(--shell-color); font: 650 .76rem var(--font-mono); }
	details { padding-block: .52rem; border-block-start: 1px solid var(--workbench-border); font-size: .8rem; }
	summary { cursor: pointer; color: var(--workbench-muted); }
	details[open] summary { margin-block-end: .6rem; color: #eef5fa; }
	.model { line-height: 1.55; }
</style>
