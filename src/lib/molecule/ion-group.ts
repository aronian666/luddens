import { chargeLabel } from './lewis-specimen.js';
import type { LewisAtom } from './lewis-board.js';

export class IonGroup {
	readonly members: readonly number[];

	constructor(ids: readonly number[]) {
		this.members = Object.freeze([...new Set(ids)]);
	}

	static assemble(atoms: readonly LewisAtom[], reserve: readonly number[], previous: readonly IonGroup[],
		position: (id: number) => { x: number; y: number }): IonGroup[] {
		const pending = new Set(reserve);
		const candidates = atoms.filter(({ id, specimen }) => {
			if (pending.has(id) || specimen.sharedPairs || !specimen.charge) return false;
			return specimen.charge > 0 ? specimen.element.metal && specimen.freeElectrons === 0
				: specimen.freeElectrons === Math.min(8, specimen.capacity);
		});
		const available = new Map(candidates.map(atom => [atom.id, atom] as const));
		const groups: IonGroup[] = [];
		for (const group of previous) {
			const members = group.members.map(id => available.get(id));
			if (members.some(atom => !atom) || members.reduce((sum, atom) => sum + (atom?.specimen.charge ?? 0), 0)) continue;
			groups.push(group);
			for (const id of group.members) available.delete(id);
		}

		const distance = (a: number, b: number) => {
			const from = position(a), to = position(b);
			return (from.x - to.x) ** 2 + (from.y - to.y) ** 2;
		};
		const sharesOrigin = (a: LewisAtom, b: LewisAtom) => a.origins.includes(b.id) || b.origins.includes(a.id);
		for (const seed of available.values()) {
			const members = [seed];
			let charge = seed.specimen.charge;
			while (charge) {
				// Prefer ions that received the group's electrons, then the nearest available pieces.
				const next = [...available.values()].filter(atom => atom.specimen.charge * charge < 0 && !members.includes(atom))
					.map(atom => ({ atom, related: members.some(member => sharesOrigin(atom, member)),
						distance: Math.min(...members.map(member => distance(atom.id, member.id))) }))
					.sort((a, b) => Number(b.related) - Number(a.related) || a.distance - b.distance)[0];
				if (!next) break;
				members.push(next.atom);
				charge += next.atom.specimen.charge;
			}
			if (charge) continue;
			const group = new IonGroup(members.map(atom => atom.id));
			groups.push(group);
			for (const id of group.members) available.delete(id);
		}
		return groups;
	}

	inspect(atoms: readonly LewisAtom[]) {
		const pieces = atoms.filter(atom => this.members.includes(atom.id));
		const eligible = pieces.every(({ specimen }) => specimen.charge !== 0 && specimen.sharedPairs === 0);
		const positive = pieces.some(({ specimen }) => specimen.charge > 0);
		const negative = pieces.some(({ specimen }) => specimen.charge < 0);
		const valid = pieces.length === this.members.length && eligible && positive && negative;
		const charge = pieces.reduce((sum, atom) => sum + atom.specimen.charge, 0);
		const sodium = pieces.filter(({ specimen }) => specimen.element.symbol === 'Na' && specimen.charge === 1).length;
		const chloride = pieces.filter(({ specimen }) => specimen.element.symbol === 'Cl' && specimen.charge === -1).length;
		const counts = new Map<string, number>();
		const ions = new Map<string, number>();
		const cations = new Set<string>();
		for (const { specimen } of pieces) {
			const symbol = specimen.element.symbol;
			const label = symbol + chargeLabel(specimen.charge);
			if (specimen.charge > 0) cations.add(symbol);
			ions.set(label, (ions.get(label) ?? 0) + 1);
			counts.set(symbol, (counts.get(symbol) ?? 0) + 1);
		}
		let formula = [...counts].sort(([a], [b]) => Number(cations.has(b)) - Number(cations.has(a)) || a.localeCompare(b))
			.map(([symbol, count]) => symbol + (count === 1 ? '' : String(count).replace(/\d/g, digit => '₀₁₂₃₄₅₆₇₈₉'[Number(digit)]))).join('');
		let message = 'Esta composición aún no tiene un ejemplo en el catálogo.';
		if (valid && sodium + chloride === pieces.length) {
			if (sodium === chloride) {
				formula = 'NaCl';
				message = 'NaCl · 1 sodio por 1 cloro. Los iones de la sal se atraen en una red.';
			} else {
				const excess = sodium > chloride ? 'Na⁺' : 'Cl⁻';
				const missing = sodium > chloride ? 'Cl⁻' : 'Na⁺';
				message = 'Para alcanzar la proporción 1:1, retira ' + Math.abs(charge) + ' ' + excess + ' o agrega ' + Math.abs(charge) + ' ' + missing + '.';
			}
		}
		const quantities = [...ions].map(([ion, count]) => count + ' × ' + ion).join(' · ');
		return { valid, formula, charge, quantities, message };
	}
}
