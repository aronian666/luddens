import { readDecimal } from './format.js';
import { maxPressure, minPressure, standardPressure } from './phase-pressure.js';
import { inKelvin, inTemperatureUnit, maxTemperatureK, PhaseDiagram, roomK, samplesBySymbol,
	type Phase, type TemperatureUnit } from './phase.js';

const defaultSample = samplesBySymbol.get('N')!;
const inputText = (value: number) => String(Number(value.toFixed(3))).replace('.', ',');

export class PhaseBench {
	#sample = $state.raw(defaultSample);
	#temperatureK = $state(roomK);
	#pressure = $state(standardPressure);
	#unit = $state<TemperatureUnit>('°C');
	#rangeAnchor = $state(roomK);
	#temperatureInput = $state('25');
	#pressureInput = $state('1');
	#temperatureError = $state('');
	#pressureError = $state('');
	#playing = $state(true);
	#playback = $state(1);
	#view = $state<'particles' | 'sample'>('particles');
	#trails = $state(true);
	#electric = $state(false);
	#magnetic = $state(false);
	#hydrogen = $state(true);

	#diagram = $derived(new PhaseDiagram(this.#sample, this.#pressure));
	#reading = $derived(this.#diagram.at(this.#temperatureK));
	#range = $derived(this.#diagram.visibleRange(this.#rangeAnchor));

	get sample() { return this.#sample; }
	get diagram() { return this.#diagram; }
	get reading() { return this.#reading; }
	get range() { return this.#range; }
	get temperatureK() { return this.#temperatureK; }
	get pressure() { return this.#pressure; }
	get unit() { return this.#unit; }
	get temperatureInput() { return this.#temperatureInput; }
	get pressureInput() { return this.#pressureInput; }
	get temperatureError() { return this.#temperatureError; }
	get pressureError() { return this.#pressureError; }
	get playing() { return this.#playing; }
	set playing(value: boolean) { this.#playing = value; }
	get playback() { return this.#playback; }
	set playback(rate: number) { this.#playback = rate; }
	get view() { return this.#view; }
	set view(view: 'particles' | 'sample') { this.#view = view; }
	get trails() { return this.#trails; }
	set trails(value: boolean) { this.#trails = value; }
	get electric() { return this.#electric; }
	set electric(value: boolean) { this.#electric = value; }
	get magnetic() { return this.#magnetic; }
	set magnetic(value: boolean) { this.#magnetic = value; }
	get hydrogen() { return this.#hydrogen; }
	set hydrogen(value: boolean) { this.#hydrogen = value; }

	chooseSample(symbol: string) {
		const sample = samplesBySymbol.get(symbol);
		if (!sample) return false;
		this.#sample = sample;
		this.#rangeAnchor = this.#temperatureK;
		return true;
	}

	changeUnit(unit: TemperatureUnit) {
		this.#unit = unit;
		this.#syncTemperatureInput();
	}

	editTemperature(text: string) {
		this.#temperatureInput = text;
		this.#temperatureError = '';
	}

	editPressure(text: string) {
		this.#pressureInput = text;
		this.#pressureError = '';
	}

	applyTemperature() {
		const value = readDecimal(this.#temperatureInput);
		if (value === undefined) {
			this.#temperatureError = 'Escribe una temperatura con punto o coma decimal.';
			return false;
		}
		const kelvin = inKelvin(value, this.#unit);
		if (kelvin < 0 || kelvin > maxTemperatureK) {
			this.#temperatureError = this.#unit === 'K' ? 'Usa una temperatura de 0 a 6500 K.'
				: 'Usa una temperatura de −273,15 a 6226,85 °C.';
			return false;
		}
		this.setTemperature(kelvin);
		return true;
	}

	applyPressure() {
		const value = readDecimal(this.#pressureInput);
		if (value === undefined || value < minPressure || value > maxPressure) {
			this.#pressureError = 'Escribe una presión entre 0,1 y 10 atm.';
			return false;
		}
		this.setPressure(value);
		return true;
	}

	setTemperature(kelvin: number) {
		if (!Number.isFinite(kelvin) || kelvin < 0 || kelvin > maxTemperatureK) return;
		if (kelvin < this.#range.min || kelvin > this.#range.max) this.#rangeAnchor = kelvin;
		this.#temperatureK = kelvin;
		this.#syncTemperatureInput();
	}

	setPressure(atmospheres: number) {
		if (!Number.isFinite(atmospheres) || atmospheres < minPressure || atmospheres > maxPressure) return;
		this.#rangeAnchor = this.#temperatureK;
		this.#pressure = atmospheres;
		this.#pressureInput = String(atmospheres).replace('.', ',');
		this.#pressureError = '';
	}

	goToPhase(phase: Phase) {
		const temperatureK = this.#diagram.temperatureFor(phase);
		if (temperatureK !== undefined) this.setTemperature(temperatureK);
	}

	#syncTemperatureInput() {
		this.#temperatureInput = inputText(inTemperatureUnit(this.#temperatureK, this.#unit));
		this.#temperatureError = '';
	}
}
