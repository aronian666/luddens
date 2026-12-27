import {
	BufferGeometry, CanvasTexture, Color, CylinderGeometry, DirectionalLight, Group, HemisphereLight, InstancedMesh,
	Matrix4, MeshPhongMaterial, PerspectiveCamera, PointLight, Points, PointsMaterial, Quaternion, Scene, SphereGeometry,
	Sprite, SpriteMaterial, Vector3, WebGLRenderer
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { AtpReaction, AtomSite, Element } from './atp-reaction.js';

const radii: Record<Element, number> = { C: .4, N: .42, O: .38, H: .33, P: .55 };
const colors: Record<Element, string> = {
	C: '#4986ba', N: '#7777e5', O: '#df5366', P: '#ffa224', H: '#f3faff'
};
const axis = new Vector3(0, 1, 0);
const tint = '#49f8ef';
const tagged = (atom: AtomSite) => atom.id.startsWith('water');
const radius = (atom: AtomSite) => atom.id === 'waterO' ? .46 : radii[atom.element];
const color = (atom: AtomSite) => atom.id === 'waterO' ? tint : colors[atom.element];

function glowTexture() {
	const canvas = document.createElement('canvas');
	canvas.width = canvas.height = 128;
	const ctx = canvas.getContext('2d')!;
	const gradient = ctx.createRadialGradient(64,64,0,64,64,64);
	gradient.addColorStop(0, '#ffffff');
	gradient.addColorStop(.36, '#ffffff66');
	gradient.addColorStop(1, '#ffffff00');
	ctx.fillStyle = gradient;
	ctx.fillRect(0,0,128,128);
	return new CanvasTexture(canvas);
}

function background() {
	// A fixed volume of particles makes camera rotation and depth easier to read.
	const points = Array.from({length: 1600}, (_, i) => new Vector3(
		Math.sin(i * 79.23) * 16, Math.cos(i * 31.37) * 11, -3 - 9 * Math.sin(i * 17.51) ** 2
	));
	return new Points(new BufferGeometry().setFromPoints(points),
		new PointsMaterial({ color: 0x80c7fa, size: .066, transparent: true, opacity: .35, depthWrite: false }));
}

export class AtpView {
	readonly #renderer?: WebGLRenderer;
	readonly #scene = new Scene();
	readonly #camera = new PerspectiveCamera(25, 1.6, .1, 80);
	readonly #model = new Group();
	readonly #particles = background();
	readonly #controls: OrbitControls;
	readonly #overlay: CanvasRenderingContext2D;
	readonly #material = new MeshPhongMaterial({ shininess: 45, specular: 0x70869c });
	readonly #atoms = new InstancedMesh(new SphereGeometry(1,32,24), this.#material, 40);
	readonly #bonds = new InstancedMesh(new CylinderGeometry(1,1,1,16), this.#material, 44);
	readonly #halo = new SpriteMaterial({ map: glowTexture(), color: tint, transparent: true, depthWrite: false });
	readonly #markers = Array.from({ length: 3 }, () => new Sprite(this.#halo));
	readonly #light = new PointLight(0x7efff8, 0, 4);
	#reaction?: AtpReaction;

	constructor(canvas: HTMLCanvasElement, overlay: HTMLCanvasElement) {
		this.#overlay = overlay.getContext('2d')!;
		const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
		if (context) {
			this.#renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true });
			this.#renderer.setSize(1200,750,false);
		}
		this.#camera.position.z = 24;
		this.#controls = new OrbitControls(this.#camera, canvas);
		this.#controls.enablePan = false;
		this.#controls.minDistance = 15;
		this.#controls.maxDistance = 34;
		this.#controls.addEventListener('change', this.#render);
		this.#atoms.frustumCulled = this.#bonds.frustumCulled = false;
		this.#model.add(this.#atoms, this.#bonds, this.#light, ...this.#markers);
		this.#scene.add(this.#model, this.#particles, new HemisphereLight(0xc2e6ff, 0x463859, 1.16));
		const key = new DirectionalLight(0xfff2df, 2.15);
		key.position.set(-3,6,4);
		const rim = new DirectionalLight(0x77ddff,3.5);
		rim.position.set(3,3,-4);
		this.#scene.add(key, rim);
	}

	update(reaction: AtpReaction, reduced: boolean) {
		this.#reaction = reaction;
		const zoom = reduced ? 0 : reaction.closeup;
		this.#camera.zoom = 1 + .91*zoom;
		this.#camera.updateProjectionMatrix();
		this.#particles.rotation.y = reduced ? 0 : .16 * (reaction.progress - .5);
		this.#model.rotation.set(-.065, reduced ? 0 : .19*Math.cos(Math.PI*reaction.progress), 0);
		this.#model.position.set(.35 - 3.12*zoom, -.28*zoom, 0);
		const m = new Matrix4(), scale = new Vector3(), spin = new Quaternion();
		const a = new Vector3(), b = new Vector3(), shade = new Color();
		let n = 0, marker = 0;
		for (const atom of reaction.atoms.values()) {
			a.fromArray(atom.position);
			this.#atoms.setMatrixAt(n, m.makeScale(radius(atom), radius(atom), radius(atom)).setPosition(a));
			this.#atoms.setColorAt(n++, shade.set(color(atom)));
			if (tagged(atom)) {
				const halo = this.#markers[marker++];
				halo.position.copy(a);
				halo.scale.setScalar(radius(atom)*5.1);
			}
		}
		this.#atoms.count = n;
		n = 0;
		for (const bond of reaction.bonds) {
			a.fromArray(reaction.atoms.get(bond.a)!.position);
			b.fromArray(reaction.atoms.get(bond.b)!.position);
			const length = a.distanceTo(b);
			const width = .115 * bond.strength;
			scale.set(width, length, width);
			spin.setFromUnitVectors(axis, b.sub(a).normalize());
			a.addScaledVector(b, length/2);
			this.#bonds.setMatrixAt(n, m.compose(a, spin, scale));
			this.#bonds.setColorAt(n++, shade.set(bond.strength < 1 ? '#fff2a3' : '#96bed2'));
		}
		this.#bonds.count = n;
		for (const mesh of [this.#atoms, this.#bonds]) {
			mesh.instanceMatrix.needsUpdate = true;
			mesh.instanceColor!.needsUpdate = true;
		}
		this.#light.position.fromArray(reaction.atoms.get('waterO')!.position).z += 1.2;
		this.#light.intensity = .45 + 2 * Math.exp(-(((reaction.progress-.49)/.055)**2));
		this.#render();
	}

	#render = () => {
		const frame = this.#reaction;
		if (!frame) return;
		this.#scene.updateMatrixWorld();
		this.#camera.updateMatrixWorld();
		this.#renderer?.render(this.#scene, this.#camera);
		const c = this.#overlay;
		c.clearRect(0,0,1200,750);
		const focal = this.#camera.projectionMatrix.elements[5] * 375;
		const points = new Map([...frame.atoms.values()].map(atom => {
			const p = this.#model.localToWorld(new Vector3(...atom.position)).applyMatrix4(this.#camera.matrixWorldInverse);
			const factor = -focal/p.z;
			return [atom.id, { atom, x:600+p.x*factor, y:375-p.y*factor, z:p.z, r:radius(atom)*factor }];
		}));
		const sorted = [...points.values()].sort((a,b) => a.z - b.z);
		// A canvas projection of the same frame also supports devices without WebGL 2.
		if (!this.#renderer) {
			for (const bond of frame.bonds) {
				const a = points.get(bond.a)!, b = points.get(bond.b)!;
				c.lineWidth = bond.strength * a.r * .45;
				c.strokeStyle = '#9fbdd0';
				c.beginPath(); c.moveTo(a.x,a.y); c.lineTo(b.x,b.y); c.stroke();
			}
			for (const {atom,x,y,r} of sorted) {
				const fill = c.createRadialGradient(x-.32*r,y-.4*r,0,x,y,r);
				fill.addColorStop(0,'white'); fill.addColorStop(.32,color(atom)); fill.addColorStop(1,'#132339');
				c.fillStyle = fill;
				c.beginPath(); c.arc(x,y,r,0,2*Math.PI); c.fill();
			}
		}
		c.textAlign = 'center';
		c.textBaseline = 'middle';
		for (const {atom,x,y,r,z} of sorted) {
			if (!tagged(atom) && atom.element !== 'P') continue;
			if (sorted.some(o => o.z > z && Math.hypot(x-o.x,y-o.y) < o.r + r*.18)) continue;
			if (tagged(atom)) {
				c.strokeStyle = tint;
				c.lineWidth = 2.8;
				c.beginPath(); c.arc(x,y,r+2,0,2*Math.PI); c.stroke();
			}
			c.font = 'bold ' + Math.min(46,r*1.14) + 'px system-ui';
			c.fillStyle = '#051627';
			c.fillText(atom.element, x, y);
		}
	};

	turn(key: string) {
		const angle = Math.PI / 12;
		if (key === 'ArrowRight' || key === 'ArrowLeft') {
			this.#controls.rotateLeft(key === 'ArrowRight' ? angle : -angle);
		} else this.#controls.rotateUp(key === 'ArrowUp' ? angle : -angle);
		this.#controls.update();
	}

	reset() { this.#controls.reset(); }
	dispose() {
		this.#controls.dispose();
		for (const mesh of [this.#atoms,this.#bonds]) {
			mesh.geometry.dispose();
			mesh.dispose();
		}
		this.#halo.map?.dispose();
		this.#halo.dispose();
		this.#particles.geometry.dispose();
		this.#particles.material.dispose();
		this.#material.dispose();
		this.#renderer?.dispose();
	}
}
