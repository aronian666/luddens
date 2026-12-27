import { MoleculeGeometry, type GeometrySite, type LonePair, type MolecularGeometry } from './geometry.js';
import type { IonGroup } from './ion-group.js';
import type { Bond, LewisAtom } from './lewis-board.js';
import { chargeLabel } from './lewis-specimen.js';

export type BoardSite = GeometrySite & Readonly<{ symbol: string; charge: number }>;
type Contact = readonly [number, number];
type CovalentComponent = Readonly<{ formula: string; atoms: readonly LewisAtom[]; bonds: readonly Bond[] }>;
type ComponentShape = Pick<MolecularGeometry, 'shape' | 'angle'> & { formula: string; members: readonly number[] };

export type LewisPreview = Readonly<{
	title: string;
	atoms: readonly LewisAtom[];
	groups: readonly IonGroup[];
	reserve: readonly number[];
	covalent: readonly CovalentComponent[];
}>;

export type BoardGeometryModel = Readonly<{
	kind: 'board';
	atoms: readonly BoardSite[];
	bonds: readonly Bond[];
	lonePairs: readonly LonePair[];
	contacts: readonly Contact[];
	quantities: string;
	shapes: readonly ComponentShape[];
}>;

export class BoardGeometry {
	static fromLewis(preview: LewisPreview, position: (id: number) => { x: number; y: number }): BoardGeometryModel {
		const spacing = preview.covalent.length ? 2.8 : 1.65;
		const modeled = new Map<number, GeometrySite>();
		const shapes: ComponentShape[] = [];
		const lonePairs: LonePair[] = [];
		for (const component of preview.covalent) {
			const result = MoleculeGeometry.fromLewis(component.atoms, component.bonds, component.formula);
			if (!result.ok) continue;
			const { atoms, center, shape, angle } = result.model;
			const { x, y } = position(center);
			for (const atom of atoms) {
				const [dx, dy, dz] = atom.position;
				modeled.set(atom.id, { ...atom, position: [x * spacing + dx, -y * spacing + dy, dz] });
			}
			shapes.push({ formula: component.formula, shape, angle, members: atoms.map(atom => atom.id) });
			lonePairs.push(...result.model.lonePairs);
		}
		const groupByIon = new Map(preview.groups.flatMap(group => group.members.map(id => [id, group] as const)));
		const pending = new Set(preview.reserve);
		const quantities = new Map<string, number>();
		const sites = preview.atoms.map(({ id, specimen }): BoardSite => {
			const { x, y } = position(id);
			const { symbol, covalentRadiusPm } = specimen.element;
			const charge = !specimen.sharedPairs && (groupByIon.has(id) || !pending.has(id)) ? specimen.charge : 0;
			// Keep the Na⁺/Cl⁻ radius ratio of rock salt. Other sizes are schematic.
			const radius = symbol === 'Na' && charge === 1 ? 0.34 : symbol === 'Cl' && charge === -1 ? 0.60
				: Math.max(0.24, Math.min(0.6, covalentRadiusPm / 270));
			const label = symbol + chargeLabel(charge);
			quantities.set(label, (quantities.get(label) ?? 0) + 1);
			return { ...(modeled.get(id) ?? { id, position: [x * spacing, -y * spacing, 0], radius }), symbol, charge };
		});
		const ions = sites.filter(site => site.charge);
		const contacts = new Map<string, Contact>();
		for (const ion of ions) {
			let nearest = Infinity;
			const neighbors: BoardSite[] = [];
			for (const other of ions) {
				if (ion.charge * other.charge >= 0 || groupByIon.get(ion.id) !== groupByIon.get(other.id)) continue;
				const distance = Math.hypot(ion.position[0] - other.position[0], ion.position[1] - other.position[1]);
				if (distance > nearest + 1e-8) continue;
				if (distance < nearest - 1e-8) {
					nearest = distance;
					neighbors.length = 0;
				}
				neighbors.push(other);
			}
			for (const other of neighbors) {
				const a = Math.min(ion.id, other.id), b = Math.max(ion.id, other.id);
				contacts.set(a + '-' + b, [a, b]);
			}
		}
		return {
			kind: 'board', atoms: sites, bonds: preview.covalent.flatMap(component => component.bonds), lonePairs, contacts: [...contacts.values()], shapes,
			quantities: [...quantities].map(([symbol, count]) => sites.length === 1 ? symbol : count + ' × ' + symbol).join(' · ')
		};
	}
}
