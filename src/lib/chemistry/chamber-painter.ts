import { atomPosition, chamberHeight, liquidLevel, molecularScale,
	type ChamberBody, type ChamberDynamics } from './chamber-dynamics.js';
import type { ChamberSpecimen } from './laboratory.svelte.js';
import { roomK } from './phase.js';

type Point = { x: number; y: number };
export type PistonLayout = Readonly<Point & { travel: number }>;
type AnimationLayers = Readonly<{
	temperatureK: number;
	particles: boolean;
	trails: boolean;
	electric: boolean;
	magnetic: boolean;
	hydrogen: boolean;
}>;

const fieldInk = '#c3a1ff';
const dipoleInk = '#ffe09d';
const bondInk = '#74f8ed';

export class ChamberPainter {
	#width = 1;
	#height = 1;
	#unit = 1;
	#left = 0;
	#base = 0;
	#scale = 1;
	#sprites = new Map<string, HTMLCanvasElement>();

	constructor(private readonly canvas: HTMLCanvasElement, private readonly context: CanvasRenderingContext2D) {}

	resize(width: number, height: number, pixelRatio: number) {
		if (width <= 0 || height <= 0) return;
		this.#width = width;
		this.#height = height;
		this.#scale = Math.min(2, pixelRatio);
		this.canvas.width = Math.round(width * this.#scale);
		this.canvas.height = Math.round(height * this.#scale);
		this.#unit = Math.min(width * 0.72, height * 1.03);
		this.#left = width / 2 - this.#unit * 0.55;
		this.#base = height / 2 + this.#unit * 0.365;
	}

	pistonLayout(ceiling: number, floor: number): PistonLayout {
		return { ...this.#point(.5, ceiling, .45), travel: (chamberHeight - floor) * this.#unit };
	}

	draw(scene: ChamberDynamics, specimen: ChamberSpecimen, options: AnimationLayers) {
		const ctx = this.context;
		ctx.setTransform(this.#scale, 0, 0, this.#scale, 0, 0);
		ctx.clearRect(0, 0, this.#width, this.#height);
		this.#glass(options.temperatureK, scene.gasFloor, specimen.pistonCapacity);
		if (options.magnetic) this.#magneticField();
		const liquid = specimen.layers.find(layer => layer.phase === 'liquid');
		const solid = specimen.layers.find(layer => layer.phase === 'solid');
		const gas = specimen.layers.find(layer => layer.phase === 'gas');
		if (gas) this.#gasTint(scene.ceiling, scene.gasFloor, gas.shade, options.particles ? .065 : .13);
		if (liquid) this.#liquid(liquid.shade, scene.time * specimen.speedRatio, options.particles);
		if (solid && !options.particles) this.#solid(solid.shade);
		if (options.particles) this.#particles(scene, specimen, options);
		this.#piston(scene.ceiling);
	}

	#point(x: number, y: number, depth = 0): Point {
		return { x: this.#left + this.#unit * (x + depth * 0.118), y: this.#base - this.#unit * (y + depth * 0.076) };
	}

	#line(a: Point, b: Point, color: string, width = 1) {
		const ctx = this.context;
		ctx.beginPath();
		ctx.moveTo(a.x, a.y);
		ctx.lineTo(b.x, b.y);
		ctx.lineWidth = width;
		ctx.strokeStyle = color;
		ctx.stroke();
	}

	#poly(points: readonly Point[], fill?: string | CanvasGradient, stroke?: string, width = 1) {
		const ctx = this.context;
		ctx.beginPath();
		ctx.moveTo(points[0].x, points[0].y);
		for (const point of points.slice(1)) ctx.lineTo(point.x, point.y);
		ctx.closePath();
		if (fill) { ctx.fillStyle = fill; ctx.fill(); }
		if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
	}

	#panel(y: number) {
		return [this.#point(0, y), this.#point(1, y), this.#point(1, y, 1), this.#point(0, y, 1)] as const;
	}

	#glass(temperatureK: number, floor: number, capacity?: number) {
		const ctx = this.context;
		const bottom = this.#panel(0);
		const top = this.#panel(chamberHeight);
		const edge = '#6f91b68e';
		const rail = '#a6c4ed9c';
		this.#poly([bottom[3], bottom[2], top[2], top[3]], '#15274488', edge);
		this.#poly([bottom[1], bottom[2], top[2], top[1]], '#5984a91a', edge);
		this.#poly(bottom, '#425e81a1', rail);
		this.#poly(this.#panel(-0.028), '#223553', '#abcbf68a', 1.4);
		this.#poly([bottom[0], bottom[1], this.#point(1, -0.028), this.#point(0, -0.028)], '#293c60', edge);
		this.#line(bottom[0], top[0], rail, 1.5);
		this.#line(bottom[1], top[1], rail, 1.5);
		this.#poly(top, undefined, '#a1c2e585', 1.25);

		const scaleFloor = capacity ? floor : 0;
		for (let i = 1; i <= (capacity ? 10 : 9); i++) {
			const y = scaleFloor + i * (chamberHeight - scaleFloor) / 10;
			const labeled = capacity && (i === 2 || i === 5 || i === 10);
			this.#line(this.#point(1.015, y), this.#point(i === 5 || labeled ? 1.068 : 1.043, y), '#83a9d395');
			if (labeled) this.#label(i * capacity / 10 + ' L', this.#point(1.14, y), '#b2cde4', 10);
		}

		const foot = this.#point(0.5, -0.088);
		const temperatureOffset = temperatureK - roomK;
		const heatRange = capacity ? 350 : 850;
		const coolRange = capacity ? 150 : roomK;
		const intensity = Math.min(1, Math.abs(temperatureOffset) / (temperatureOffset > 0 ? heatRange : coolRange));
		const color = temperatureOffset > 0 ? '255,157,101' : '100,192,255';
		ctx.save();
		ctx.scale(1, 0.23);
		const halo = ctx.createRadialGradient(foot.x, foot.y / 0.23, 0, foot.x, foot.y / 0.23, this.#unit * 0.53);
		halo.addColorStop(0, 'rgba(' + color + ',' + (0.18 + 0.45 * intensity) + ')');
		halo.addColorStop(1, 'rgba(' + color + ',0)');
		ctx.fillStyle = halo;
		ctx.fillRect(foot.x - this.#unit * 0.56, foot.y / 0.23 - this.#unit * 0.53, this.#unit * 1.12, this.#unit * 1.06);
		ctx.restore();
	}

	#piston(y: number) {
		const center = 0.50;
		const top = chamberHeight + 0.105;
		const cover = this.#panel(y);
		const a = this.#point(center - 0.025, y + 0.014, 0.5);
		const b = this.#point(center + 0.025, top, 0.5);
		const ctx = this.context;
		const shaft = ctx.createLinearGradient(a.x, 0, b.x, 0);
		shaft.addColorStop(0, '#293b67');
		shaft.addColorStop(0.38, '#b8c9ee');
		shaft.addColorStop(0.65, '#748dbb');
		shaft.addColorStop(1, '#3d4f78');
		ctx.fillStyle = shaft;
		ctx.fillRect(a.x, b.y, b.x - a.x, Math.max(0, a.y - b.y));
		this.#poly(cover, '#637bb76b', '#bbcff6b2', 1.3);
		this.#line(cover[0], cover[1], '#c8ccffe0', 2);
		this.#poly([this.#point(.425, top, .43), this.#point(.575, top, .43),
			this.#point(.575, top + .025, .57), this.#point(.425, top + .025, .57)], '#8ba5d9', '#c4deffb2');
	}

	#gasTint(top: number, bottom: number, color: string, alpha: number) {
		const ctx = this.context;
		ctx.save();
		ctx.globalAlpha = alpha;
		this.#poly([this.#point(.01, bottom), this.#point(.99, bottom), this.#point(.99, top), this.#point(.01, top)], color);
		ctx.restore();
	}

	#liquid(color: string, time: number, showParticles: boolean) {
		const ctx = this.context;
		const topY = liquidLevel;
		ctx.save();
		ctx.globalAlpha = showParticles ? .23 : .65;
		this.#poly([this.#point(.015, .005), this.#point(.988, .005), this.#point(.988, topY), this.#point(.015, topY)], color);
		ctx.globalAlpha = showParticles ? .35 : .85;
		this.#poly(this.#panel(topY), color);
		ctx.globalAlpha = 0.85;
		ctx.lineWidth = 1.8;
		ctx.strokeStyle = showParticles ? '#9fdfe4aa' : '#e0fdffbd';
		ctx.beginPath();
		for (let i = 0; i <= 32; i++) {
			const x = i / 32;
			const wave = 0.004 * Math.sin(x * 19 + time * 1.8) * Math.sin(Math.PI * x);
			const point = this.#point(x, topY + wave);
			if (i === 0) ctx.moveTo(point.x, point.y);
			else ctx.lineTo(point.x, point.y);
		}
		ctx.stroke();
		ctx.restore();
	}

	#solid(color: string) {
		const a = this.#point(.29, .035);
		const b = this.#point(.67, .035);
		const c = this.#point(.67, .23);
		const d = this.#point(.29, .23);
		const backC = this.#point(.67, .23, .95);
		const backD = this.#point(.29, .23, .95);
		const ctx = this.context;
		const sheen = ctx.createLinearGradient(d.x, d.y, b.x, b.y);
		sheen.addColorStop(0, color);
		sheen.addColorStop(.49, '#edf5ffd4');
		sheen.addColorStop(1, color);
		this.#poly([a, b, c, d], sheen, '#e2ebffb3');
		this.#poly([b, this.#point(.67, .035, .95), backC, c], '#687baf', '#b7d2f1aa');
		this.#poly([d, c, backC, backD], color, '#e1edffca');
		this.#line(d, c, '#ffffffb8');
	}

	#particles(scene: ChamberDynamics, specimen: ChamberSpecimen, options: AnimationLayers) {
		const ctx = this.context;
		if (options.trails) {
			for (const body of scene.bodies) {
				const trail = body.trail;
				for (let i = 1; i < trail.length; i++) {
					ctx.globalAlpha = i / trail.length * .44;
					this.#line(this.#point(trail[i - 1].x, trail[i - 1].y, body.depth),
						this.#point(trail[i].x, trail[i].y, body.depth), body.species.sites[0].color, 1.4);
				}
			}
			ctx.globalAlpha = 1;
		}
		if (options.hydrogen) {
			ctx.setLineDash([5, 3]);
			for (const link of scene.hydrogenLinks) {
				this.#line(this.#point(link.hydrogen.x, link.hydrogen.y, link.donor.depth),
					this.#point(link.acceptor.x, link.acceptor.y, link.acceptor.depth), bondInk, 1.7);
			}
			ctx.setLineDash([]);
		}
		for (const clash of scene.clashes) {
			const center = this.#point(clash.x, clash.y, (clash.a.depth + clash.b.depth) / 2);
			ctx.beginPath();
			ctx.arc(center.x, center.y, this.#unit * (.022 + (.85 - clash.remaining) * .025), 0, 2 * Math.PI);
			ctx.lineWidth = 1.3;
			ctx.strokeStyle = 'rgba(255,211,146,' + (clash.remaining * .8) + ')';
			ctx.stroke();
		}
		for (const body of [...scene.bodies].sort((a, b) => b.depth - a.depth)) {
			this.#molecule(body);
			if (options.electric && body.id % 6 === 0 && body.species.sites.some(site => site.charge)) this.#polarCharge(body);
			if (options.magnetic && specimen.magneticResponse && body.id % 5 === 1) {
				const drift = Math.sin(body.id * 1.31 + scene.time * .56) * .38;
				const center = this.#point(body.x, body.y + .042, body.depth);
				const para = specimen.magneticResponse === 'paramagnetic';
				const sign = para ? 1 : -1;
				this.#arrow({ x: center.x - 8 * sign, y: center.y + drift * 8 * sign },
					{ x: center.x + (para ? 14 : 6) * sign, y: center.y - drift * 9 * sign }, fieldInk);
				if (para && body.id === 11) this.#magneticDipole(this.#point(body.x, body.y, body.depth), drift);
			}
		}
		if (options.electric) {
			const pairs = scene.clashes.filter(clash => clash.a.phase === 'gas' && clash.remaining > .46
				&& ![clash.a, clash.b].some(body => body.species.label || body.species.sites.some(site => site.charge)));
			for (const clash of pairs.slice(-2)) {
				for (const body of [clash.a, clash.b]) {
					const point = this.#point(body.x, body.y + .052, body.depth);
					const dx = Math.cos(clash.angle) * 12;
					const dy = -Math.sin(clash.angle) * 12;
					this.#arrow({ x: point.x - dx, y: point.y - dy }, { x: point.x + dx, y: point.y + dy }, dipoleInk);
				}
			}
		}
	}

	#molecule(body: ChamberBody) {
		const ctx = this.context;
		const coordinates = body.species.sites.map(site => atomPosition(body, site));
		const points = coordinates.map(point => this.#point(point.x, point.y, body.depth));
		const scale = this.#unit * molecularScale * (1 - body.depth * .22);
		for (const [a, b] of body.species.bonds) this.#line(points[a], points[b], '#c3d3f4b3', Math.max(1.8, scale * .32));

		if (body.species.label) {
			const { x, y } = points[0];
			ctx.font = '600 ' + Math.max(10, scale * .72) + 'px ui-monospace, monospace';
			const width = ctx.measureText(body.species.formula).width + 10;
			ctx.beginPath();
			ctx.roundRect(x - width / 2, y - scale * .58, width, scale * 1.16, 4);
			ctx.fillStyle = '#162b48';
			ctx.fill();
			ctx.strokeStyle = body.species.sites[0].color;
			ctx.lineWidth = 1;
			ctx.stroke();
			ctx.textAlign = 'center';
			ctx.textBaseline = 'middle';
			ctx.fillStyle = body.species.sites[0].color;
			ctx.fillText(body.species.formula, x, y, Math.max(28, this.#unit * .43));
			return;
		}

		for (const [index, site] of body.species.sites.entries()) {
			const point = points[index];
			const r = scale * site.radius;
			ctx.drawImage(this.#sprite(site.color), point.x - r, point.y - r, r * 2, r * 2);
		}
	}

	#polarCharge(body: ChamberBody) {
		const sites = body.species.sites.filter(site => site.charge);
		for (const site of sites) {
			const point = atomPosition(body, site);
			const target = this.#point(point.x, point.y + .025, body.depth);
			this.#label('δ' + site.charge, target, site.charge === '−' ? '#ffcbc7' : '#f5f8ff', 10.5);
		}
		const positive = sites.filter(site => site.charge === '+').map(site => atomPosition(body, site));
		const negative = atomPosition(body, sites.find(site => site.charge === '−')!);
		const center = positive.reduce((point, site) => ({ x: point.x + site.x / positive.length, y: point.y + site.y / positive.length }), { x: 0, y: 0 });
		this.#arrow(this.#point(center.x, center.y + .045, body.depth), this.#point(negative.x, negative.y + .045, body.depth), dipoleInk);
	}

	#magneticField() {
		const ctx = this.context;
		for (const y of [.105, .23, .355, .48, .605]) {
			this.#arrow(this.#point(-.095, y, .35), this.#point(1.1, y, .35), '#b485f693', false);
			this.#arrow(this.#point(.43, y, .35), this.#point(.57, y, .35), '#d2b3ffc8');
		}

		for (const [x, label, color] of [[-.115, 'N', '#eb819c'], [1.1, 'S', '#85b4fb']] as const) {
			const start = this.#point(x, .58);
			const end = this.#point(x, .085);
			ctx.beginPath();
			ctx.roundRect(start.x - 10, start.y, 20, end.y - start.y, 5);
			ctx.fillStyle = color;
			ctx.fill();
			this.#label(label, { x: start.x, y: (start.y + end.y) / 2 }, '#151b32', 13);
		}
	}

	#magneticDipole(center: Point, angle: number) {
		const ctx = this.context;
		ctx.save();
		ctx.translate(center.x, center.y);
		ctx.rotate(-angle);
		const pole = Math.min(13, this.#unit * .035);
		for (const height of [pole * 1.17, -pole * 1.17, pole * 1.83, -pole * 1.83]) {
			ctx.beginPath();
			ctx.moveTo(pole, 0);
			ctx.bezierCurveTo(pole * 3, height, -pole * 3, height, -pole, 0);
			ctx.strokeStyle = '#dfc4ffe0';
			ctx.lineWidth = 1.08;
			ctx.stroke();
		}
		ctx.restore();
	}

	#arrow(a: Point, b: Point, color: string, point = true) {
		this.#line(a, b, color, 1.5);
		if (!point) return;
		const angle = Math.atan2(b.y - a.y, b.x - a.x);
		const edge = (side: number) => ({ x: b.x - Math.cos(angle + side * .48) * 6, y: b.y - Math.sin(angle + side * .48) * 6 });
		this.#poly([b, edge(-1), edge(1)], color);
	}

	#label(text: string, point: Point, color: string, size: number) {
		const ctx = this.context;
		ctx.font = '650 ' + size + 'px ui-monospace, monospace';
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.fillStyle = color;
		ctx.fillText(text, point.x, point.y);
	}

	#sprite(color: string) {
		const existing = this.#sprites.get(color);
		if (existing) return existing;
		const sprite = document.createElement('canvas');
		sprite.width = sprite.height = 64;
		const ctx = sprite.getContext('2d')!;
		const shade = ctx.createRadialGradient(22, 18, 2, 32, 32, 31);
		shade.addColorStop(0, '#ffffff');
		shade.addColorStop(.32, color);
		shade.addColorStop(.63, color);
		shade.addColorStop(1, '#101b32');
		ctx.beginPath();
		ctx.arc(32, 32, 30.8, 0, Math.PI * 2);
		ctx.fillStyle = shade;
		ctx.fill();
		ctx.strokeStyle = color;
		ctx.globalAlpha = .58;
		ctx.lineWidth = 1.5;
		ctx.stroke();
		this.#sprites.set(color, sprite);
		return sprite;
	}
}
