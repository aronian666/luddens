import { sampleSpecies } from './chamber-species.js';
import type { ChamberSpecimen } from './laboratory.svelte.js';
import { samplesBySymbol } from './phase.js';
import { gasLimits, solveIdealGas, standardGas, type GasState, type GasVariable, type PistonMode } from './ideal-gas.js';

const argon = sampleSpecies(samplesBySymbol.get('Ar')!);
const { min: minVolume, max: maxVolume } = gasLimits.volume;

export class IdealGasLaboratory {
	#mode = $state<PistonMode>('volume');
	#inputs = $state.raw<GasState>(standardGas);
	#playing = $state(false);
	#trails = $state(false);
	#run = $state(0);

	#state = $derived<GasState>({
		...this.#inputs,
		[this.calculated]: solveIdealGas(this.calculated, this.#inputs)
	});
	#specimen = $derived<ChamberSpecimen>({
		key: 'ideal-gas/' + this.#run,
		layers: [{ phase: 'gas', shade: '#79cfee', groups: [{ species: argon, weight: 1 }] }],
		gasVolume: this.#state.volume,
		pistonCapacity: maxVolume,
		gasParticleCount: Math.round(this.#state.moles * 20),
		speedRatio: Math.sqrt(this.#state.temperature / standardGas.temperature)
	});

	get mode() { return this.#mode; }
	get calculated() { return this.#mode === 'volume' ? 'pressure' : 'volume'; }
	get state() { return this.#state; }
	get specimen() { return this.#specimen; }
	get playing() { return this.#playing; }
	set playing(playing: boolean) { this.#playing = playing; }
	get trails() { return this.#trails; }
	set trails(trails: boolean) { this.#trails = trails; }

	setMode(mode: PistonMode) {
		if (mode === this.#mode) return;
		this.#inputs = this.#state;
		this.#mode = mode;
	}

	range(variable: GasVariable) {
		const gas = this.#state;
		if (variable === 'pressure') return {
			min: solveIdealGas('pressure', { ...gas, volume: maxVolume }),
			max: solveIdealGas('pressure', { ...gas, volume: minVolume }),
			step: 10
		};

		const limits = gasLimits[variable];
		if (this.#mode === 'volume' || variable === 'volume') return limits;

		// At constant pressure, changing T or n must keep the piston inside the cylinder.
		return {
			min: Math.min(gas[variable], Math.max(limits.min, solveIdealGas(variable, { ...gas, volume: minVolume }))),
			max: Math.max(gas[variable], Math.min(limits.max, solveIdealGas(variable, { ...gas, volume: maxVolume }))),
			step: limits.step
		};
	}

	setValue(variable: GasVariable, value: number) {
		if (variable === this.calculated || !Number.isFinite(value)) return;
		const { min, max } = this.range(variable);
		const bounded = Math.max(min, Math.min(max, value));
		if (bounded !== this.#state[variable]) this.#inputs = { ...this.#inputs, [variable]: bounded };
	}

	adjust(variable: GasVariable, direction: -1 | 1) {
		this.setValue(variable, this.#state[variable] + direction * this.range(variable).step);
	}

	reset() {
		this.#mode = 'volume';
		this.#inputs = standardGas;
		this.#playing = false;
		this.#trails = false;
		this.#run++;
	}
}
