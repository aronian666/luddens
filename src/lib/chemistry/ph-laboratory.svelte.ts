import { AcidBench, type SolutionField } from './acid-bench.svelte.js';
import { acids, bases, maximumVolumeMl, type Acid, type Base } from './acid-base.js';

export type PhSample = Readonly<{
	id: string;
	name: string;
	formula: string;
	acid: Acid;
	base: Base;
	amounts: Partial<Record<SolutionField, string>>;
}>;

export const phSamples: readonly PhSample[] = [
	{ id: 'hcl', name: acids[0].name, formula: 'HCl', acid: acids[0], base: bases[0], amounts: {} },
	{ id: 'acetic', name: acids[1].name, formula: 'CH₃COOH', acid: acids[1], base: bases[0], amounts: {} },
	{ id: 'naoh', name: bases[0].name, formula: 'NaOH', acid: acids[0], base: bases[0],
		amounts: { acidVolume: '0', baseVolume: '25' } },
	{ id: 'water', name: 'Agua pura', formula: 'H₂O', acid: acids[0], base: bases[0],
		amounts: { acidVolume: '0', waterVolume: '25' } }
];

export const dilutionMl = 25;

export class PhLaboratory extends AcidBench {
	#sample = $state.raw(phSamples[0]);

	get sample() { return this.#sample; }
	get canDilute() {
		const water = this.waterVolume;
		return water !== undefined && water + dilutionMl <= maximumVolumeMl;
	}
	get hydronium() { return this.reading ? 10 ** -this.reading.pH : undefined; }

	select(sample: PhSample) {
		if (sample === this.#sample) return;
		this.#sample = sample;
		this.reset();
	}

	dilute() {
		const water = this.waterVolume;
		if (water !== undefined && water + dilutionMl <= maximumVolumeMl) {
			this.setField('waterVolume', String(water + dilutionMl));
		}
	}

	reset() {
		const { acid, base, amounts } = this.#sample;
		this.prepare(acid, base, amounts);
	}
}
