import { AcidBench } from './acid-bench.svelte.js';
import { PhaseBench } from './phase-bench.svelte.js';
import { ReactionBench } from './reaction-bench.svelte.js';
import { materialColor, reactionSpecies, sampleSpecies, water, type ParticleSpecies } from './chamber-species.js';
import { PhaseDiagram, roomK, samplesBySymbol, type Phase } from './phase.js';
import { idealGasConstant as gasConstant } from './ideal-gas.js';
import { indicatorColor } from './acid-base.js';

type Loading = 'element' | 'reaction' | 'solution';
export type ParticleGroup = Readonly<{ species: ParticleSpecies; weight: number }>;
export type ChamberLayer = Readonly<{ phase: Phase; shade: string; groups: readonly ParticleGroup[] }>;
export type ChamberSpecimen = Readonly<{
	key: string;
	layers: readonly ChamberLayer[];
	reaction?: boolean;
	gasVolume?: number;
	gasParticleCount?: number;
	pistonCapacity?: number;
	speedRatio: number;
	magneticResponse?: ParticleSpecies['magneticResponse'];
}>;

const litersGasConstant = gasConstant / 101.325;
const gasRms = (temperatureK: number, gramsPerMol: number) => Math.sqrt(3 * gasConstant * temperatureK / (gramsPerMol / 1000));
const solvent = samplesBySymbol.get('H₂O')!;

export class ChemistryLaboratory {
	readonly phase = new PhaseBench();
	readonly reaction = new ReactionBench();
	readonly acid = new AcidBench();
	#loading = $state<Loading>('element');

	#species = $derived(sampleSpecies(this.phase.sample));
	#relativeMotion = $derived(Math.sqrt(this.phase.temperatureK / roomK));
	#gasVolume = $derived(this.#loading === 'element' && this.phase.reading.phases.includes('gas')
		? litersGasConstant * this.phase.temperatureK / this.phase.pressure : undefined);
	#rmsSpeed = $derived(this.#gasVolume !== undefined && this.#species.mass
		? gasRms(this.phase.temperatureK, this.#species.mass) : undefined);
	#solventDiagram = $derived(new PhaseDiagram(solvent, this.phase.pressure));
	#solventReading = $derived(this.#solventDiagram.at(this.phase.temperatureK));
	#phReading = $derived(this.#loading === 'solution' && Math.abs(this.phase.temperatureK - roomK) < 1e-7
		? this.acid.reading : undefined);

	#specimen = $derived.by((): ChamberSpecimen => {
		if (this.#loading === 'reaction') {
			const mixture = this.reaction.chamberMixture;
			const reactants = mixture?.reactants.flatMap(row => row.remaining > 0 ? [{
				species: reactionSpecies(row.species.formula, row.species.display, false), weight: row.remaining
			}] : []) ?? [];
			const products = mixture?.products.flatMap(row => row.moles > 0 ? [{
				species: reactionSpecies(row.species.formula, row.species.display, true), weight: row.moles
			}] : []) ?? [];
			return {
				key: this.reaction.input.reactants + ' → ' + this.reaction.input.products,
				layers: reactants.length || products.length ? [{ phase: 'gas', shade: '#8fb9e9', groups: [...reactants, ...products] }] : [],
				speedRatio: this.#relativeMotion, reaction: true
			};
		}
		if (this.#loading === 'solution') {
			return {
				key: 'solution', speedRatio: this.#relativeMotion, magneticResponse: water.magneticResponse,
				layers: this.acid.reading ? this.#solventReading.phases.map(phase => ({
					phase, shade: phase === 'liquid' && this.#phReading ? indicatorColor(this.#phReading.pH) : materialColor(solvent.symbol, phase),
					groups: [{ species: water, weight: 1 }]
				})) : []
			};
		}
		const { symbol } = this.phase.sample;
		return {
			key: symbol + ':' + this.phase.reading.state,
			layers: this.phase.reading.phases.map(phase => ({
				phase, shade: materialColor(symbol, phase), groups: [{ species: this.#species, weight: 1 }]
			})),
			gasVolume: this.#gasVolume,
			speedRatio: this.#rmsSpeed === undefined ? this.#relativeMotion : this.#rmsSpeed / 500,
			magneticResponse: this.#species.magneticResponse === 'paramagnetic'
				&& !this.phase.reading.phases.some(phase => phase !== 'solid') ? undefined : this.#species.magneticResponse
		};
	});

	get loading() { return this.#loading; }
	get species() { return this.#species; }
	get relativeMotion() { return this.#relativeMotion; }
	get gasVolume() { return this.#gasVolume; }
	get rmsSpeed() { return this.#rmsSpeed; }
	get phReading() { return this.#phReading; }
	get specimen() { return this.#specimen; }
	get hasWater() { return this.#specimen.layers.some(layer => layer.phase !== 'gas' && layer.groups.some(group => group.species.water)); }
	get name() {
		if (this.#loading === 'solution') return 'Disolución acuosa';
		if (this.#loading === 'reaction') return 'Mezcla de reacción';
		return this.phase.sample.name;
	}
	get stateLabel() {
		if (this.#loading === 'solution') return this.acid.reading ? this.#solventReading.label + ' · modelo del agua' : 'Recipiente vacío';
		if (this.#loading === 'reaction') return this.#specimen.layers.length ? 'Mezcla teórica' : 'Recipiente vacío';
		return this.phase.reading.label + (!this.phase.diagram.adjustsToPressure
			&& this.phase.pressure !== 1 && this.phase.reading.state !== 'unknown' ? ' a 1 atm (referencia)' : '');
	}

	placeElement(symbol: string) {
		if (!this.phase.chooseSample(symbol)) return;
		if (this.#loading !== 'element') this.phase.view = 'particles';
		this.#loading = 'element';
	}

	placeReaction() {
		if (!this.reaction.chamberMixture) return false;
		this.#loading = 'reaction';
		this.reaction.progress = 0;
		this.phase.view = 'particles';
		return true;
	}

	placeSolution() {
		if (!this.acid.reading) return false;
		this.#loading = 'solution';
		this.phase.setTemperature(roomK);
		this.phase.view = 'sample';
		return true;
	}

	prepareNeutralization() {
		const acid = this.acid.acidMoles;
		const base = this.acid.reading?.baseMoles;
		this.reaction.load(this.acid.reactionInput, acid !== undefined && base !== undefined ? [acid, base] : undefined);
		return this.placeReaction();
	}
}
