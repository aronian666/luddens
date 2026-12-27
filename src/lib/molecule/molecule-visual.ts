import {
	ACESFilmicToneMapping, Box3, CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, OrthographicCamera,
	Quaternion, Scene, Sphere, SphereGeometry, Vector3, WebGLRenderer
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { axisDirection, projectAxisHandles, type AxisHandle, type CameraView } from '../atom/axes.js';
import { addAtomLighting } from '../atom/scene-lighting.js';
import type { LonePair, MolecularGeometry } from './geometry.js';
import type { BoardGeometryModel } from './board-geometry.js';
import type { PolarityModel, PolaritySite, PolarityVectors } from './polarity.js';
import { PolarityVisual } from './polarity-visual.js';
import { ElectronDensityVisual } from './density-visual.js';
import type { DensityLayer, HybridSite, MolecularElectronDensity } from './electron-density.js';
import { HybridOrbitalsVisual } from './hybrid-visual.js';

type MoleculeView = { mode: 'structure' } | { mode: 'globes'; model: PolarityModel; structure: boolean; vectors: PolarityVectors }
	| { mode: 'density'; model: MolecularElectronDensity; layer: DensityLayer }
	| { mode: 'hybrid'; site: HybridSite; orbital?: number; schematic?: boolean };
export type MoleculeRepresentation = 'globes' | 'density';

export type ProjectedSite = Readonly<{
	id: number;
	symbol: string;
	charge: number;
	suffix: string;
	x: number;
	y: number;
}>;

const initialDirection = new Vector3(2.5, -4, 3.2).normalize();
const spatialDirection = new Vector3(4, -2, 3.5).normalize();
const vertical = new Vector3(0, 1, 0);
const screenUp = new Vector3(0, 0, 1);

export class MoleculeVisual {
	readonly #renderer: WebGLRenderer;
	readonly #scene = new Scene();
	readonly #camera = new OrthographicCamera(-3, 3, 3, -3, 0.01, 1000);
	readonly #controls: OrbitControls;
	readonly #observer: ResizeObserver;
	readonly #model = new Group();
	readonly #polarity = new PolarityVisual();
	readonly #density = new ElectronDensityVisual();
	readonly #hybrid = new HybridOrbitalsVisual();
	readonly #sphere = new SphereGeometry(1, 36, 24);
	readonly #stick = new CylinderGeometry(1, 1, 1, 18);
	readonly #bondMaterial = new MeshStandardMaterial({ color: '#a4b5bc', roughness: 0.36 });
	readonly #attractionMaterial = new MeshBasicMaterial({ color: '#b8ecf3', transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false });
	readonly #pairRegionMaterial = new MeshBasicMaterial({ color: '#ffcf78', transparent: true, opacity: 0.21, depthWrite: false, toneMapped: false });
	readonly #electronMaterial = new MeshBasicMaterial({ color: '#ffe59a', toneMapped: false });
	readonly #atomMaterials = new Map<string, MeshStandardMaterial>();
	readonly #previousRotation = new Quaternion(0, 0, 0, 0);
	#radius = 1;
	#globeRadius = 1;
	#polarityRadius = 1;
	#densityModel?: MolecularElectronDensity;
	#representation: MoleculeView['mode'] = 'globes';
	#defaultDirection = initialDirection;
	#labelAllSites = false;

	constructor(private readonly canvas: HTMLCanvasElement, private readonly onAxes: (axes: AxisHandle[]) => void,
		private readonly onSites: (labels: ProjectedSite[]) => void) {
		this.#renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
		this.#renderer.toneMapping = ACESFilmicToneMapping;
		this.#renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
		this.#camera.up.copy(screenUp);
		this.#camera.position.copy(initialDirection).multiplyScalar(8);
		this.#controls = new OrbitControls(this.#camera, canvas);
		this.#controls.enablePan = false;
		this.#controls.minZoom = 0.4;
		this.#controls.maxZoom = 4;
		this.#polarity.group.visible = false;
		this.#density.group.visible = false;
		this.#hybrid.group.visible = false;
		this.#scene.add(this.#model, this.#polarity.group, this.#density.group, this.#hybrid.group);
		addAtomLighting(this.#scene);
		this.#controls.addEventListener('change', this.render);
		this.#observer = new ResizeObserver(() => this.#resize());
		this.#observer.observe(canvas);
		this.#resize();
	}

	setModel(model: MolecularGeometry | BoardGeometryModel, color: (id: number) => string) {
		this.#model.clear();
		this.#polarity.clear();
		this.#density.clear();
		this.#hybrid.clear();
		this.#densityModel = undefined;
		this.#model.position.set(0, 0, 0);
		this.onSites([]);
		this.#labelAllSites = model.kind === 'board';
		const hasDepth = model.atoms.some(atom => Math.abs(atom.position[2]) > 1e-8)
			|| model.lonePairs.some(pair => Math.abs(pair.direction[2]) > 1e-8);
		this.#defaultDirection = hasDepth ? spatialDirection : initialDirection;
		const positions = new Map<number, Vector3>();
		const radii = new Map(model.atoms.map(atom => [atom.id, atom.radius]));
		for (const atom of model.atoms) {
			const position = new Vector3(...atom.position);
			const tint = color(atom.id);
			let material = this.#atomMaterials.get(tint);
			if (!material) {
				material = new MeshStandardMaterial({ color: tint, roughness: 0.42, metalness: 0.05 });
				this.#atomMaterials.set(tint, material);
			}
			const sphere = new Mesh(this.#sphere, material);
			sphere.position.copy(position);
			sphere.scale.setScalar(atom.radius);
			this.#model.add(sphere);
			positions.set(atom.id, position);
		}
		this.#drawCovalentBonds(model.bonds, positions);
		this.#drawLonePairs(model.lonePairs, positions, radii);
		if (model.kind === 'board') this.#drawAttractions(model, positions, radii);
		const bounds = new Box3().setFromObject(this.#model).getBoundingSphere(new Sphere());
		this.#model.position.copy(bounds.center).negate();
		this.#polarity.group.position.copy(this.#model.position);
		this.#globeRadius = Math.max(bounds.radius, 0.5);
		this.#radius = this.#globeRadius;
		this.orient('default');
		this.#resize();
	}

	setView(view: MoleculeView) {
		if (view.mode === 'globes') {
			if (!this.#polarity.sites.length) {
				this.#polarity.setModel(view.model);
				const bounds = new Box3().setFromObject(this.#polarity.group).getBoundingSphere(new Sphere());
				this.#polarityRadius = Math.max(bounds.radius + bounds.center.length(), 0.5);
			}
			this.#polarity.setLayers(view.structure, view.vectors);
		}
		if (view.mode === 'density') {
			if (this.#densityModel !== view.model) {
				this.#density.setModel(view.model);
				this.#densityModel = view.model;
			}
			this.#density.setLayer(view.layer);
		}
		if (view.mode === 'hybrid') this.#hybrid.setView(view.site, view.orbital, view.schematic);
		if (this.#representation !== view.mode) this.onSites([]);
		this.#representation = view.mode;
		this.#model.visible = view.mode === 'structure' || view.mode === 'globes' && view.structure;
		this.#polarity.group.visible = view.mode === 'globes';
		this.#density.group.visible = view.mode === 'density';
		this.#hybrid.group.visible = view.mode === 'hybrid';
		this.#radius = view.mode === 'structure' ? this.#globeRadius : view.mode === 'globes' ? Math.max(this.#globeRadius, this.#polarityRadius)
			: view.mode === 'density' ? this.#density.radius : this.#hybrid.radius;
		this.#camera.position.setLength(this.#radius * 4 + 2);
		this.#camera.far = this.#radius * 10 + 20;
		this.#resize();
	}

	#drawCovalentBonds(bonds: MolecularGeometry['bonds'], positions: ReadonlyMap<number, Vector3>) {
		for (const bond of bonds) {
			const from = positions.get(bond.a)!;
			const to = positions.get(bond.b)!;
			const delta = to.clone().sub(from);
			const direction = delta.clone().normalize();
			const reference = Math.abs(direction.dot(screenUp)) > 0.95 ? vertical : screenUp;
			const sideways = direction.clone().cross(reference).normalize();
			for (let index = 0; index < bond.order; index++) {
				const stick = new Mesh(this.#stick, this.#bondMaterial);
				stick.scale.set(0.049, delta.length(), 0.049);
				stick.quaternion.setFromUnitVectors(vertical, direction);
				stick.position.copy(from).lerp(to, 0.5).addScaledVector(sideways, (index - (bond.order - 1) / 2) * 0.13);
				this.#model.add(stick);
			}
		}
	}

	#drawLonePairs(pairs: readonly LonePair[], positions: ReadonlyMap<number, Vector3>, radii: ReadonlyMap<number, number>) {
		for (const pair of pairs) {
			const direction = new Vector3(...pair.direction);
			const center = positions.get(pair.atom)!.clone().addScaledVector(direction, radii.get(pair.atom)! + 0.28);
			const region = new Mesh(this.#sphere, this.#pairRegionMaterial);
			region.position.copy(center);
			region.scale.set(0.19, 0.23, 0.19);
			region.quaternion.setFromUnitVectors(vertical, direction);
			this.#model.add(region);
			const reference = Math.abs(direction.dot(screenUp)) > 0.95 ? vertical : screenUp;
			const tangent = direction.clone().cross(reference).normalize();
			for (const offset of [-0.085, 0.085]) {
				const electron = new Mesh(this.#sphere, this.#electronMaterial);
				electron.position.copy(center).addScaledVector(tangent, offset);
				electron.scale.setScalar(0.052);
				this.#model.add(electron);
			}
		}
	}

	#drawAttractions(model: BoardGeometryModel, positions: ReadonlyMap<number, Vector3>, radii: ReadonlyMap<number, number>) {
		for (const [a, b] of model.contacts) {
			const from = positions.get(a)!;
			const delta = positions.get(b)!.clone().sub(from);
			const start = radii.get(a)! + 0.045;
			const gap = delta.length() - start - radii.get(b)! - 0.045;
			if (gap <= 0) continue;
			const direction = delta.normalize();
			// Lift a contact over any sphere that lies between its endpoints.
			let lift = 0;
			for (const site of model.atoms) {
				const offset = positions.get(site.id)!.clone().sub(from);
				const along = offset.dot(direction);
				if (along <= start || along >= start + gap) continue;
				const clearance = site.radius + 0.08;
				if (offset.addScaledVector(direction, -along).length() < clearance) lift = Math.max(lift, clearance);
			}
			const pointAt = (distance: number) => from.clone().addScaledVector(direction, start + distance)
				.addScaledVector(screenUp, lift * Math.min(1, distance / 0.5, (gap - distance) / 0.5));
			const segments = Math.max(2, Math.min(18, Math.round(gap / 0.18)));
			const step = gap / segments;
			for (let index = 0; index < segments; index++) {
				const begin = pointAt(step * (index + 0.19));
				const end = pointAt(step * (index + 0.81));
				const segment = end.clone().sub(begin);
				const dash = new Mesh(this.#stick, this.#attractionMaterial);
				dash.scale.set(0.025, segment.length(), 0.025);
				dash.quaternion.setFromUnitVectors(vertical, segment.normalize());
				dash.position.copy(begin).lerp(end, 0.5);
				this.#model.add(dash);
			}
		}
	}

	#projectSites(sites: readonly PolaritySite[]) {
		const up = vertical.clone().applyQuaternion(this.#camera.quaternion);
		const right = new Vector3(1, 0, 0).applyQuaternion(this.#camera.quaternion);
		return sites.map(site => {
			const { id, symbol, charge, position, radius } = site;
			const center = new Vector3(...position);
			const offset = up.clone();
			if (site.componentCenter) {
				// Keep labels outside the molecule's projected center, away from the vectors between atoms.
				const outward = center.clone().sub(new Vector3(...site.componentCenter));
				const x = outward.dot(right), y = outward.dot(up);
				if (Math.hypot(x, y) > 0.12) offset.copy(right).multiplyScalar(x).addScaledVector(up, y).normalize();
			}
			const point = center.add(this.#model.position).addScaledVector(offset, radius * 0.66).project(this.#camera);
			return { id, symbol, charge, suffix: site.suffix, x: (point.x + 1) * 50, y: (1 - point.y) * 50, depth: point.z };
		}).sort((a, b) => b.depth - a.depth);
	}

	#resize() {
		const { clientWidth: width, clientHeight: height } = this.canvas;
		if (!width || !height) return;
		const aspect = width / height;
		const halfHeight = this.#radius * 1.42 / Math.min(aspect, 1);
		this.#camera.top = halfHeight;
		this.#camera.bottom = -halfHeight;
		this.#camera.right = halfHeight * aspect;
		this.#camera.left = -halfHeight * aspect;
		this.#camera.updateProjectionMatrix();
		this.#renderer.setSize(width, height, false);
		this.render();
	}

	orient(view: CameraView) {
		const direction = view === 'default' ? this.#defaultDirection : axisDirection(view);
		if (view === 'default') this.#camera.zoom = 1;
		this.#camera.position.copy(direction).multiplyScalar(this.#radius * 4 + 2);
		this.#camera.far = this.#radius * 10 + 20;
		this.#camera.updateProjectionMatrix();
		this.#controls.update();
		this.render();
	}

	magnify(direction: -1 | 1) {
		this.#camera.zoom = Math.max(this.#controls.minZoom, Math.min(this.#controls.maxZoom, this.#camera.zoom * 1.25 ** direction));
		this.#camera.updateProjectionMatrix();
		this.render();
	}

	render = () => {
		if (!this.#previousRotation.equals(this.#camera.quaternion)) {
			this.#previousRotation.copy(this.#camera.quaternion);
			this.onAxes(projectAxisHandles(this.#previousRotation.clone().invert()));
		}
		this.#renderer.render(this.#scene, this.#camera);
		if (this.#representation === 'globes' && this.#polarity.sites.length) {
			const sites = this.#labelAllSites ? this.#polarity.sites : this.#polarity.sites.filter(site => site.suffix);
			this.onSites(this.#projectSites(sites));
		}
	};

	dispose() {
		this.#observer.disconnect();
		this.#controls.removeEventListener('change', this.render);
		this.#controls.dispose();
		this.#sphere.dispose();
		this.#stick.dispose();
		this.#bondMaterial.dispose();
		this.#attractionMaterial.dispose();
		this.#pairRegionMaterial.dispose();
		this.#electronMaterial.dispose();
		this.#polarity.dispose();
		this.#density.dispose();
		this.#hybrid.dispose();
		for (const material of this.#atomMaterials.values()) material.dispose();
		this.#renderer.dispose();
	}
}
