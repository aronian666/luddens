import { Box3, Group, LatheGeometry, Mesh, MeshStandardMaterial, Sphere, SphereGeometry, Vector2, Vector3 } from 'three';
import type { HybridSite } from './electron-density.js';

export const phaseColors = { positive: '#61dfbb', negative: '#bd97f2' } as const;
const axis = new Vector3(0, 1, 0);

function phaseSurface(s: number, p: number, phase: 1 | -1, level: number) {
	// Trace the axially symmetric contour of (s + p·y) exp(−(y² + r²)/2).
	const radiusSquared = (y: number) => 2 * Math.log(Math.max(0, phase * (s + p * y)) / level) - y ** 2;
	const points: Vector2[] = [];
	const divisions = 144;
	const start = -3, step = 6 / divisions;
	const boundary = (outside: number, inside: number) => {
		for (let i = 0; i < 10; i++) {
			const midpoint = (outside + inside) / 2;
			if (radiusSquared(midpoint) > 0) inside = midpoint;
			else outside = midpoint;
		}
		return new Vector2(0, (outside + inside) / 2);
	};
	for (let index = 1; index < divisions; index++) {
		const y = start + index * step;
		const radius = radiusSquared(y);
		if (radius > 0) {
			if (!points.length) points.push(boundary(y - step, y));
			points.push(new Vector2(Math.sqrt(radius), y));
		} else if (points.length) {
			points.push(boundary(y, y - step));
			break;
		}
	}
	return new LatheGeometry(points, 48);
}

export class HybridOrbitalsVisual {
	readonly group = new Group();
	readonly #sphere = new SphereGeometry(1, 24, 16);
	readonly #marker = new MeshStandardMaterial({ color: '#afc8d2', roughness: 0.62 });
	readonly #positive = new MeshStandardMaterial({ color: phaseColors.positive, roughness: 0.55 });
	readonly #negative = new MeshStandardMaterial({ color: phaseColors.negative, roughness: 0.55 });
	readonly #lobeShapes = new Map<number, readonly [LatheGeometry, LatheGeometry]>();
	readonly #orbitals: Group[] = [];
	#site?: HybridSite;
	#radius = 1;

	get radius() { return this.#radius; }

	setView(site: HybridSite, selected?: number, schematic = false) {
		if (site !== this.#site) {
			this.clear();
			this.#site = site;
			this.#addMarker(new Vector3(), 0.09);
			for (const { term, neighbor } of site.orbitals) {
				const magnitude = term.p.length();
				let shapes = this.#lobeShapes.get(term.s);
				if (!shapes) {
					const p = magnitude * term.width;
					// Use the same amplitude contour for both phases, below the weaker lobe's peak.
					const ratio = term.s / p;
					const weakerPeakAt = (-ratio - Math.sqrt(ratio ** 2 + 4)) / 2;
					const level = -0.84 * (term.s + p * weakerPeakAt) * Math.exp(-(weakerPeakAt ** 2) / 2);
					shapes = [phaseSurface(term.s, p, 1, level), phaseSurface(term.s, p, -1, level)];
					this.#lobeShapes.set(term.s, shapes);
				}
				const lobes = new Group();
				lobes.add(new Mesh(shapes[0], this.#positive), new Mesh(shapes[1], this.#negative));
				lobes.quaternion.setFromUnitVectors(axis, term.p.clone().normalize());
				// In the teaching view, narrow the lobes so adjacent directions remain distinct.
				const lateral = schematic ? term.width * 0.48 : term.width;
				lobes.scale.set(lateral, term.width, lateral);
				this.#orbitals.push(lobes);
				this.group.add(lobes);
				if (neighbor) this.#addMarker(neighbor.position.clone().sub(site.position), 0.10);
			}
			if (schematic && site.orbitals.length < 4) this.#addUnmixedP(site);
			const bounds = new Box3().setFromObject(this.group).getBoundingSphere(new Sphere());
			this.#radius = Math.max(0.5, bounds.radius + 0.4 * bounds.center.length());
		}
		this.#orbitals.forEach((orbital, index) => orbital.visible = selected === undefined ? index < site.orbitals.length : index === selected);
	}

	// The unused p directions are normal to the sigma plane (sp²), or a pair
	// of perpendicular directions around the bond axis (sp).
	#addUnmixedP(site: HybridSite) {
		const first = site.orbitals[0].term;
		const bond = first.p.clone().normalize();
		const linear = site.type === 'sp';
		const reference = linear
			? Math.abs(bond.z) < 0.9 ? new Vector3(0, 0, 1) : axis
			: site.orbitals[1].term.p;
		const normal = bond.clone().cross(reference).normalize();
		const directions = linear ? [normal, bond.clone().cross(normal)] : [normal];
		let shapes = this.#lobeShapes.get(0);
		if (!shapes) {
			shapes = [phaseSurface(0, 1, 1, 0.24), phaseSurface(0, 1, -1, 0.24)];
			this.#lobeShapes.set(0, shapes);
		}
		for (const direction of directions) {
			const lobes = new Group();
			lobes.add(new Mesh(shapes[0], this.#positive), new Mesh(shapes[1], this.#negative));
			lobes.scale.set(0.54, 1, 0.54).multiplyScalar(first.width);
			lobes.quaternion.setFromUnitVectors(axis, direction);
			this.#orbitals.push(lobes);
			this.group.add(lobes);
		}
	}

	#addMarker(position: Vector3, radius: number) {
		const marker = new Mesh(this.#sphere, this.#marker);
		marker.position.copy(position);
		marker.scale.setScalar(radius);
		this.group.add(marker);
	}

	clear() {
		this.group.clear();
		this.#orbitals.length = 0;
		this.#site = undefined;
	}

	dispose() {
		this.clear();
		this.#sphere.dispose();
		this.#marker.dispose();
		this.#positive.dispose();
		this.#negative.dispose();
		for (const shapes of this.#lobeShapes.values()) {
			for (const shape of shapes) shape.dispose();
		}
	}
}
