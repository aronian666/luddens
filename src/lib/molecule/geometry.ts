import { MathUtils, Quaternion, Vector3 } from 'three';
import type { Bond, LewisAtom } from './lewis-board.js';
import { ammoniaBondAngle, idealTetrahedralAngle, molecularShape, waterBondAngle } from './vsepr.js';

export type GeometrySite = Readonly<{ id: number; position: readonly [number, number, number]; radius: number }>;
export type LonePair = Readonly<{ atom: number; direction: readonly [number, number, number] }>;

export type MolecularGeometry = Readonly<{
	kind: 'covalent';
	center: number;
	atoms: readonly GeometrySite[];
	bonds: readonly Bond[];
	lonePairs: readonly LonePair[];
	shape: string;
	angle?: number;
}>;

type GeometryResult = { ok: true; model: MolecularGeometry } | { ok: false; reason: string };
type LocalGeometry = { directions: Vector3[]; shape: string; angle?: number };
type Neighbor = { id: number; order: number };
type BondOffset = { id: number; vector: Vector3 };

const singleBondTurns = Array.from({ length: 12 }, (_, step) => step * Math.PI / 6);
const electronDeficientCenters: Readonly<Partial<Record<string, number>>> = { Be: 2, B: 3 };
const bondLengthFactors = [0, 1, 0.90, 0.83];

function inPlane(degrees: number) {
	const angle = MathUtils.degToRad(degrees);
	return new Vector3(Math.cos(angle), Math.sin(angle), 0);
}

function localGeometry(neighbors: number, freeElectrons: number, water: boolean, ammonia: boolean): LocalGeometry {
	const domains = neighbors + freeElectrons / 2;
	const shape = molecularShape(neighbors, freeElectrons / 2);
	if (neighbors <= 1 || domains === 2) {
		return { directions: [inPlane(0), inPlane(180)], shape, angle: neighbors === 2 ? 180 : undefined };
	}
	if (domains === 3) {
		return {
			directions: [inPlane(0), inPlane(120), inPlane(240)],
			shape,
			angle: neighbors === 3 ? 120 : undefined
		};
	}
	if (domains === 5) {
		const directions = [new Vector3(0, 0, 1), new Vector3(0, 0, -1), inPlane(0), inPlane(120), inPlane(240)];
		return { directions, shape, angle: neighbors === 2 ? 180 : undefined };
	}
	if (domains === 6) {
		const axial = [new Vector3(0, 0, 1), new Vector3(0, 0, -1)];
		const equatorial = [0, 90, 180, 270].map(inPlane);
		const directions = neighbors <= 3 ? [...axial, ...equatorial] : [...equatorial, ...axial];
		return { directions, shape, angle: neighbors === 2 ? 180 : undefined };
	}
	if (neighbors === 2) {
		const angle = water ? waterBondAngle : idealTetrahedralAngle;
		const opposite = inPlane(180 + angle / 2).multiplyScalar(1 / Math.sqrt(3));
		const perpendicular = new Vector3(0, 0, Math.sqrt(2 / 3));
		const directions = [inPlane(0), inPlane(angle), opposite.clone().add(perpendicular), opposite.clone().sub(perpendicular)];
		return { directions, shape, angle: water ? angle : undefined };
	}
	const cone = (z: number) => [0, 120, 240].map(degrees => {
		const point = inPlane(degrees).multiplyScalar(Math.sqrt(1 - z * z));
		point.z = z;
		return point;
	});
	if (neighbors === 3) {
		const angle = ammonia ? ammoniaBondAngle : idealTetrahedralAngle;
		const z = Math.sqrt((Math.cos(MathUtils.degToRad(angle)) + 0.5) / 1.5);
		return { directions: [...cone(z), new Vector3(0, 0, -1)], shape, angle: ammonia ? angle : undefined };
	}
	return {
		directions: [new Vector3(0, 0, 1), ...cone(-1 / 3)],
		shape, angle: idealTetrahedralAngle
	};
}

function supportedShell({ specimen }: LewisAtom, neighbors: readonly Neighbor[]) {
	if (!specimen.element.modeled || specimen.freeElectrons % 2 !== 0) return false;
	if (specimen.shellElectrons >= Math.min(specimen.capacity, 8)) return true;
	if (specimen.freeElectrons) return false;
	const { symbol } = specimen.element;
	return (!specimen.charge && neighbors.length === electronDeficientCenters[symbol])
		|| (symbol === 'C' && specimen.charge === 1 && neighbors.length === 3 && specimen.shellElectrons === 6);
}

function projectOffAxis(vector: Vector3, axis: Vector3) {
	return vector.addScaledVector(axis, -vector.dot(axis));
}

function doubleBondTurns(offset: Vector3, axis: Vector3, reference?: Vector3, twist = 0) {
	if (!reference) return [0];
	const projected = projectOffAxis(offset.clone(), axis);
	const angle = Math.atan2(axis.dot(projected.clone().cross(reference)), projected.dot(reference));
	return [angle + twist, angle + twist + Math.PI];
}

function placeNeighbors(offsets: readonly BondOffset[], origin: Vector3, axis: Vector3, turns: readonly number[],
	positions: ReadonlyMap<number, Vector3>, radii: ReadonlyMap<number, number>) {
	let best: { id: number; point: Vector3 }[] = [];
	let bestTurn = 0;
	let lowestPenalty = Infinity;
	for (const turn of turns) {
		const proposal = offsets.map(({ id, vector }) => ({ id, point: vector.clone().applyAxisAngle(axis, turn).add(origin) }));
		let penalty = 0;
		for (const { id, point } of proposal) {
			for (const [other, placed] of positions) {
				const separation = radii.get(id)! + radii.get(other)!;
				penalty += (separation ** 2 / Math.max(0.0001, point.distanceToSquared(placed))) ** 2;
			}
		}
		if (penalty < lowestPenalty - 1e-12) {
			lowestPenalty = penalty;
			best = proposal;
			bestTurn = turn;
		}
	}
	return { placements: best, turn: bestTurn };
}

export class MoleculeGeometry {
	static fromLewis(atoms: readonly LewisAtom[], bonds: readonly Bond[], formula: string): GeometryResult {
		if (!bonds.length) {
			return { ok: false, reason: 'Selecciona una estructura con enlaces covalentes.' };
		}
		const neighbors = new Map(atoms.map(atom => [atom.id, [] as Neighbor[]]));
		for (const { a, b, order } of bonds) {
			neighbors.get(a)?.push({ id: b, order });
			neighbors.get(b)?.push({ id: a, order });
		}
		if (atoms.some(atom => !supportedShell(atom, neighbors.get(atom.id)!))) {
			return { ok: false, reason: 'Completa el reparto de electrones en la vista 2D para previsualizar la geometría.' };
		}
		if (bonds.length !== atoms.length - 1) {
			return { ok: false, reason: 'El modelo VSEPR del taller admite estructuras abiertas. Los anillos requieren calcular su conformación.' };
		}
		const degree = (atom: LewisAtom) => neighbors.get(atom.id)!.length;
		const branching = (atom: LewisAtom) => neighbors.get(atom.id)!.filter(link => neighbors.get(link.id)!.length > 1).length;
		const center = atoms.reduce((best, atom) => degree(atom) > degree(best)
			|| (degree(atom) === degree(best) && branching(atom) > branching(best)) ? atom : best);
		const local = (atom: LewisAtom) => localGeometry(
			degree(atom), atom.specimen.freeElectrons, atom === center && formula === 'H₂O', atom === center && formula === 'NH₃'
		);
		const byId = new Map(atoms.map(atom => [atom.id, atom]));
		const radii = new Map(atoms.map(atom => [atom.id, MathUtils.clamp(atom.specimen.element.covalentRadiusPm / 225, 0.18, 0.53)]));
		const positions = new Map([[center.id, new Vector3()]]);
		const lonePairs: LonePair[] = [];
		const queue = [{ atom: center, parent: null as LewisAtom | null }];
		for (const { atom, parent } of queue) {
			const origin = positions.get(atom.id)!;
			const directions = local(atom).directions;
			const axis = parent ? positions.get(parent.id)!.clone().sub(origin).normalize() : new Vector3(0, 0, 1);
			const orientation = parent ? new Quaternion().setFromUnitVectors(directions[0], axis) : new Quaternion();
			const next = neighbors.get(atom.id)!.filter(link => !positions.has(link.id))
				.sort((a, b) => neighbors.get(b.id)!.length - neighbors.get(a.id)!.length || radii.get(b.id)! - radii.get(a.id)!);
			if (!next.length) continue;
			const offsets = next.map((link, index) => {
				const child = byId.get(link.id)!;
				const length = (atom.specimen.element.covalentRadiusPm + child.specimen.element.covalentRadiusPm)
					* bondLengthFactors[link.order] / 100;
				const vector = directions[index + Number(parent !== null)].clone().applyQuaternion(orientation).multiplyScalar(length);
				return { id: child.id, vector };
			});
			const incoming = parent && neighbors.get(atom.id)!.find(link => link.id === parent.id);
			let turns: readonly number[] = [0];
			if (incoming && parent) {
				if (incoming.order === 1) turns = singleBondTurns;
				if (incoming.order === 2) {
					let referenceCenter = parent.id;
					let omit = atom.id;
					let twist = 0;
					let reference: Vector3 | undefined;
					while (positions.has(referenceCenter)) {
						const links = neighbors.get(referenceCenter)!.filter(link => link.id !== omit && positions.has(link.id));
						reference = links.map(link => projectOffAxis(positions.get(link.id)!.clone().sub(positions.get(referenceCenter)!), axis))
							.find(vector => vector.lengthSq() > 1e-8);
						if (reference || links.length !== 1 || links[0].order !== 2) break;
						omit = referenceCenter;
						referenceCenter = links[0].id;
						twist += Math.PI / 2;
					}
					turns = doubleBondTurns(offsets[0].vector, axis, reference, twist);
				}
			}
			const { placements, turn } = placeNeighbors(offsets, origin, axis, turns, positions, radii);
			for (const { id, point } of placements) {
				positions.set(id, point);
				queue.push({ atom: byId.get(id)!, parent: atom });
			}
			// Terminal atoms have no bond angle to illustrate. Spare directions belong to pairs at the center.
			for (const direction of directions.slice(degree(atom), degree(atom) + atom.specimen.freeElectrons / 2)) {
				lonePairs.push({ atom: atom.id, direction: direction.clone().applyQuaternion(orientation).applyAxisAngle(axis, turn).toArray() });
			}
		}
		if (positions.size !== atoms.length) return { ok: false, reason: 'Conecta los átomos de esta estructura en 2D.' };

		const { shape, angle } = local(center);
		const centers = atoms.filter(atom => degree(atom) > 1);
		const shapes = new Set(centers.map(atom => local(atom).shape));
		return {
			ok: true,
			model: {
				kind: 'covalent',
				center: center.id,
				shape: shapes.size > 1 ? [...shapes].join(' · ')
					: centers.length > 1 ? shape + ' alrededor de ' + center.specimen.element.symbol : shape,
				angle: shapes.size > 1 ? undefined : angle,
				atoms: atoms.map(atom => ({
					id: atom.id,
					position: positions.get(atom.id)!.toArray(),
					radius: radii.get(atom.id)!
				})),
				bonds,
				lonePairs
			}
		};
	}
}
