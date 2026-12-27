<script lang="ts">
	import { acids, bases, maximumVolumeMl } from './acid-base.js';
	import type { AcidBench, SolutionField } from './acid-bench.svelte.js';
	import { displayFormula, formatDecimal, formatQuantity } from './format.js';
	import TitrationPlot from './TitrationPlot.svelte';
	import PhScale from './PhScale.svelte';

	let { bench, onLoad, onTransfer }: {
		bench: AcidBench;
		onLoad: () => void;
		onTransfer: () => void;
	} = $props();

	type Field = Readonly<{ id: SolutionField; label: string; unit: string; hint: string }>;
	const acidFields: readonly Field[] = [
		{ id: 'acidVolume', label: 'Volumen', unit: 'mL', hint: 'Usa de 0 a 1000 mL.' },
		{ id: 'acidMolarity', label: 'Concentración', unit: 'mol/L', hint: 'Usa de 0 a 1 mol/L.' }
	];
	const baseFields: readonly Field[] = [
		{ id: 'baseMolarity', label: 'Concentración', unit: 'mol/L', hint: 'Usa de 0 a 1 mol/L.' },
		{ id: 'baseVolume', label: 'Volumen añadido', unit: 'mL', hint: 'Usa de 0 a 1000 mL.' }
	];
	const conditionLabels = { acidic: 'Ácida', neutral: 'Neutra', basic: 'Básica' } as const;
	const phFormat = new Intl.NumberFormat('es', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
	let touched = $state<SolutionField[]>([]);
	const equivalence = $derived(bench.equivalenceMl);
	const reading = $derived(bench.reading);

	function edit(field: SolutionField, text: string) {
		bench.setField(field, text);
		touched = touched.filter(id => id !== field);
	}
</script>

<section aria-labelledby="acids-heading">
	<div class="chem-heading">
		<p class="chem-hint" id="acids-heading">Elige el ácido y la base. Carga la mezcla en el recipiente para observar su indicador de pH.</p>
	</div>

	<div class="acid-grid">
		<div class="chem-panel solutions">
			<fieldset class="solution">
				<legend>Ácido</legend>
				<div class="chem-choices substance-options">
					{#each acids as acid (acid.id)}
						<div class="chem-choice">
							<input id={'acid-' + acid.id} name="acid" type="radio" value={acid.id} checked={bench.acid === acid}
								onchange={() => bench.acid = acid} />
							<label class="chem-button chem-preset" for={'acid-' + acid.id}>
								<span class="chem-formula">{displayFormula(acid.formula)}</span>
								<small>{acid.name}</small>
							</label>
						</div>
					{/each}
				</div>
				{@render solutionFields(acidFields, 'ácido')}
			</fieldset>

			<fieldset class="solution">
				<legend>Base añadida</legend>
				<div class="chem-choices substance-options bases">
					{#each bases as base (base.id)}
						<div class="chem-choice">
							<input id={'base-' + base.id} name="base" type="radio" value={base.id} checked={bench.base === base}
								onchange={() => bench.base = base} />
							<label class="chem-button chem-preset" for={'base-' + base.id}>
								<span class="chem-formula">{displayFormula(base.formula)}</span>
								<small>{base.name}</small>
							</label>
						</div>
					{/each}
				</div>
				{@render solutionFields(baseFields, 'base')}

				<label class="sr-only" for="volume-dose">Ajustar volumen de base añadida</label>
				<input class="chem-range volume-dose" id="volume-dose" name="volume-dose" type="range" min="0"
					max={bench.curveEnd} step="0.1" value={bench.baseVolume ?? 0}
					aria-valuetext={formatDecimal(bench.baseVolume ?? 0) + ' mililitros' + (reading ? ', pH ' + phFormat.format(reading.pH) : '')}
					oninput={event => bench.setBaseVolume(event.currentTarget.valueAsNumber)} />
				<div class="dose-limits chem-mono" aria-hidden="true"><span>0 mL</span><span>{formatDecimal(bench.curveEnd)} mL</span></div>
				{#if equivalence !== undefined && equivalence <= maximumVolumeMl}
					<button type="button" class="chem-button chem-preset jump" onclick={() => bench.reachEquivalence()}>
						Ir a equivalencia <span class="chem-mono">{formatQuantity(equivalence)} mL</span>
					</button>
				{/if}
			</fieldset>
			<button type="button" class="chem-button chem-primary load-solution" disabled={!reading} onclick={onLoad}>
				Medir en el recipiente a 25 °C
			</button>
		</div>

		<div class="chem-panel acid-display">
			<div class="ph-heading">
				<div>
					<h3>pH de la mezcla</h3>
					<p class="ph-number chem-mono" data-condition={reading?.condition}>{reading ? phFormat.format(reading.pH) : '—'}</p>
				</div>
				{#if reading}
					<div class="condition" data-condition={reading.condition}>
						<strong>{conditionLabels[reading.condition]}</strong>
						{#if reading.atEquivalence}<span>Punto de equivalencia</span>{/if}
					</div>
				{/if}
			</div>

			<PhScale ph={reading?.pH} />

			{#if reading}
				<dl class="mix-moles">
					<div><dt>Ácido inicial</dt><dd>{formatQuantity((bench.acidMoles ?? 0) * 1000)} mmol</dd></div>
					<div><dt>Base añadida</dt><dd>{formatQuantity(reading.baseMoles * 1000)} mmol</dd></div>
				</dl>
			{:else}
				<p class="chem-hint reading-help">{bench.hasVolumes
					? 'Completa los valores de volumen y concentración para calcular el pH.'
					: 'Añade un volumen de ácido o base para obtener una mezcla.'}</p>
			{/if}

			{#if bench.curve.length}
				<div class="curve-area">
					<h3>Curva de titulación</h3>
					<TitrationPlot curve={bench.curve} end={bench.curveEnd}
						current={reading && bench.baseVolume !== undefined ? { pH: reading.pH, volume: bench.baseVolume } : undefined}
						{equivalence} />
				</div>
			{/if}
		</div>
	</div>

	<div class="chem-panel acid-transfer">
		<div>
			{#if bench.acid.ka}
				<p>El ácido acético es débil y se ioniza parcialmente en agua. En el punto de equivalencia, el acetato hace que la mezcla quede básica.</p>
			{:else}
				<p>Con un ácido fuerte y una base fuerte de este modelo, la mezcla llega a pH 7 cuando se igualan sus moles.</p>
			{/if}
			<p class="chem-hint">La equivalencia se alcanza cuando ácido y base se han añadido en la proporción de la ecuación.</p>
		</div>
		<button type="button" class="chem-button chem-preset" disabled={!reading} onclick={onTransfer}>
			Cargar ecuación y reactivos <span aria-hidden="true">→</span>
		</button>
	</div>

	<p class="chem-source">Modelo de soluciones acuosas ideales con ácidos monopróticos y bases fuertes.
		<a href="https://openstax.org/books/chemistry-2e/pages/14-7-acid-base-titrations" target="_blank" rel="noreferrer">Titulaciones en OpenStax</a>.</p>
</section>

{#snippet solutionFields(fields: readonly Field[], solution: string)}
	<div class="solution-fields">
		{#each fields as field (field.id)}
			{@const invalid = touched.includes(field.id) && !bench.isValid(field.id)}
			<div>
				<label class="chem-label" for={field.id}>
					{field.label} <span class="sr-only">de {solution} </span><span class="chem-hint">({field.unit})</span>
				</label>
				<input class="chem-input chem-mono" type="text" id={field.id} name={field.id} inputmode="decimal" maxlength="20"
					autocomplete="off" value={bench.inputs[field.id]} aria-invalid={invalid ? 'true' : undefined}
					aria-describedby={field.id + '-error'}
					oninput={event => edit(field.id, event.currentTarget.value)}
					onblur={() => { if (!touched.includes(field.id)) touched = [...touched, field.id]; }} />
				<p class="chem-error" id={field.id + '-error'} aria-live="polite">{invalid ? field.hint : ''}</p>
			</div>
		{/each}
	</div>
{/snippet}

<style>
	.acid-grid { display: grid; grid-template-columns: minmax(0, .95fr) minmax(0, 1.1fr); gap: .85rem; }
	.solutions { display: grid; gap: 1.1rem; align-content: start; }
	.solution { display: grid; gap: .65rem; min-inline-size: 0; }
	.solution legend { margin-block-end: .52rem; font-size: 1.08rem; font-weight: 660; }
	.substance-options .chem-choice { flex: 1 1 6.5rem; min-inline-size: 0; }
	.substance-options.bases .chem-choice { flex-basis: 8rem; }
	.substance-options label {
		display: grid;
		align-content: center;
		justify-items: start;
		justify-content: stretch;
		gap: .12rem;
		inline-size: 100%;
		block-size: 100%;
		min-block-size: 3.6rem;
	}
	.substance-options label span { font-size: 1.02rem; }
	.substance-options small { color: var(--lab-dim); font-size: .73rem; line-height: 1.18; }
	.solution-fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .45rem; }
	.solution-fields .chem-label { line-height: 1.3; }
	.solution-fields .chem-label .chem-hint { font-size: .82rem; font-weight: 450; }
	.volume-dose { margin-block-end: -.64rem; }
	.dose-limits { display: flex; justify-content: space-between; gap: .4rem; color: var(--lab-dim); font-size: .78rem; }
	.jump { justify-self: start; }
	.jump span { color: var(--lab-accent); }

	.ph-heading { display: flex; justify-content: space-between; flex-wrap: wrap; gap: .55rem; align-items: center; }
	.ph-number { font-size: clamp(2.6rem, 6vw, 4.1rem); line-height: 1.11; font-weight: 660; letter-spacing: -.05em; color: var(--ph-color, var(--lab-dim)); }
	[data-condition='acidic'] { --ph-color: #ffb68e; }
	[data-condition='neutral'] { --ph-color: #a8f5ce; }
	[data-condition='basic'] { --ph-color: #accbff; }
	.condition { display: grid; gap: .09rem; }
	.condition strong { color: var(--ph-color); }
	.condition span { color: var(--lab-dim); font-size: .81rem; }
	.mix-moles { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .46rem; }
	.mix-moles div { padding: .39rem .57rem; border: 1px solid var(--lab-edge); border-radius: .5rem; background: var(--lab-recess); }
	.mix-moles dt { color: var(--lab-dim); font-size: .76rem; }
	.mix-moles dd { margin-block-start: .1rem; color: var(--color-ink); font: 610 .88rem var(--font-mono); }
	.curve-area { margin-block-start: .84rem; }
	.reading-help { margin-block: .85rem; }

	.acid-transfer {
		display: flex;
		gap: .7rem 1.5rem;
		justify-content: space-between;
		align-items: center;
		flex-wrap: wrap;
		margin-block-start: .85rem;
		font-size: .94rem;
	}
	.acid-transfer > div { flex: 1 1 30rem; min-inline-size: 0; }
	.acid-transfer .chem-hint { margin-block-start: .24rem; }
	.acid-transfer button { color: var(--lab-accent); }
	.load-solution { justify-self: start; }
	.chem-source { margin-block-start: .8rem; }
	@container preparation (max-width: 48rem) {
		.acid-grid { grid-template-columns: 1fr; }
	}
</style>
