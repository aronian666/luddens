import { Vector3 } from 'three';
import type { BoardGeometryModel, BoardSite, LewisPreview } from './board-geometry.js';
import type { GeometrySite, MolecularGeometry } from './geometry.js';
import type { IonGroup } from './ion-group.js';
import { chargeLabel } from './lewis-specimen.js';

type Coordinates = GeometrySite['position'];
type PotentialSource = Readonly<{ position: Coordinates; charge: number }>;

export type PolaritySite = GeometrySite & Readonly<{
	symbol: string;
	charge: number;
	suffix: string;
	sources: readonly PotentialSource[];
	componentCenter?: Coordinates;
}>;

type PolarityVector = Readonly<{ direction: Coordinates; center: Coordinates; magnitude: number }>;
export type BondVector = PolarityVector & Readonly<{ from: string; to: string }>;
export type ResultantVector = PolarityVector & Readonly<{ members: readonly number[] }>;
type IonicDipole = Readonly<{ direction: Coordinates; center: Coordinates; separation: number }>;
export type PolarityVectors = 'all' | 'resultant' | 'none';

export type PolarityModel = Readonly<{
	sites: readonly PolaritySite[];
	envelopes: readonly (readonly PolaritySite[])[];
	bondVectors: readonly BondVector[];
	resultants: readonly ResultantVector[];
	ionicDipoles: readonly IonicDipole[];
	title: string;
	description: string;
	chargeDescription: string;
}>;

type Component = LewisPreview['covalent'][number];
type SiteField = Pick<PolaritySite, 'charge' | 'suffix' | 'sources' | 'componentCenter'>;
const chargeTolerance = 1e-5;

export class MolecularPolarity {
	static fromGeometry(preview: LewisPreview, geometry: MolecularGeometry | BoardGeometryModel): PolarityModel {
		const atoms = new Map(preview.atoms.map(atom => [atom.id, atom]));
		const fitted = new Map(geometry.atoms.map(atom => [atom.id, atom]));
		const fields = new Map<number, SiteField>();
		const bondVectors: BondVector[] = [];
		const resultants: ResultantVector[] = [];
		const readings: { formula: string; title: string; description: string }[] = [];
		const envelopeMembers: (readonly number[])[] = [];
		const covered = new Set(geometry.kind === 'board' ? geometry.shapes.flatMap(part => part.members) : fitted.keys());
		for (const component of preview.covalent) {
			if (!component.atoms.every(atom => covered.has(atom.id))) continue;
			const result = this.#componentsCharges(component);
			if (!result) continue;
			const { charges, netCharge, polarBonds } = result;
			const members = component.atoms.map(atom => atom.id);
			envelopeMembers.push(members);
			const sources = [...charges].map(([id, charge]) => ({ position: fitted.get(id)!.position, charge }));
			const center = sources.reduce((sum, { position }) => sum.add(new Vector3(...position)), new Vector3())
				.divideScalar(sources.length).toArray();
			for (const [id, charge] of charges) {
				const suffix = Math.abs(charge) < chargeTolerance ? '' : charge > 0 ? 'δ+' : 'δ−';
				fields.set(id, { charge, suffix, sources, componentCenter: center });
			}
			const resultant = new Vector3();
			for (const { from, to, difference } of polarBonds) {
				const start = new Vector3(...fitted.get(from)!.position);
				const end = new Vector3(...fitted.get(to)!.position);
				const direction = end.clone().sub(start).normalize();
				bondVectors.push({ direction: direction.toArray(), center: start.lerp(end, 0.5).toArray(), magnitude: difference,
					from: atoms.get(from)!.specimen.element.symbol, to: atoms.get(to)!.specimen.element.symbol });
				resultant.addScaledVector(direction, difference);
			}
			const magnitude = resultant.length();
			const hasResultant = magnitude > chargeTolerance;
			if (hasResultant) resultants.push({ direction: resultant.normalize().toArray(), center, magnitude, members });
			const description = hasResultant ? ''
				: polarBonds.length ? 'Los vectores de enlace se cancelan. La resultante es cero.'
				: 'Los enlaces tienen Δχ = 0. La resultante es cero.';
			readings.push({ formula: component.formula, title: netCharge ? 'Ion poliatómico' : hasResultant ? 'Polar' : 'Apolar',
				description: (netCharge ? 'Carga neta ' + chargeLabel(netCharge) + '. ' + description : description).trimEnd() });
		}

		const ions = geometry.kind === 'board' ? geometry.atoms.filter(atom => atom.charge) : [];
		const groupByIon = new Map(preview.groups.flatMap(group => group.members.map(id => [id, group] as const)));
		const ionsByGroup = new Map<IonGroup | undefined, BoardSite[]>();
		for (const ion of ions) {
			const group = groupByIon.get(ion.id);
			const sources = ionsByGroup.get(group);
			if (sources) sources.push(ion);
			else ionsByGroup.set(group, [ion]);
		}
		const ionicDipoles: IonicDipole[] = [];
		for (const [group, sources] of ionsByGroup) {
			// A two-ion pair has its own direction of charge separation. Larger groups show their charge distribution.
			const pair = sources.length === 2 && (group?.members.length ?? geometry.atoms.length) === 2
				? this.#ionicDipole(sources[0], sources[1]) : undefined;
			if (pair) ionicDipoles.push(pair);
			for (const ion of sources) fields.set(ion.id, {
				charge: ion.charge, suffix: chargeLabel(ion.charge), sources, componentCenter: pair?.center
			});
		}

		const sites = geometry.atoms.map((site): PolaritySite => {
			const atom = atoms.get(site.id)!;
			const field = fields.get(site.id);
			const radius = atom.specimen.sharedPairs ? this.#surfaceRadius(atom.specimen.element.covalentRadiusPm) : site.radius * 1.45;
			return { ...site, radius, symbol: atom.specimen.element.symbol,
				charge: field?.charge ?? 0, suffix: field?.suffix ?? '', sources: field?.sources ?? [], componentCenter: field?.componentCenter };
		});
		const byId = new Map(sites.map(site => [site.id, site]));
		const envelopes = envelopeMembers.map(members => members.map(id => byId.get(id)!));
		for (const ion of ions) envelopes.push([byId.get(ion.id)!]);
		const [reading] = readings;
		const onlyStructure = readings.length === 1 && geometry.kind === 'covalent';
		const unknown = preview.covalent.some(component => component.atoms.every(atom => covered.has(atom.id))
			&& component.atoms.some(atom => atom.specimen.element.electronegativity === undefined));
		const title = onlyStructure ? reading.title : readings.length ? 'Distribución de carga'
			: ionicDipoles.length && sites.length === 2 ? 'Par iónico' : ions.length ? 'Cargas iónicas' : 'Polaridad del visor';
		const notes = onlyStructure ? [reading.description] : readings.map(item => item.formula + ' · ' + item.title
			+ (readings.length === 1 && item.description ? '. ' + item.description : '.'));
		if (ions.length > ionicDipoles.length * 2) notes.push('Los iones muestran sus cargas completas.');
		if (unknown) notes.push('Faltan valores de electronegatividad para estimar algunas estructuras.');
		if (!notes.length && !ionicDipoles.length) notes.push(sites.length === 1 ? 'Un átomo aislado no tiene polaridad molecular.'
			: 'Completa una estructura enlazada en 2D para estimar su polaridad.');
		const charges = new Set(sites.filter(site => site.suffix).map(site => {
			const partial = site.suffix.startsWith('δ');
			const sign = site.charge > 0 ? 'positiva' : 'negativa';
			return atoms.get(site.id)!.specimen.element.name + ' con carga ' + (partial ? 'parcial ' : 'iónica ') + sign + '.';
		}));
		return { sites, envelopes, bondVectors, resultants, ionicDipoles, title, description: notes.join(' '), chargeDescription: [...charges].join(' ') };
	}

	static #ionicDipole(a: BoardSite, b: BoardSite): IonicDipole | undefined {
		if (a.charge + b.charge !== 0) return;
		const [positive, negative] = a.charge > 0 ? [a, b] : [b, a];
		const start = new Vector3(...positive.position);
		const end = new Vector3(...negative.position);
		const direction = end.clone().sub(start);
		const separation = direction.length();
		if (separation < chargeTolerance) return;
		return { direction: direction.divideScalar(separation).toArray(), center: start.lerp(end, 0.5).toArray(), separation };
	}

	static #componentsCharges(component: Component) {
		const atoms = new Map(component.atoms.map(atom => [atom.id, atom.specimen]));
		if ([...atoms.values()].some(atom => atom.element.electronegativity === undefined)) return;
		const netCharge = [...atoms.values()].reduce((sum, atom) => sum + atom.charge, 0);
		// These are illustrative charges. Keep the net charge while softening formal charges from the Lewis drawing.
		const charges = new Map([...atoms].map(([id, atom]) => [id, (atom.charge + netCharge / atoms.size) / 2]));
		const polarBonds: { from: number; to: number; difference: number }[] = [];
		for (const { a, b, order } of component.bonds) {
			const difference = atoms.get(b)!.element.electronegativity! - atoms.get(a)!.element.electronegativity!;
			if (difference) polarBonds.push({ from: difference > 0 ? a : b, to: difference > 0 ? b : a, difference: Math.abs(difference) });
			const transfer = difference * Math.sqrt(order) * 0.23;
			charges.set(a, charges.get(a)! + transfer);
			charges.set(b, charges.get(b)! - transfer);
		}
		return { charges, netCharge, polarBonds };
	}

	static #surfaceRadius(covalentRadiusPm: number) {
		return 0.44 + covalentRadiusPm * 0.0092;
	}
}
