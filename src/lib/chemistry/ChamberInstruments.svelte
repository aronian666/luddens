<script lang="ts">
	import { formatDecimal, formatQuantity } from './format.js';
	import type { ChemistryLaboratory } from './laboratory.svelte.js';
	import { atmosphereKPa } from './phase-pressure.js';
	import { inTemperatureUnit, roomK, type TemperatureUnit } from './phase.js';

	let { lab }: { lab: ChemistryLaboratory } = $props();
	const phase = $derived(lab.phase);
	const temperature = $derived(temperatureLabel(phase.temperatureK));
	const pressure = $derived(formatDecimal(phase.pressure) + ' atm');
	let tempInput: HTMLInputElement;
	let pressureInput: HTMLInputElement;

	function temperatureLabel(kelvin: number) {
		return formatDecimal(inTemperatureUnit(kelvin, phase.unit)) + ' ' + phase.unit;
	}

	function submitTemperature(event: SubmitEvent) {
		event.preventDefault();
		if (!phase.applyTemperature()) tempInput.focus();
	}

	function submitPressure(event: SubmitEvent) {
		event.preventDefault();
		if (!phase.applyPressure()) pressureInput.focus();
	}
</script>

<aside aria-label="Instrumentos del recipiente" class="instruments">
	<div class="instrument" data-instrument="heat">
		<div class="instrument-head">
			<label class="chem-label" for="temperature">Temperatura</label>
			<strong class="chem-mono">{temperature}</strong>
		</div>
		<form class="setpoint" aria-label="Fijar temperatura" novalidate onsubmit={submitTemperature}>
			<input class="chem-input chem-mono" type="text" name="temperature" id="temperature" required
				bind:this={tempInput} inputmode={phase.unit === 'K' ? 'decimal' : 'text'} autocomplete="off" spellcheck="false"
				maxlength="16" value={phase.temperatureInput} aria-describedby="temperature-error"
				aria-invalid={phase.temperatureError ? 'true' : undefined}
				oninput={event => phase.editTemperature(event.currentTarget.value)} />
			<label class="sr-only" for="temperature-unit">Unidad de temperatura</label>
			<select id="temperature-unit" name="temperature-unit" class="chem-input" value={phase.unit}
				onchange={event => phase.changeUnit(event.currentTarget.value as TemperatureUnit)}>
				<option value="°C">°C</option><option value="K">K</option>
			</select>
			<button type="submit" class="chem-button" aria-label="Aplicar temperatura">Fijar</button>
		</form>
		<p id="temperature-error" class="chem-error" aria-live="polite">{phase.temperatureError}</p>
		<label for="temperature-range" class="sr-only">Ajustar temperatura</label>
		<input id="temperature-range" name="temperature-range" class="chem-range" type="range" min={phase.range.min} max={phase.range.max}
			step="any" value={phase.temperatureK} aria-valuetext={temperature}
			oninput={event => phase.setTemperature(event.currentTarget.valueAsNumber)} />
		<div class="range-ends chem-mono"><span>{temperatureLabel(phase.range.min)}</span><span>{temperatureLabel(phase.range.max)}</span></div>
	</div>

	<div class="instrument" data-instrument="pressure">
		<div class="instrument-head">
			<label class="chem-label" for="pressure">Presión</label>
			<strong class="chem-mono">{pressure}</strong>
		</div>
		<form class="setpoint pressure-setpoint" aria-label="Fijar presión" novalidate onsubmit={submitPressure}>
			<input class="chem-input chem-mono" type="text" name="pressure" id="pressure" required bind:this={pressureInput}
				autocomplete="off" inputmode="decimal" spellcheck="false" maxlength="16" value={phase.pressureInput}
				aria-describedby="pressure-error" aria-invalid={phase.pressureError ? 'true' : undefined}
				oninput={event => phase.editPressure(event.currentTarget.value)} />
			<span class="chem-hint chem-mono">atm</span>
			<button type="submit" class="chem-button" aria-label="Aplicar presión">Fijar</button>
		</form>
		<p id="pressure-error" class="chem-error" aria-live="polite">{phase.pressureError}</p>
		<label for="pressure-range" class="sr-only">Ajustar presión</label>
		<input id="pressure-range" name="pressure-range" class="chem-range" type="range" min="-1" max="1" step=".01"
			value={Math.log10(phase.pressure)} aria-valuetext={pressure}
			oninput={event => phase.setPressure(Number((10 ** event.currentTarget.valueAsNumber).toPrecision(4)))} />
		<div class="range-ends chem-mono"><span>0,1 atm</span><span>10 atm</span></div>
		<div class="pressure-shortcuts" role="group" aria-label="Presiones de referencia">
			{#each [0.1, 1, 10] as atm (atm)}
				<button type="button" class="chem-button chem-preset" aria-pressed={phase.pressure === atm}
					onclick={() => phase.setPressure(atm)}>{formatDecimal(atm)} atm</button>
			{/each}
		</div>
	</div>

	<div class="instrument motion" data-instrument="motion">
		<div class="instrument-head">
			<span class="chem-label">{lab.rmsSpeed !== undefined ? 'Velocidad molecular' : 'Agitación relativa'}</span>
			<strong class="chem-mono">{lab.rmsSpeed !== undefined ? formatDecimal(Math.round(lab.rmsSpeed)) + ' m/s'
				: formatDecimal(lab.relativeMotion) + '×'}</strong>
		</div>
		<p class="chem-hint">
			{#if lab.rmsSpeed !== undefined}
				Promedio cuadrático (RMS) del gas ideal.
			{:else}
				Movimiento del modelo relativo a 25 °C.
			{/if}
		</p>
		{#if lab.gasVolume !== undefined}
			<p class="measure-detail"><span>Volumen ideal de 1 mol</span><b class="chem-mono">{formatQuantity(lab.gasVolume)} L</b></p>
		{/if}
		<p class="measure-detail"><span>Presión en kPa</span><b class="chem-mono">{formatDecimal(atmosphereKPa * phase.pressure)} kPa</b></p>
	</div>

	{#if lab.loading === 'solution'}
		<div class="instrument ph" data-instrument="motion">
			<div class="instrument-head">
				<span class="chem-label">Medidor de pH</span>
				<strong class="chem-mono">{lab.phReading ? formatDecimal(lab.phReading.pH) : '—'}</strong>
			</div>
			{#if lab.phReading}
				<p class="chem-hint">El color del líquido representa un indicador de pH.</p>
			{:else}
				<button type="button" class="chem-button chem-preset" onclick={() => phase.setTemperature(roomK)}>Medir a 25 °C</button>
			{/if}
		</div>
	{/if}
</aside>

<style>
	.instruments { display: grid; align-content: start; gap: .64rem; min-inline-size: 0; }
	.instrument {
		--instrument-color: #ffc188;
		min-inline-size: 0;
		padding: .72rem .82rem .75rem;
		border: 1px solid color-mix(in srgb, var(--instrument-color) 36%, #384662);
		border-radius: .69rem;
		background: linear-gradient(116deg, color-mix(in srgb, var(--instrument-color) 12%, #151e33), #151e33 85%);
	}
	.instrument[data-instrument='pressure'] { --instrument-color: #c3adff; }
	.instrument[data-instrument='motion'] { --instrument-color: #86eddc; }
	.instrument-head { display: flex; align-items: baseline; justify-content: space-between; flex-wrap: wrap; gap: .2rem .5rem; margin-block-end: .48rem; }
	.instrument-head .chem-label { margin: 0; }
	.instrument-head strong { color: var(--instrument-color); font-size: clamp(1.12rem, 2vw, 1.45rem); line-height: 1.13; letter-spacing: -.035em; }
	.setpoint { display: grid; grid-template-columns: minmax(0, 1fr) minmax(3.55rem, auto) auto; gap: .36rem; align-items: center; }
	.setpoint .chem-input { padding-inline: .48rem; background: #101a2d; border-color: #61708e; }
	.setpoint .chem-button { padding-inline: .54rem; color: var(--instrument-color); font-size: .86rem; background: #1b2841; }
	.setpoint .chem-button:hover { border-color: var(--instrument-color); }
	.pressure-setpoint span { justify-self: center; }
	.instrument .chem-range { accent-color: var(--instrument-color); margin-block-start: .13rem; }
	.range-ends { display: flex; justify-content: space-between; gap: .3rem; color: #c3cee8; font-size: .73rem; margin-block-start: -.14rem; }
	.pressure-shortcuts { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: .33rem; margin-block-start: .58rem; }
	.pressure-shortcuts .chem-button { min-block-size: 2.4rem; min-inline-size: 0; padding-inline: .2rem; }
	.pressure-shortcuts .chem-button[aria-pressed='true'] { border-color: #a88ee9; color: #ebdcff; background: #382a58; }
	.measure-detail { display: flex; justify-content: space-between; align-items: baseline; flex-wrap: wrap; gap: .3rem; border-block-start: 1px solid #52647c; margin-block-start: .46rem; padding-block-start: .41rem; font-size: .83rem; }
	.measure-detail b { color: var(--instrument-color); }
	.ph .chem-button { margin-block-start: .14rem; }
</style>
