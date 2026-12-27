import { ConeGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial,
	MeshStandardMaterial, SphereGeometry, Vector3, type BufferGeometry } from 'three';
import type { PolarityModel, PolaritySite, PolarityVectors } from './polarity.js';
import { colorPotentialSurface, molecularEnvelope } from './polarity-surface.js';

export { potentialColors } from './polarity-surface.js';

const vertical = new Vector3(0, 1, 0);
const screenUp = new Vector3(0, 0, 1);

export class PolarityVisual {
	readonly group = new Group();
	readonly #envelopes = new Group();
	readonly #sphere = new SphereGeometry(1, 40, 26);
	readonly #shaft = new CylinderGeometry(1, 1, 1, 12);
	readonly #tip = new ConeGeometry(1, 1, 16);
	readonly #surfaceMaterial = new MeshStandardMaterial({ vertexColors: true, roughness: 0.76,
		transparent: true, depthWrite: false, toneMapped: false });
	readonly #bondMaterial = new MeshBasicMaterial({ color: '#e2f9ff', transparent: true, depthWrite: false, depthTest: false, toneMapped: false });
	readonly #resultantMaterial = new MeshBasicMaterial({ color: '#ffe09b', transparent: true, depthWrite: false, depthTest: false, toneMapped: false });
	readonly #bondArrows = new Group();
	readonly #resultantArrows = new Group();
	readonly #surfaces: BufferGeometry[] = [];
	#sites: readonly PolaritySite[] = [];

	get sites() { return this.#sites; }

	setModel(model: PolarityModel) {
		this.clear();
		this.#sites = model.sites;
		for (const envelope of model.envelopes) {
			const [site] = envelope;
			const geometry = envelope.length === 1
				? this.#sphere.clone().scale(site.radius, site.radius, site.radius).translate(...site.position)
				: molecularEnvelope(envelope, this.#surfaceMaterial);
			colorPotentialSurface(geometry, site.sources);
			this.#surfaces.push(geometry);
			this.#envelopes.add(new Mesh(geometry, this.#surfaceMaterial));
		}
		const scale = 0.86 / Math.max(1, ...model.bondVectors.map(vector => vector.magnitude), ...model.resultants.map(vector => vector.magnitude));
		for (const vector of model.bondVectors) {
			this.#drawArrow(this.#bondArrows, new Vector3(...vector.center), new Vector3(...vector.direction),
				vector.magnitude * scale, this.#bondMaterial, 0.09);
		}
		const sites = new Map(model.sites.map(site => [site.id, site]));
		for (const vector of model.resultants) {
			const direction = new Vector3(...vector.direction);
			const up = this.#crossDirection(direction);
			const center = new Vector3(...vector.center);
			const edge = Math.max(...vector.members.map(id => {
				const site = sites.get(id)!;
				return new Vector3(...site.position).sub(center).dot(up) + site.radius;
			}));
			center.addScaledVector(up, edge + 0.3);
			this.#drawArrow(this.#resultantArrows, center, direction, vector.magnitude * scale, this.#resultantMaterial, 0.12);
		}
		for (const { center, direction, separation } of model.ionicDipoles) {
			this.#drawArrow(this.#resultantArrows, new Vector3(...center), new Vector3(...direction),
				Math.min(separation * 0.6, 1.5), this.#resultantMaterial, 0.12);
		}
		this.group.add(this.#envelopes, this.#bondArrows, this.#resultantArrows);
	}

	setLayers(structure: boolean, vectors: PolarityVectors) {
		this.#surfaceMaterial.opacity = structure ? 0.76 : 0.97;
		this.#bondArrows.visible = vectors === 'all';
		this.#resultantArrows.visible = vectors !== 'none';
	}

	#crossDirection(direction: Vector3) {
		const reference = Math.abs(direction.dot(screenUp)) > 0.91 ? vertical : screenUp;
		return reference.clone().addScaledVector(direction, -reference.dot(direction)).normalize();
	}

	#drawArrow(group: Group, center: Vector3, direction: Vector3, length: number, material: MeshBasicMaterial, maxWidth: number) {
		const width = Math.min(maxWidth, length * 0.23);
		const headLength = width * 1.8;
		const start = center.clone().addScaledVector(direction, -length / 2);
		const shaftLength = length - headLength;
		const shaft = new Mesh(this.#shaft, material);
		shaft.position.copy(start).addScaledVector(direction, shaftLength / 2);
		shaft.scale.set(width * 0.27, shaftLength, width * 0.27);
		shaft.quaternion.setFromUnitVectors(vertical, direction);
		const head = new Mesh(this.#tip, material);
		head.position.copy(start).addScaledVector(direction, length - headLength / 2);
		head.scale.set(width, headLength, width);
		head.quaternion.copy(shaft.quaternion);
		const cross = new Mesh(this.#shaft, material);
		cross.position.copy(start).addScaledVector(direction, width * 0.32);
		cross.scale.set(width * 0.23, width * 2.45, width * 0.23);
		cross.quaternion.setFromUnitVectors(vertical, this.#crossDirection(direction));
		// Draw arrows after the translucent surfaces so every vector stays legible from any angle.
		group.renderOrder = 1;
		group.add(shaft, head, cross);
	}

	clear() {
		this.group.clear();
		this.#envelopes.clear();
		this.#bondArrows.clear();
		this.#resultantArrows.clear();
		for (const surface of this.#surfaces) surface.dispose();
		this.#surfaces.length = 0;
		this.#sites = [];
	}

	dispose() {
		this.clear();
		this.#surfaceMaterial.dispose();
		this.#bondMaterial.dispose();
		this.#resultantMaterial.dispose();
		this.#sphere.dispose();
		this.#shaft.dispose();
		this.#tip.dispose();
	}
}
