// A six-base fragment, read from the template strand in the 3′ → 5′ direction.
const complements = { A: 'U', T: 'A', C: 'G', G: 'C' } as const;
const code: Record<string, string> = {
	AUG: 'Met', GCU: 'Ala', GUU: 'Val', GAU: 'Asp', GGU: 'Gly'
};
export const bases = ['G', 'A', 'T', 'C'] as const;
export type Base = (typeof bases)[number];

export class GeneFragment {
	readonly template: readonly Base[];

	constructor(base: Base) {
		this.template = ['T', 'A', 'C', 'C', base, 'A'];
	}

	get message() {
		return this.template.map(base => complements[base]).join('');
	}

	get peptide() {
		return [code[this.message.slice(0, 3)], code[this.message.slice(3)]];
	}
}
