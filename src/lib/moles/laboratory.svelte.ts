import type { PeriodicAtom } from '#lib/atom/elements.js';

const avogadroCount = 602_214_076_000_000_000_000_000n;
const digits = avogadroCount.toString();

export const avogadro = {
	coefficient: digits[0] + ',' + digits.slice(1).replace(/0+$/, ''),
	exponent: digits.length - 1,
	exact: new Intl.NumberFormat('es', { useGrouping: 'always' }).formatToParts(avogadroCount)
		.map(part => part.type === 'group' ? ' ' : part.value).join('')
} as const;

export const countingGroups = [
	{ id: 'docena', label: '1 docena', count: 12 },
	{ id: 'centena', label: '1 centena', count: 100 },
	{ id: 'mol', label: '1 mol', count: avogadroCount }
] as const;

export const samples = {
	agua: { particles: 'moléculas de agua', symbol: 'H₂O', color: '#8ce4ff' },
	carbono: { particles: 'átomos de carbono', symbol: 'C', color: '#a8f5ce' },
	sodio: { particles: 'iones de sodio', symbol: 'Na⁺', color: '#f1c59c' }
} as const;

type CountingGroup = typeof countingGroups[number];
type SampleId = keyof typeof samples;

export class MoleLaboratory {
	#group = $state.raw<CountingGroup>(countingGroups[0]);
	#sampleId = $state<SampleId>('agua');
	#element = $state.raw<PeriodicAtom>();
	readonly #colors = { metal: '#94caff', metalloid: '#ffd078', nonmetal: '#a8f5ce' };

	get group() { return this.#group; }
	set group(group: CountingGroup) { this.#group = group; }

	get sampleId() { return this.#element ? undefined : this.#sampleId; }
	set sampleId(id: SampleId | undefined) {
		if (!id) return;
		this.#sampleId = id;
		this.#element = undefined;
	}

	get atomicNumber() { return this.#element?.protons; }

	chooseElement(atom: PeriodicAtom) { this.#element = atom; }

	get sample() {
		const atom = this.#element;
		return atom ? {
			particles: 'átomos de ' + atom.name.toLowerCase(),
			symbol: atom.symbol,
			color: this.#colors[atom.category]
		} : samples[this.#sampleId];
	}
}
