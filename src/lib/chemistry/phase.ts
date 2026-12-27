import { elementIdentities } from '#lib/atom/periodic-data.js';
import { elementalProperties } from './elemental-properties.js';
import { standardPressure, transitionAtPressure } from './phase-pressure.js';

export type Phase = 'solid' | 'liquid' | 'gas';
export type PhaseState = Phase | 'mixed' | 'unknown';
export type TemperatureUnit = '°C' | 'K';
export type Sample = Readonly<{
	symbol: string;
	name: string;
	atomicNumber?: number;
	meltingK?: number;
	boilingK?: number;
	sublimationK?: number;
	note?: string;
}>;

export const phaseLabels = { solid: 'Sólido', liquid: 'Líquido', gas: 'Gas' } as const;
export const roomK = 298.15;
export const maxTemperatureK = 6500;
const celsiusOffset = 273.15;

export function inTemperatureUnit(kelvin: number, unit: TemperatureUnit) {
	return unit === 'K' ? kelvin : kelvin - celsiusOffset;
}

export function inKelvin(value: number, unit: TemperatureUnit) {
	return unit === 'K' ? value : value + celsiusOffset;
}

const elementalNotes: Readonly<Record<string, string>> = {
	He: 'A 1 atm, el helio sigue líquido por debajo de su punto de ebullición.',
	C: 'El carbono sublima a 1 atm, como el grafito de referencia.',
	P: 'Los puntos de cambio corresponden al fósforo blanco.',
	As: 'El arsénico sublima a 1 atm.'
};

export const samples: readonly Sample[] = [
	{ symbol: 'H₂O', name: 'Agua', meltingK: 273.15, boilingK: 373.15 },
	...elementIdentities.map(element => {
		const [, meltingK, boilingK, sublimationK] = elementalProperties[element.symbol];
		const estimated = element.atomicNumber === 85 || element.atomicNumber === 87 || element.atomicNumber >= 97;
		const note = elementalNotes[element.symbol]
			?? (estimated && (meltingK || boilingK) ? 'Valores tabulados de referencia para un elemento radiactivo difícil de medir.' : undefined);
		return { ...element, meltingK, boilingK, sublimationK, note };
	})
];

export const samplesBySymbol: ReadonlyMap<string, Sample> = new Map(samples.map(sample => [sample.symbol, sample]));

type Transition = Readonly<{ label: string; temperatureK: number; phases: readonly Phase[] }>;

type Reading = Readonly<{
	state: PhaseState;
	label: string;
	phases: readonly Phase[];
	detail: string;
}>;

const readings: Readonly<Record<Phase, Reading>> = {
	solid: { state: 'solid', label: 'Sólido', phases: ['solid'], detail: 'Las partículas vibran alrededor de sus posiciones.' },
	liquid: { state: 'liquid', label: 'Líquido', phases: ['liquid'], detail: 'Las partículas permanecen juntas y se deslizan unas entre otras.' },
	gas: { state: 'gas', label: 'Gas', phases: ['gas'], detail: 'Las partículas se separan y chocan con las paredes del recipiente.' }
};

const unknown: Reading = {
	state: 'unknown', label: 'Fase sin datos', phases: [],
	detail: 'Los datos tabulados de la muestra cubren otras condiciones.'
};

const meltingReferences: Readonly<Record<string, number>> = { H: 13.957, N: 63.151, Na: 370.95 };

export class PhaseDiagram {
	readonly transitions: readonly Transition[];
	readonly adjustsToPressure: boolean;
	#meltingK?: number;
	#boilingK?: number;
	#sublimationK?: number;

	constructor(readonly sample: Sample, pressure = standardPressure) {
		const boundary = transitionAtPressure(sample.symbol, pressure);
		this.adjustsToPressure = boundary !== undefined;
		if (boundary?.sublimates || sample.sublimationK !== undefined) {
			this.#sublimationK = boundary?.vaporK ?? sample.sublimationK;
			this.transitions = [{ label: 'Sublimación', temperatureK: this.#sublimationK!, phases: ['solid', 'gas'] }];
			return;
		}

		this.#meltingK = meltingReferences[sample.symbol] ?? sample.meltingK;
		this.#boilingK = boundary?.vaporK ?? sample.boilingK;
		if (boundary?.tripleK !== undefined) {
			this.transitions = [{ label: 'Punto triple', temperatureK: boundary.tripleK, phases: ['solid', 'liquid', 'gas'] }];
			return;
		}
		const transitions: Transition[] = [];
		if (this.#meltingK !== undefined) transitions.push({ label: 'Fusión', temperatureK: this.#meltingK, phases: ['solid', 'liquid'] });
		if (this.#boilingK !== undefined) transitions.push({ label: 'Ebullición', temperatureK: this.#boilingK, phases: ['liquid', 'gas'] });
		this.transitions = transitions;
	}

	at(temperatureK: number): Reading {
		const crossing = this.transitions.find(point => Math.abs(temperatureK - point.temperatureK) < 1e-7);
		if (crossing) {
			const names = crossing.phases.map(phase => phaseLabels[phase].toLowerCase());
			const label = new Intl.ListFormat('es').format(names);
			return {
				state: 'mixed', label: label.charAt(0).toUpperCase() + label.slice(1), phases: crossing.phases,
				detail: 'En esta condición pueden coexistir las fases indicadas.'
			};
		}
		if (this.#sublimationK !== undefined) return readings[temperatureK < this.#sublimationK ? 'solid' : 'gas'];
		if (this.#meltingK !== undefined && temperatureK < this.#meltingK) return readings.solid;
		if (this.#boilingK !== undefined && temperatureK > this.#boilingK) return readings.gas;
		if (this.#boilingK !== undefined && (this.#meltingK !== undefined || this.sample.symbol === 'He')) return readings.liquid;
		return unknown;
	}

	visibleRange(anchorK: number) {
		const first = this.transitions.at(0)?.temperatureK;
		const last = this.transitions.at(-1)?.temperatureK;
		if (first === undefined || last === undefined) return { min: 0, max: maxTemperatureK };
		const pad = Math.max(10, Math.round((last - first) * 0.12));
		return {
			min: Math.max(0, Math.floor((Math.min(first, roomK, anchorK) - pad) / 10) * 10),
			max: Math.min(maxTemperatureK, Math.ceil((Math.max(last, roomK, anchorK) + pad) / 10) * 10)
		};
	}

	regions(min: number, max: number) {
		const bounds = [min, ...this.transitions.map(point => point.temperatureK).filter(k => min < k && k < max), max];
		return bounds.slice(1).map((end, index) => ({
			start: bounds[index], end, state: this.at((bounds[index] + end) / 2).state
		}));
	}

	temperatureFor(phase: Phase) {
		const region = this.regions(0, maxTemperatureK).find(region => region.state === phase);
		if (!region) return;
		const { start, end } = region;
		if (start < roomK && roomK < end) return roomK;
		if (phase === 'solid') return end - Math.min(18, (end - start) / 2);
		if (phase === 'gas') return start + Math.min(50, (end - start) / 2);
		return (start + end) / 2;
	}
}
