import { Vector3 } from 'three';
import { atomColor, reactionSpecies, water } from './chamber-species.js';
import { chargeForce } from './interaction-dynamics.js';
import { interactionSpecies } from './interaction-species.js';
import { reactionEquation, type BalancedReaction, type BalancedSpecies } from './reaction.js';

type Bond = readonly [number, number, order?: number];
type Site = readonly [symbol: string, x: number, y: number, z: number];
type Structure = Readonly<{ sites: readonly Site[]; bonds: readonly Bond[] }>;
export type ReactionAtom3D = Readonly<{ symbol: string; position: Vector3; radius: number; color: string }>;
export type ReactionBond3D = Readonly<{ a: number; b: number; width: number; order: number }>;
type GroupSite = { index: number; charge: number };
type Arrangement = { atoms: ReactionAtom3D[]; bonds: Bond[]; groups: GroupSite[][] };
const partialCharges = new Map([
	['H2O', interactionSpecies.water.sites.map(site => site.charge)],
	['HCl', interactionSpecies.hcl.sites.map(site => site.charge)],
	['CO2', interactionSpecies.carbonDioxide.sites.map(site => site.charge)],
	['NaCl', [1, -1]], ['AgCl', [1, -1]], ['NaOH', [1, -1, 0]]
]);

const up = new Vector3(0, 1, 0);
const maxSpecies = 9;
const unit = 0.72;

function fromSample(symbols: readonly string[], model: typeof water, order = 1): Structure {
	return { sites: model.sites.map((site, index) => [symbols[index], site.x * unit, site.y * unit, 0]),
		bonds: model.bonds.map(([a, b]) => [a, b, order]) };
}

const sitesByFormula = new Map<string, Structure>([
	['H2:0', fromSample(['H', 'H'], reactionSpecies('H2', 'H₂', false))],
	['O2:0', fromSample(['O', 'O'], reactionSpecies('O2', 'O₂', false), 2)],
	['N2:0', fromSample(['N', 'N'], reactionSpecies('N2', 'N₂', false), 3)],
	['Cl2:0', fromSample(['Cl', 'Cl'], reactionSpecies('Cl2', 'Cl₂', false))],
	['HCl:0', fromSample(['H', 'Cl'], reactionSpecies('HCl', 'HCl', false))],
	['H2O:0', fromSample(['O', 'H', 'H'], water)],
	['CO2:0', fromSample(['C', 'O', 'O'], reactionSpecies('CO2', 'CO₂', false), 2)],
	['CH4:0', {
		sites: [['C', 0, 0, 0], ['H', .49, .49, .49], ['H', -.49, -.49, .49], ['H', -.49, .49, -.49], ['H', .49, -.49, -.49]],
		bonds: [[0, 1], [0, 2], [0, 3], [0, 4]]
	}],
	['H2O2:0', {
		sites: [['O', -.49, 0, 0], ['O', .49, 0, 0], ['H', -.67, .65, 0], ['H', .67, -.24, .60]],
		bonds: [[0, 1], [0, 2], [1, 3]]
	}],
	['NaOH:0', { sites: [['Na', .77, 0, 0], ['O', -.25, 0, 0], ['H', -.89, 0, 0]], bonds: [[1, 2]] }],
	['OH:-1', { sites: [['O', .05, 0, 0], ['H', -.60, 0, 0]], bonds: [[0, 1]] }],
	['NaCl:0', { sites: [['Na', .58, 0, 0], ['Cl', -.58, 0, 0]], bonds: [] }],
	['AgCl:0', { sites: [['Ag', .46, 0, 0], ['Cl', -.46, 0, 0]], bonds: [] }]
]);
for (const [symbol, charge] of [
	['Ag', 1], ['Cl', -1], ['Na', 1], ['H', 1],
	['Ag', 0], ['Zn', 0], ['Zn', 2], ['Cu', 0], ['Cu', 2]
] as const) {
	sitesByFormula.set(symbol + ':' + charge, { sites: [[symbol, 0, 0, 0]], bonds: [] });
}

function arrange(side: readonly BalancedSpecies[]): Arrangement | undefined {
	const count = side.reduce((total, species) => total + species.coefficient, 0);
	if (count > maxSpecies) return;
	const atoms: ReactionAtom3D[] = [];
	const bonds: Bond[] = [];
	const groups: GroupSite[][] = [];
	let group = 0;
	for (const species of side) {
		const structure = sitesByFormula.get(species.formula + ':' + species.charge);
		if (!structure) return;
		for (let n = 0; n < species.coefficient; n++, group++) {
			const angle = 2 * Math.PI * group / count;
			const distance = count === 1 ? 0 : count === 2 ? 1.25 : 2.24;
			const origin = new Vector3(distance * Math.cos(angle), count > 2 ? .2 * Math.sin(angle * 2) : 0, distance * Math.sin(angle));
			const offset = atoms.length;
			for (const [symbol, x, y, z] of structure.sites) {
				const position = new Vector3(x, y, z).applyAxisAngle(up, angle + 0.32).add(origin);
				atoms.push({ symbol, position, radius: symbol === 'H' ? .245 : symbol === 'O' ? .36 : .41, color: atomColor(symbol) });
			}
			const charges = partialCharges.get(species.formula);
			groups.push(structure.sites.map((_, index) => ({
				index: offset + index, charge: structure.sites.length === 1 ? species.charge : charges?.[index] ?? 0
			})));
			for (const [a, b, order] of structure.bonds) bonds.push([offset + a, offset + b, order]);
		}
	}
	return { atoms, bonds, groups };
}

const key = (a: number, b: number) => Math.min(a, b) + '-' + Math.max(a, b);
const ease = (value: number) => value ** 2 * (3 - 2 * value);
const clamp = (value: number) => Math.min(1, Math.max(0, value));

export class ReactionStoryboard {
	readonly atoms: readonly ReactionAtom3D[];
	readonly equation: string;
	readonly #from: Arrangement;
	readonly #to: readonly Vector3[];
	readonly #productGroups: readonly GroupSite[][];
	readonly #bondChanges: readonly { a: number; b: number; before: number; after: number }[];

	private constructor(reaction: BalancedReaction, from: Arrangement, to: Arrangement, mapping: readonly number[]) {
		this.#from = from;
		this.#to = mapping.map(index => to.atoms[index].position);
		this.#productGroups = to.groups.map(group => group.map(site => ({ ...site, index: mapping.indexOf(site.index) })));
		this.atoms = from.atoms.map(atom => ({ ...atom, position: atom.position.clone() }));
		this.equation = reactionEquation(reaction);
		const source = new Set(from.bonds.map(([a, b]) => key(a, b)));
		const ending = to.bonds.map(([a, b, order = 1]) => [mapping.indexOf(a), mapping.indexOf(b), order] as const);
		const target = new Map(ending.map(([a, b, order]) => [key(a, b), order]));
		this.#bondChanges = [
			...from.bonds.map(([a, b, order = 1]) => ({ a, b, before: order, after: target.get(key(a, b)) ?? 0 })),
			...ending.filter(([a, b]) => !source.has(key(a, b))).map(([a, b, order]) => ({ a, b, before: 0, after: order }))
		];
	}

	static fromReaction(reaction: BalancedReaction) {
		const from = arrange(reaction.reactants);
		const to = arrange(reaction.products);
		if (!from || !to || from.atoms.length !== to.atoms.length) return;
		const used = new Set<number>();
		const mapping: number[] = [];
		for (const atom of from.atoms) {
			let closest = Infinity;
			let match = -1;
			for (const [index, target] of to.atoms.entries()) {
				if (target.symbol !== atom.symbol || used.has(index)) continue;
				const distance = atom.position.distanceToSquared(target.position);
				if (distance >= closest) continue;
				match = index;
				closest = distance;
			}
			if (match < 0) return;
			used.add(match);
			mapping.push(match);
		}
		return new ReactionStoryboard(reaction, from, to, mapping);
	}

	at(percent: number) {
		const progress = clamp(percent / 100);
		const movement = ease(progress);
		this.atoms.forEach(({ position }, index) => {
			const start = this.#from.atoms[index].position;
			const target = this.#to[index];
			const rise = Math.min(start.distanceTo(target) * 0.2, 0.65);
			position.copy(start).lerp(target, movement);
			position.y += rise * Math.sin(Math.PI * movement) * (index % 2 ? -1 : 1);
		});
		this.#applyIntermolecularForces(progress);
		const bonds: ReactionBond3D[] = [];
		for (const { a, b, before, after } of this.#bondChanges) {
			const order = progress < .5 ? before : after;
			const weight = before === after ? 1 : progress < .5 ? 1 - ease(clamp(progress * 2)) : ease(clamp(progress * 2 - 1));
			if (order && weight > .015) bonds.push({ a, b, order, width: .071 * weight });
		}
		return { atoms: this.atoms, bonds };
	}

	#applyIntermolecularForces(progress: number) {
		// Keep the balanced endpoint structures fixed. Between them, translate each
		// group as a unit under the softened charge forces used in the free chamber.
		const strength = 2.5 * Math.sin(2 * Math.PI * progress) ** 2;
		if (strength < 1e-8) return;
		const groups = progress < 0.5 ? this.#from.groups : this.#productGroups;
		const displacements = groups.map(() => new Vector3());
		const direction = new Vector3();
		for (const [i, group] of groups.entries()) {
			for (let j = i + 1; j < groups.length; j++) {
				for (const a of group) {
					if (!a.charge) continue;
					for (const b of groups[j]) {
						if (!b.charge) continue;
						direction.subVectors(this.atoms[b.index].position, this.atoms[a.index].position);
						const force = chargeForce(direction.lengthSq(), a.charge * b.charge);
						displacements[i].addScaledVector(direction, force);
						displacements[j].addScaledVector(direction, -force);
					}
				}
			}
		}
		for (const [i, group] of groups.entries()) {
			const shift = displacements[i].multiplyScalar(strength / group.length).clampLength(0, 0.18);
			for (const site of group) this.atoms[site.index].position.add(shift);
		}
	}

}
