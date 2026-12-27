import { readReactionSide } from './chemical-formula.js';

export const solutes = [
	{ name: 'Cloruro de sodio', formula: 'NaCl', color: '#8fead7' },
	{ name: 'Glucosa', formula: 'C6H12O6', color: '#f8cc82' },
	{ name: 'Cloruro de potasio', formula: 'KCl', color: '#c6b5ff' }
].map(({ name, formula, color }) => {
	const { display, molarMass } = readReactionSide(formula)[0];
	return { name, formula, display, molarMass, color };
});

export class Solution {
	constructor(readonly moles: number, readonly volumeMl: number) {}

	get volumeLiters() { return this.volumeMl / 1000; }
	get molarity() { return this.moles / this.volumeLiters; }
}

const initialReference = new Solution(0.25, 250);
const initialSolution = new Solution(0.25, 500);

export class MolarityLaboratory {
	readonly maxMoles = 0.5;
	readonly minVolume = 250;
	readonly maxVolume = 1000;

	#solute = $state.raw(solutes[0]);
	#reference = $state.raw(initialReference);
	#solution = $state.raw(initialSolution);

	get solute() { return this.#solute; }
	get reference() { return this.#reference; }
	get solution() { return this.#solution; }
	get grams() { return this.#solution.moles * this.#solute.molarMass; }
	get canDoubleVolume() { return this.#solution.volumeMl * 2 <= this.maxVolume; }

	selectSolute(formula: string) {
		const solute = solutes.find(sample => sample.formula === formula);
		if (solute) this.#solute = solute;
	}

	setMoles(moles: number) {
		if (Number.isFinite(moles) && moles >= 0 && moles <= this.maxMoles) {
			this.#solution = new Solution(moles, this.#solution.volumeMl);
		}
	}

	setVolume(volumeMl: number) {
		if (Number.isFinite(volumeMl) && volumeMl >= this.minVolume && volumeMl <= this.maxVolume) {
			this.#solution = new Solution(this.#solution.moles, volumeMl);
		}
	}

	saveReference() { this.#reference = this.#solution; }

	doubleVolume() {
		if (this.canDoubleVolume) this.setVolume(this.#solution.volumeMl * 2);
	}

	reset() {
		this.#solute = solutes[0];
		this.#reference = initialReference;
		this.#solution = initialSolution;
	}
}
