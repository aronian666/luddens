import {
	ACESFilmicToneMapping, BoxGeometry, CanvasTexture, Color, ConeGeometry, CylinderGeometry,
	DynamicDrawUsage, EdgesGeometry, GridHelper, Group, InstancedMesh, LineBasicMaterial, LineSegments,
	MeshBasicMaterial, MeshStandardMaterial, Object3D, OrthographicCamera, Quaternion, Raycaster, Scene,
	SphereGeometry, Sprite, SpriteMaterial, Vector2, Vector3, WebGLRenderer, type BufferGeometry, type Material
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { axisDirection, projectAxisHandles, type AxisHandle, type CameraView } from '#lib/atom/axes.js';
import { addAtomLighting } from '#lib/atom/scene-lighting.js';
import { maxBodies, type InteractionDynamics } from './interaction-dynamics.js';
import { interactionSpecies, interactionStyles } from './interaction-species.js';
import { colorPotentialSurface, molecularEnvelope } from '#lib/molecule/polarity-surface.js';
import type { ReactionAtom3D, ReactionBond3D } from './reaction-storyboard.js';

const up = new Vector3(0, 1, 0);
const forward = new Vector3(0, 0, 1);
const defaultDirection = new Vector3(7, 5, 9).normalize();
const defaultViewRadius = 5.35;
const bondColor = new Color('#b8c7dc');
const arrowColor = new Color('#f3edb7');
const kindColors = Object.fromEntries(Object.entries(interactionStyles).map(([kind, style]) => [kind, new Color(style.color)]));
const atomColors = new Map(Object.values(interactionSpecies).flatMap(species =>
	species.sites.map(site => [site.color, new Color(site.color)] as const)));

export class InteractionVisual {
	readonly #renderer: WebGLRenderer;
	readonly #camera = new OrthographicCamera(-6, 6, 6, -6, 0.1, 100);
	readonly #orbit: OrbitControls;
	readonly #observer: ResizeObserver;
	readonly #scene = new Scene();
	readonly #sphere = new SphereGeometry(1, 22, 16);
	readonly #cylinder = new CylinderGeometry(1, 1, 1, 10);
	readonly #cone = new ConeGeometry(1, 1, 12);
	readonly #atomMaterial = new MeshStandardMaterial({ roughness: 0.5 });
	readonly #marksMaterial = new MeshBasicMaterial({ toneMapped: false });
	readonly #atoms = this.#instances(this.#sphere, this.#atomMaterial, 3 * maxBodies);
	readonly #bonds = this.#instances(this.#cylinder, this.#atomMaterial, 2 * maxBodies);
	readonly #dashes = this.#instances(this.#cylinder, this.#marksMaterial, 8 * maxBodies);
	readonly #dipoleShafts = this.#instances(this.#cylinder, this.#marksMaterial, maxBodies);
	readonly #dipoleHeads = this.#instances(this.#cone, this.#marksMaterial, maxBodies);
	readonly #surfaceMaterial = new MeshStandardMaterial({ vertexColors: true, roughness: 0.76, toneMapped: false });
	readonly #waterSurfaceMaterial = new MeshStandardMaterial({
		vertexColors: true, roughness: 0.76, toneMapped: false, transparent: true, opacity: 0.35, depthWrite: false
	});
	readonly #surfaces = new Map<string, InstancedMesh>();
	readonly #counts = new Map<InstancedMesh, number>();
	readonly #saltLabels = new Group();
	#chargeLabels?: Sprite[];
	readonly #ionMaterials: readonly SpriteMaterial[];
	readonly #ionLabels = new Map<number, Sprite>();
	readonly #transform = new Object3D();
	readonly #direction = new Vector3();
	readonly #start = new Vector3();
	readonly #end = new Vector3();
	readonly #shaftEnd = new Vector3();
	readonly #side = new Vector3();
	readonly #waveOffset = new Vector3();
	readonly #lastRotation = new Quaternion(0, 0, 0, 0);
	readonly #frame?: LineSegments<EdgesGeometry, LineBasicMaterial>;
	readonly #grid?: GridHelper;
	#viewRadius = defaultViewRadius;

	constructor(private readonly canvas: HTMLCanvasElement, private readonly onAxes: (axes: AxisHandle[]) => void, frameHalfSize?: number) {
		this.#renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
		this.#renderer.toneMapping = ACESFilmicToneMapping;
		this.#renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
		this.#camera.position.copy(defaultDirection).multiplyScalar(18);
		this.#orbit = new OrbitControls(this.#camera, canvas);
		this.#orbit.enablePan = false;
		this.#orbit.minZoom = 0.65;
		this.#orbit.maxZoom = 2.7;
		this.#orbit.addEventListener('change', this.render);
		this.#orbit.update();

		if (frameHalfSize !== undefined) {
			const side = 2 * frameHalfSize;
			const box = new BoxGeometry(side, side, side);
			this.#frame = new LineSegments(new EdgesGeometry(box),
				new LineBasicMaterial({ color: '#654d89', transparent: true, opacity: 0.62, toneMapped: false }));
			box.dispose();
			this.#grid = new GridHelper(side, 8, '#365574', '#253750');
			this.#grid.position.y = -frameHalfSize;
			this.#grid.material.transparent = true;
			this.#grid.material.opacity = 0.55;
			this.#scene.add(this.#frame, this.#grid);
		}
		this.#ionMaterials = [this.#labelMaterial('Na⁺', '#d4b8ff'), this.#labelMaterial('Cl⁻', '#a6f4ae')];

		this.#scene.add(this.#saltLabels);
		addAtomLighting(this.#scene);
		this.#observer = new ResizeObserver(() => this.#resize());
		this.#observer.observe(canvas);
		this.#resize();
	}

	update(model: InteractionDynamics, showLinks: boolean, showDipoles: boolean, showSurface: boolean) {
		const induction = model.experiment === 'induced';
		const minimumView = induction ? 3.15 : defaultViewRadius;
		const viewRadius = model.bodies.reduce((radius, body) =>
			Math.max(radius, body.center.length() + body.species.radius + 0.35), minimumView);
		if (viewRadius > this.#viewRadius || viewRadius < this.#viewRadius - 0.55) {
			this.#viewRadius = viewRadius === minimumView ? viewRadius : viewRadius + 0.25;
			this.#updateFrustum();
		}
		let atoms = 0, bonds = 0, dashes = 0, arrows = 0;
		this.#counts.clear();
		for (const label of this.#ionLabels.values()) label.visible = false;
		for (const body of model.bodies) {
			const drawSurface = showSurface && !body.species.charge;
			const solidWater = induction && body.species.id === 'water';
			if (drawSurface) this.#envelope(body, induction);
			if (!drawSurface || (body.species.id === 'water' && !solidWater)) {
				for (const [i, site] of body.species.sites.entries()) {
					this.#ball(this.#atoms, atoms++, body.sites[i], site.radius, atomColors.get(site.color)!);
				}
				for (const [a, b] of body.species.bonds) {
					this.#segment(this.#bonds, bonds++, body.sites[a], body.sites[b], 0.069, bondColor);
				}
			}
			if (body.species.charge) {
				let label = this.#ionLabels.get(body.id);
				if (!label || label.material !== this.#ionMaterials[body.species.charge > 0 ? 0 : 1]) {
					label?.removeFromParent();
					label = new Sprite(this.#ionMaterials[body.species.charge > 0 ? 0 : 1]);
					label.scale.set(0.61, 0.31, 1);
					this.#ionLabels.set(body.id, label);
					this.#saltLabels.add(label);
				}
				label.position.copy(body.center).addScaledVector(up, body.species.radius);
				label.visible = true;
			}
			const strength = body.dipole.length();
			if (!showDipoles || strength < 0.05) continue;
			const axis = this.#direction.copy(body.dipole).normalize();
			const extent = showSurface ? body.species.radius + 0.31 : 0.72;
			this.#start.copy(body.center).addScaledVector(axis, -extent);
			this.#end.copy(body.center).addScaledVector(axis, extent);
			this.#shaftEnd.copy(this.#end).addScaledVector(axis, -0.23);
			this.#segment(this.#dipoleShafts, arrows, this.#start, this.#shaftEnd, 0.027, arrowColor);
			this.#segment(this.#dipoleHeads, arrows++, this.#shaftEnd, this.#end, 0.083, arrowColor);

		}
		for (const [id, label] of this.#ionLabels) {
			if (label.visible) continue;
			label.removeFromParent();
			this.#ionLabels.delete(id);
		}
		if (showLinks) {
			for (const { from, to, kind } of model.links) {
				const color = kindColors[kind];
				if (kind === 'induced') {
					dashes = this.#inductionWave(from, to, color, dashes);
					continue;
				}
				const width = kind === 'hydrogen' || kind === 'hydration' ? 0.055 : 0.049;
				for (let dash = 0; dash < 4; dash++) {
					this.#start.copy(from).lerp(to, (dash + 0.24) / 4);
					this.#end.copy(from).lerp(to, (dash + 0.79) / 4);
					this.#segment(this.#dashes, dashes++, this.#start, this.#end, width, color);
				}
			}
		}
		this.#showInducedPoles(model, induction && showSurface);
		this.#commit(this.#atoms, atoms);
		this.#commit(this.#bonds, bonds);
		this.#commit(this.#dashes, dashes);
		this.#commit(this.#dipoleShafts, arrows);
		this.#commit(this.#dipoleHeads, arrows);
		for (const mesh of this.#surfaces.values()) {
			mesh.count = this.#counts.get(mesh) ?? 0;
			mesh.instanceMatrix.needsUpdate = true;
		}
		this.render();
	}

	#envelope(body: InteractionDynamics['bodies'][number], induction: boolean) {
		const { species } = body;
		const solidWater = induction && species.id === 'water';
		const temporary = species.id === 'argon' && body.dipole.lengthSq() > 0.0025;
		const key = temporary ? 'polarized-argon' : solidWater ? 'water-induction' : species.id;
		let mesh = this.#surfaces.get(key);
		if (!mesh) {
			const material = species.id === 'water' && !solidWater ? this.#waterSurfaceMaterial : this.#surfaceMaterial;
			const sites = species.sites.map(site => ({
				position: site.local.toArray(),
				radius: site.radius + 0.24,
				charge: site.charge
			}));
			const geometry = sites.length === 1
				? new SphereGeometry(sites[0].radius, 28, 20)
				: molecularEnvelope(sites, material);
			colorPotentialSurface(geometry, temporary ? [
				{ position: [0, -0.32, 0], charge: 0.17 },
				{ position: [0, 0.32, 0], charge: -0.17 }
			] : sites);
			mesh = new InstancedMesh(geometry, material, maxBodies);
			mesh.instanceMatrix.setUsage(DynamicDrawUsage);
			mesh.frustumCulled = false;
			this.#scene.add(mesh);
			this.#surfaces.set(key, mesh);
		}
		const index = this.#counts.get(mesh) ?? 0;
		this.#transform.position.copy(body.center);
		this.#transform.scale.setScalar(1);
		if (temporary) {
			if (induction) this.#transform.scale.y = 1.13;
			this.#transform.quaternion.setFromUnitVectors(up, this.#direction.copy(body.dipole).normalize());
		} else this.#transform.quaternion.copy(body.orientation);
		this.#transform.updateMatrix();
		mesh.setMatrixAt(index, this.#transform.matrix);
		this.#counts.set(mesh, index + 1);
	}

	#inductionWave(from: Vector3, to: Vector3, color: Color, index: number) {
		const axis = this.#side.subVectors(to, from);
		const gap = axis.length() - 1.42;
		if (gap <= 0) return index;
		axis.normalize();
		const offset = this.#waveOffset.copy(Math.abs(axis.y) > 0.9 ? forward : up);
		offset.addScaledVector(axis, -offset.dot(axis)).normalize();
		this.#start.copy(from).addScaledVector(axis, 0.64);
		for (let step = 1; step <= 6; step++) {
			this.#end.copy(from).addScaledVector(axis, 0.64 + gap * step / 6)
				.addScaledVector(offset, Math.sin(step * Math.PI / 2) * 0.095);
			this.#segment(this.#dashes, index++, this.#start, this.#end, 0.043, color);
			this.#start.copy(this.#end);
		}
		return index;
	}

	#showInducedPoles(model: InteractionDynamics, visible: boolean) {
		const link = visible ? model.links.find(link => link.kind === 'induced') : undefined;
		const water = link && model.bodies.find(body => body.center === link.from);
		const argon = link && model.bodies.find(body => body.center === link.to);
		if (!water || !argon) {
			for (const label of this.#chargeLabels ?? []) label.visible = false;
			return;
		}
		if (!this.#chargeLabels) {
			const positive = this.#labelMaterial('δ⁺', '#b2d7ff');
			const negative = this.#labelMaterial('δ⁻', '#ffb9b8');
			positive.depthTest = negative.depthTest = false;
			this.#chargeLabels = [negative, positive, positive, positive, negative].map(material => {
				const label = new Sprite(material);
				label.scale.set(0.51, 0.255, 1);
				label.renderOrder = 2;
				return label;
			});
			this.#scene.add(...this.#chargeLabels);
		}
		const [oxygen, firstHydrogen, secondHydrogen, positive, negative] = this.#chargeLabels;
		oxygen.position.copy(water.center).addScaledVector(this.#direction.copy(water.dipole).normalize(), 0.29);
		for (const [index, label] of [firstHydrogen, secondHydrogen].entries()) {
			label.position.copy(water.center).lerp(water.sites[index + 1], 1.28);
		}
		const axis = this.#direction.copy(argon.dipole).normalize();
		positive.position.copy(argon.center).addScaledVector(axis, -0.38);
		negative.position.copy(argon.center).addScaledVector(axis, 0.38);
		for (const label of this.#chargeLabels) label.visible = true;
	}

	drawReaction(atoms: readonly ReactionAtom3D[], bonds: readonly ReactionBond3D[]) {
		for (const [index, atom] of atoms.entries()) {
			let color = atomColors.get(atom.color);
			if (!color) {
				color = new Color(atom.color);
				atomColors.set(atom.color, color);
			}
			this.#ball(this.#atoms, index, atom.position, atom.radius, color);
		}
		let sticks = 0;
		for (const { a, b, order, width } of bonds) {
			const from = atoms[a].position, to = atoms[b].position;
			const axis = this.#direction.subVectors(to, from).normalize();
			this.#side.copy(axis).cross(Math.abs(axis.y) > 0.9 ? forward : up).normalize();
			for (let index = 0; index < order; index++) {
				const offset = (index - (order - 1) / 2) * 0.16;
				this.#start.copy(from).addScaledVector(this.#side, offset);
				this.#end.copy(to).addScaledVector(this.#side, offset);
				this.#segment(this.#bonds, sticks++, this.#start, this.#end, width, bondColor);
			}
		}
		this.#commit(this.#atoms, atoms.length);
		this.#commit(this.#bonds, sticks);
		this.render();
	}

	orient(view: CameraView) {
		if (view === 'default') this.#camera.zoom = 1;
		this.#camera.position.copy(view === 'default' ? defaultDirection : axisDirection(view)).multiplyScalar(18);
		this.#camera.updateProjectionMatrix();
		this.#orbit.update();
		this.render();
	}

	magnify(direction: -1 | 1) {
		this.#camera.zoom = Math.min(this.#orbit.maxZoom, Math.max(this.#orbit.minZoom, this.#camera.zoom * 1.22 ** direction));
		this.#camera.updateProjectionMatrix();
		this.render();
	}

	launchRay(point?: { x: number; y: number }) {
		const raycaster = new Raycaster();
		const position = new Vector2();
		if (point) {
			const rect = this.canvas.getBoundingClientRect();
			position.set(2 * (point.x - rect.left) / rect.width - 1, 1 - 2 * (point.y - rect.top) / rect.height);
		}
		raycaster.setFromCamera(position, this.#camera);
		return raycaster.ray;
	}

	render = () => {
		if (!this.canvas.clientWidth || !this.canvas.clientHeight) return;
		if (!this.#lastRotation.equals(this.#camera.quaternion)) {
			this.#lastRotation.copy(this.#camera.quaternion);
			this.onAxes(projectAxisHandles(this.#camera.quaternion.clone().invert()));
		}
		this.#renderer.render(this.#scene, this.#camera);
	};

	#resize() {
		const { clientWidth: width, clientHeight: height } = this.canvas;
		if (!width || !height) return;
		this.#updateFrustum();
		this.#renderer.setSize(width, height, false);
		this.render();
	}

	#updateFrustum() {
		const { clientWidth: width, clientHeight: height } = this.canvas;
		if (!width || !height) return;
		const aspect = width / height;
		const halfHeight = this.#viewRadius / Math.min(1, aspect);
		this.#camera.left = -halfHeight * aspect;
		this.#camera.right = halfHeight * aspect;
		this.#camera.top = halfHeight;
		this.#camera.bottom = -halfHeight;
		this.#camera.updateProjectionMatrix();
	}

	#instances(geometry: BufferGeometry, material: Material, count: number) {
		const mesh = new InstancedMesh(geometry, material, count);
		mesh.instanceMatrix.setUsage(DynamicDrawUsage);
		mesh.setColorAt(0, new Color('white'));
		mesh.count = 0;
		mesh.frustumCulled = false;
		this.#scene.add(mesh);
		return mesh;
	}

	#ball(mesh: InstancedMesh, index: number, center: Vector3, radius: number, color: Color) {
		this.#transform.position.copy(center);
		this.#transform.quaternion.identity();
		this.#transform.scale.setScalar(radius);
		this.#setInstance(mesh, index, color);
	}

	#segment(mesh: InstancedMesh, index: number, start: Vector3, end: Vector3, width: number, color: Color) {
		const difference = this.#direction.subVectors(end, start);
		const length = difference.length();
		this.#transform.position.copy(start).lerp(end, 0.5);
		this.#transform.quaternion.setFromUnitVectors(up, difference.normalize());
		this.#transform.scale.set(width, length, width);
		this.#setInstance(mesh, index, color);
	}

	#setInstance(mesh: InstancedMesh, index: number, color: Color) {
		this.#transform.updateMatrix();
		mesh.setMatrixAt(index, this.#transform.matrix);
		mesh.setColorAt(index, color);
	}

	#commit(mesh: InstancedMesh, count: number) {
		mesh.count = count;
		mesh.instanceMatrix.needsUpdate = true;
		mesh.instanceColor!.needsUpdate = true;
	}

	#labelMaterial(label: string, color: string) {
		const canvas = document.createElement('canvas');
		canvas.width = 128;
		canvas.height = 64;
		const context = canvas.getContext('2d')!;
		context.fillStyle = '#11192a';
		context.roundRect(3, 5, 122, 54, 15);
		context.fill();
		context.strokeStyle = color;
		context.lineWidth = 3;
		context.stroke();
		context.fillStyle = color;
		context.font = '600 38px system-ui';
		context.textAlign = 'center';
		context.textBaseline = 'middle';
		context.fillText(label, 64, 32);
		const map = new CanvasTexture(canvas);
		map.colorSpace = this.#renderer.outputColorSpace;
		return new SpriteMaterial({ map, transparent: true, depthWrite: false, toneMapped: false });
	}

	dispose() {
		this.#observer.disconnect();
		this.#orbit.removeEventListener('change', this.render);
		this.#orbit.dispose();
		for (const mesh of [this.#atoms, this.#bonds, this.#dashes, this.#dipoleShafts, this.#dipoleHeads]) mesh.dispose();
		for (const geometry of [this.#sphere, this.#cylinder, this.#cone]) geometry.dispose();
		for (const material of [this.#atomMaterial, this.#marksMaterial]) material.dispose();
		this.#frame?.geometry.dispose();
		this.#frame?.material.dispose();
		this.#grid?.geometry.dispose();
		this.#grid?.material.dispose();
		const chargeMaterials = new Set(this.#chargeLabels?.map(label => label.material));
		for (const material of [...this.#ionMaterials, ...chargeMaterials]) {
			material.map?.dispose();
			material.dispose();
		}
		for (const mesh of this.#surfaces.values()) {
			mesh.geometry.dispose();
			mesh.dispose();
		}
		this.#surfaceMaterial.dispose();
		this.#waterSurfaceMaterial.dispose();
		this.#renderer.dispose();
	}
}
