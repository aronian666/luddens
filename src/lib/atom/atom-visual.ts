import { OrthographicCamera, Quaternion, Scene, Vector3, WebGLRenderer } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { axisDirection, projectAxisHandles, type AxisHandle, type CameraView } from './axes.js';
import type { Orbital, PeriodicAtom } from './elements.js';
import { AtomModelVisual, OrbitalSceneResources, type OrbitalRepresentation } from './model-visual.js';
import { addAtomLighting } from './scene-lighting.js';

const cameraDistance = 500;
const front = new Vector3(0, 0, 1);

export class AtomVisual {
	readonly #renderer: WebGLRenderer;
	readonly #camera = new OrthographicCamera(-1, 1, 1, -1, .1, cameraDistance * 2);
	readonly #scene = new Scene();
	readonly #controls: OrbitControls;
	readonly #observer: ResizeObserver;
	readonly #resources = new OrbitalSceneResources();
	readonly #model = new AtomModelVisual(this.#resources);
	readonly #lastOrientation = new Quaternion(0, 0, 0, 0);
	readonly #orientation = new Quaternion();
	#radius = 0;
	#sampleFrame?: number;
	#pixelScale = 1;

	constructor(
		readonly canvas: HTMLCanvasElement,
		readonly onScaleChange: (pixelsPerPm: number) => void,
		readonly onAxesChange: (axes: AxisHandle[]) => void
	) {
		this.#renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
		this.#renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
		this.#camera.position.copy(front).multiplyScalar(cameraDistance);
		this.#controls = new OrbitControls(this.#camera, canvas);
		this.#controls.enablePan = false;
		this.#controls.minZoom = .45;
		this.#controls.maxZoom = 5;
		this.#controls.addEventListener('change', this.#render);
		addAtomLighting(this.#scene);
		this.#scene.add(this.#model.object);
		this.#observer = new ResizeObserver(() => this.#resize());
		this.#observer.observe(canvas);
	}

	update(atom: PeriodicAtom, orbitals: readonly Orbital[], representation: OrbitalRepresentation) {
		this.#model.update(atom, orbitals, representation);
		this.#radius = Math.max(this.#model.nucleusRadius, this.#model.radiusPm);
		this.#resize();
	}

	showSampleFrame(frame: number | undefined) {
		if (frame === this.#sampleFrame) return;
		this.#sampleFrame = frame;
		this.#render();
	}

	orient(view: CameraView) {
		const direction = view === 'default' ? front : axisDirection(view);
		if (view === 'default') this.#camera.zoom = 1;
		this.#camera.position.copy(direction).multiplyScalar(cameraDistance);
		this.#camera.updateProjectionMatrix();
		if (!this.#controls.update()) this.#render();
	}

	magnify(step: -1 | 1) {
		this.#camera.zoom = Math.max(this.#controls.minZoom, Math.min(this.#controls.maxZoom, this.#camera.zoom * 1.25 ** step));
		this.#camera.updateProjectionMatrix();
		if (!this.#controls.update()) this.#render();
	}

	#resize() {
		const { clientWidth: width, clientHeight: height } = this.canvas;
		if (!width || !height || !this.#radius) return;
		this.#pixelScale = Math.min(.65 * width, .57 * height) / (2 * this.#radius);
		const halfHeight = height / (2 * this.#pixelScale);
		const halfWidth = width / (2 * this.#pixelScale);
		this.#camera.top = halfHeight;
		this.#camera.bottom = -halfHeight;
		this.#camera.left = -halfWidth;
		this.#camera.right = halfWidth;
		this.#camera.updateProjectionMatrix();
		this.#renderer.setSize(width, height, false);
		this.#render();
	}

	#render = () => {
		if (!this.#radius) return;
		const scale = this.#pixelScale * this.#camera.zoom;
		this.#model.showSamples(this.#sampleFrame, 2.45 / scale);
		this.#renderer.render(this.#scene, this.#camera);
		this.onScaleChange(scale);
		this.#orientation.copy(this.#camera.quaternion).invert();
		if (!this.#orientation.equals(this.#lastOrientation)) {
			this.#lastOrientation.copy(this.#orientation);
			this.onAxesChange(projectAxisHandles(this.#orientation));
		}
	};

	dispose() {
		this.#observer.disconnect();
		this.#controls.dispose();
		this.#model.dispose();
		this.#resources.dispose();
		this.#renderer.dispose();
		this.#renderer.forceContextLoss();
	}
}
