import { Vector3 } from 'three';
import type { BoardGeometryModel, LewisPreview } from './board-geometry.js';
import type { GeometrySite, MolecularGeometry } from './geometry.js';
import type { LewisAtom } from './lewis-board.js';

export const densityContributions = ['sigma', 'pi', 'pairs'] as const;
export const densityLayers = ['total', ...densityContributions] as const;
export type DensityLayer = typeof densityLayers[number];
export type DensityContribution = typeof densityContributions[number];
type Hybridization = 'sp' | 'sp²' | 'sp³';

type ValenceSite = {
	position: Vector3;
	width: number;
	specimen: LewisAtom['specimen'];
	neighbors: { id: number; axis: Vector3 }[];
	pairs: Vector3[];
};

export type GaussianOrbital = Readonly<{
	center: Vector3;
	width: number;
	s: number;
	p: Vector3;
	coefficient: number;
	amplitude: number;
}>;

export type OccupiedOrbital = Readonly<{
	layer: DensityContribution;
	terms: readonly GaussianOrbital[];
	electrons: number;
}>;

export type HybridOrbital = Readonly<{
	term: GaussianOrbital;
	neighbor?: Readonly<{ id: number; symbol: string; position: Vector3 }>;
}>;

export type HybridSite = Readonly<{
	id: number;
	symbol: string;
	type: Hybridization;
	position: Vector3;
	orbitals: readonly HybridOrbital[];
}>;

type Component = LewisPreview['covalent'][number];
const referenceZ = new Vector3(0, 0, 1);
const referenceY = new Vector3(0, 1, 0);
const hybridTypes = [undefined, undefined, 'sp', 'sp²', 'sp³'] as const;

function perpendicular(axis: Vector3) {
	return axis.clone().cross(Math.abs(axis.z) < 0.9 ? referenceZ : referenceY).normalize();
}

function terminalPairs(axis: Vector3, count: number, piDirection?: Vector3) {
	if (!count) return [];
	if (count === 1) return [axis.clone().negate()];
	const tangent = piDirection ? axis.clone().cross(piDirection).normalize() : perpendicular(axis);
	const axial = count === 2 ? -0.5 : -1 / 3;
	return Array.from({ length: count }, (_, index) =>
		tangent.clone().applyAxisAngle(axis, index * 2 * Math.PI / count)
			.multiplyScalar(Math.sqrt(1 - axial ** 2)).addScaledVector(axis, axial)
	);
}

function orbital(site: ValenceSite, direction: Vector3, sFraction: number, coefficient = 1): GaussianOrbital {
	const width = site.width;
	return {
		center: site.position, width, s: Math.sqrt(sFraction),
		p: direction.clone().multiplyScalar(Math.sqrt(2 * (1 - sFraction)) / width),
		coefficient, amplitude: coefficient / (Math.sqrt(Math.PI) * width) ** 1.5
	};
}

function hybrid(site: ValenceSite, direction: Vector3, coefficient = 1) {
	const domains = site.neighbors.length + site.specimen.freeElectrons / 2;
	// A directional s/p mixture illustrates hypervalent bonds without assigning d hybrids.
	const sFraction = site.specimen.element.atomicNumber <= 2 ? 1 : 1 / Math.min(4, domains);
	return orbital(site, direction, sFraction, coefficient);
}

function piAxis(a: ValenceSite, b: ValenceSite, axis: Vector3) {
	// A neighboring bond establishes the sigma plane. At an sp center the
	// neighbors lie on the bond axis, leaving the azimuth unconstrained.
	for (const neighbor of [...a.neighbors, ...b.neighbors]) {
		const normal = axis.clone().cross(neighbor.axis);
		if (normal.lengthSq() > 1e-8) return normal.normalize();
	}
}

export class MolecularElectronDensity {
	readonly components: readonly (readonly OccupiedOrbital[])[];
	readonly layers: readonly DensityLayer[];
	readonly hybridization: readonly string[];
	readonly hybridSites: readonly HybridSite[];
	readonly hypervalent: readonly string[];
	readonly partial: boolean;

	private constructor(preview: LewisPreview, geometry: MolecularGeometry | BoardGeometryModel) {
		const positions = new Map(geometry.atoms.map(site => [site.id, site]));
		const fitted = new Set(geometry.kind === 'board' ? geometry.shapes.flatMap(shape => shape.members) : positions.keys());
		const pairs = new Map<number, Vector3[]>();
		for (const pair of geometry.lonePairs) {
			const directions = pairs.get(pair.atom) ?? [];
			directions.push(new Vector3(...pair.direction));
			pairs.set(pair.atom, directions);
		}
		const hybridSites: HybridSite[] = [];
		const hypervalent = new Set<string>();
		const components = preview.covalent.filter(component => component.atoms.every(atom => fitted.has(atom.id)));
		this.components = components.map(component => this.#component(component, positions, pairs, hybridSites, hypervalent));
		this.hybridSites = hybridSites;
		const contributions = new Set(this.components.flatMap(part => part.map(orbital => orbital.layer)));
		this.layers = this.components.length ? densityLayers.filter(layer => layer === 'total' || contributions.has(layer)) : [];
		const labels = new Map<Hybridization, Set<string>>();
		for (const { symbol, type } of hybridSites) {
			const symbols = labels.get(type) ?? new Set<string>();
			symbols.add(symbol);
			labels.set(type, symbols);
		}
		this.hybridization = [...labels].map(([type, symbols]) => [...symbols].join(', ') + ' ' + type);
		this.hypervalent = [...hypervalent];
		this.partial = components.reduce((count, component) => count + component.atoms.length, 0) < preview.atoms.length;
	}

	static fromGeometry(preview: LewisPreview, geometry: MolecularGeometry | BoardGeometryModel) {
		return new MolecularElectronDensity(preview, geometry);
	}

	#component(component: Component, positions: ReadonlyMap<number, GeometrySite>, pairs: ReadonlyMap<number, Vector3[]>,
		hybridSites: HybridSite[], hypervalent: Set<string>) {
		const sites = new Map<number, ValenceSite>(component.atoms.map(({ id, specimen }) => [id, {
			position: new Vector3(...positions.get(id)!.position),
			width: 0.15 + 0.0037 * specimen.element.covalentRadiusPm,
			specimen, neighbors: [], pairs: pairs.get(id) ?? []
		}]));
		for (const { a, b } of component.bonds) {
			const start = sites.get(a)!, end = sites.get(b)!;
			const direction = end.position.clone().sub(start.position).normalize();
			start.neighbors.push({ id: b, axis: direction });
			end.neighbors.push({ id: a, axis: direction.clone().negate() });
		}
		const orbitals: OccupiedOrbital[] = [];
		const terminalPi = new Map<ValenceSite, readonly Vector3[]>();
		const multipleBondSites = new Set<ValenceSite>();
		for (const { a, b, order } of component.bonds) {
			const start = sites.get(a)!, end = sites.get(b)!;
			const axis = end.position.clone().sub(start.position).normalize();
			const chiA = start.specimen.element.electronegativity;
			const chiB = end.specimen.element.electronegativity;
			const weight = chiA === undefined || chiB === undefined ? 0.5 : 0.5 + 0.25 * Math.tanh((chiA - chiB) / 2);
			const left = Math.sqrt(weight), right = Math.sqrt(1 - weight);
			orbitals.push({
				layer: 'sigma', electrons: 2,
				terms: [hybrid(start, axis, left), hybrid(end, axis.clone().negate(), right)]
			});
			if (order === 1) continue;
			multipleBondSites.add(start);
			multipleBondSites.add(end);
			const normal = piAxis(start, end, axis);
			const direction = normal ?? perpendicular(axis);
			// With no plane fixing a double bond, average over the two transverse directions.
			const directions = order === 2 && normal ? [direction] : [direction, axis.clone().cross(direction).normalize()];
			const electrons = 2 * (order - 1) / directions.length;
			for (const pi of directions) {
				orbitals.push({ layer: 'pi', electrons, terms: [orbital(start, pi, 0, left), orbital(end, pi, 0, right)] });
			}
			if (order === 2) {
				terminalPi.set(start, directions);
				terminalPi.set(end, directions);
			}
		}
		for (const [id, site] of sites) {
			const { neighbors, specimen } = site;
			const count = specimen.freeElectrons / 2;
			const domains = neighbors.length + count;
			const type = hybridTypes[domains];
			if (domains > 4) hypervalent.add(specimen.element.symbol);
			const planes = (neighbors.length === 1 ? terminalPi.get(site) : undefined) ?? [undefined];
			const pairTerms = planes.map(plane => (neighbors.length === 1
				? terminalPairs(neighbors[0].axis, count, plane) : site.pairs).map(direction => hybrid(site, direction)));
			for (const terms of pairTerms) {
				for (const term of terms) {
					orbitals.push({ layer: 'pairs', electrons: 2 / planes.length, terms: [term] });
				}
			}
			if (type && (neighbors.length > 1 || multipleBondSites.has(site))) {
				hybridSites.push({
					id, symbol: specimen.element.symbol, type, position: site.position,
					orbitals: [
						...neighbors.map(({ id, axis }) => {
							const target = sites.get(id)!;
							return { term: hybrid(site, axis), neighbor: { id, symbol: target.specimen.element.symbol, position: target.position } };
						}),
						...pairTerms[0].map(term => ({ term }))
					]
				});
			}
		}
		return orbitals;
	}
}
