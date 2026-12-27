import { acids, bases, maximumConcentration, maximumVolumeMl, Titration,
	type Acid, type Base } from './acid-base.js';
import { readDecimal } from './format.js';

export type SolutionField = 'acidVolume' | 'acidMolarity' | 'baseVolume' | 'baseMolarity' | 'waterVolume';

const initialSolution: Readonly<Record<SolutionField, string>> = {
	acidVolume: '25', acidMolarity: '0,1', baseMolarity: '0,1', baseVolume: '0', waterVolume: '0'
};

const maximum: Readonly<Record<SolutionField, number>> = {
	acidVolume: maximumVolumeMl,
	baseVolume: maximumVolumeMl,
	waterVolume: maximumVolumeMl,
	acidMolarity: maximumConcentration,
	baseMolarity: maximumConcentration
};

function readField(field: SolutionField, text: string) {
	const value = readDecimal(text);
	if (value !== undefined && value >= 0 && value <= maximum[field]) return value;
}

export class AcidBench {
	#acid = $state.raw<Acid>(acids[0]);
	#base = $state.raw<Base>(bases[0]);
	#inputs = $state<Record<SolutionField, string>>({ ...initialSolution });
	#baseVolumeAnchor = $state(0);

	#titration = $derived.by(() => {
		const acidVolumeMl = this.#value('acidVolume');
		const acidConcentration = this.#value('acidMolarity');
		const baseConcentration = this.#value('baseMolarity');
		const waterVolumeMl = this.#value('waterVolume');
		if (acidVolumeMl !== undefined && acidConcentration !== undefined && baseConcentration !== undefined &&
			waterVolumeMl !== undefined) {
			return new Titration({ acid: this.#acid, acidVolumeMl, acidConcentration, baseConcentration, waterVolumeMl });
		}
	});
	#baseVolume = $derived(this.#value('baseVolume'));
	#reading = $derived(this.#baseVolume === undefined ? undefined : this.#titration?.at(this.#baseVolume));
	#curveEnd = $derived(Math.min(maximumVolumeMl, 10 * Math.ceil(Math.max(
		50, (this.#titration?.equivalenceMl ?? 0) * 2, this.#baseVolumeAnchor
	) / 10)));
	#curve = $derived(this.#titration?.curve(this.#curveEnd) ?? []);

	get acid() { return this.#acid; }
	set acid(acid: Acid) { this.#acid = acid; }
	get base() { return this.#base; }
	set base(base: Base) { this.#base = base; }
	get inputs(): Readonly<Record<SolutionField, string>> { return this.#inputs; }
	get baseVolume() { return this.#baseVolume; }
	get waterVolume() { return this.#value('waterVolume'); }
	get totalVolume() {
		const acid = this.#value('acidVolume');
		const base = this.#baseVolume;
		const water = this.waterVolume;
		if (acid !== undefined && base !== undefined && water !== undefined) return acid + base + water;
	}
	get reading() { return this.#reading; }
	get acidMoles() { return this.#titration?.acidMoles; }
	get equivalenceMl() { return this.#titration?.equivalenceMl; }
	get curveEnd() { return this.#curveEnd; }
	get curve() { return this.#curve; }
	get hasVolumes() { return this.totalVolume !== 0; }

	get reactionInput() {
		return {
			reactants: `${this.#acid.formula}(aq) + ${this.#base.formula}(aq)`,
			products: `${this.#base.cation}${this.#acid.anion}(aq) + H2O(l)`
		};
	}

	setField(field: SolutionField, text: string) {
		this.#inputs[field] = text;
		if (field === 'baseVolume') {
			const volume = this.#value(field);
			if (volume !== undefined) this.#baseVolumeAnchor = volume;
		}
	}

	prepare(acid: Acid, base: Base, values: Partial<Record<SolutionField, string>>) {
		this.#acid = acid;
		this.#base = base;
		this.#inputs = { ...initialSolution, ...values };
		this.#baseVolumeAnchor = this.#value('baseVolume') ?? 0;
	}

	isValid(field: SolutionField) { return this.#value(field) !== undefined; }

	setBaseVolume(value: number) {
		this.#inputs.baseVolume = String(value).replace('.', ',');
	}

	reachEquivalence() {
		if (this.equivalenceMl !== undefined && this.equivalenceMl <= maximumVolumeMl) {
			this.setBaseVolume(this.equivalenceMl);
		}
	}

	#value(field: SolutionField) { return readField(field, this.#inputs[field]); }
}
