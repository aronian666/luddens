import type { ParticleSpecies } from './chamber-species.js';
import type { ChamberSpecimen, ParticleGroup } from './laboratory.svelte.js';
import type { Phase } from './phase.js';

type Point = { x: number; y: number };
export type ChamberBody = Point & {
	id: number;
	phase: Phase;
	species: ParticleSpecies;
	angle: number;
	angularVelocity: number;
	vx: number;
	vy: number;
	home: Point;
	radius: number;
	depth: number;
	trail: Point[];
};
export type Clash = Point & { a: ChamberBody; b: ChamberBody; remaining: number; angle: number };
export type HydrogenLink = { donor: ChamberBody; hydrogen: Point; acceptor: ChamberBody };

export const chamberHeight = 0.65;
export const liquidLevel = 0.24;
export const molecularScale = 0.036;

const bounds = { left: 0.08, right: 0.92, floor: 0.032 };
const lifetime = 0.85;
const tau = 2 * Math.PI;
const clamp = (number: number, min: number, max: number) => Math.max(min, Math.min(max, number));

function bodySpecies(groups: readonly ParticleGroup[], fraction: number) {
	const total = groups.reduce((sum, group) => sum + group.weight, 0);
	let cumulative = 0;
	for (const group of groups) {
		cumulative += group.weight / total;
		if (fraction < cumulative) return group.species;
	}
	return groups.at(-1)!.species;
}

export function atomPosition(body: ChamberBody, site: Point): Point {
	const cosine = Math.cos(body.angle);
	const sine = Math.sin(body.angle);
	return {
		x: body.x + molecularScale * (site.x * cosine - site.y * sine),
		y: body.y + molecularScale * (site.x * sine + site.y * cosine)
	};
}

export class ChamberDynamics {
	#key = '';
	#seed = 1;
	#time = 0;
	#trailTime = 0;
	#gasFloor = bounds.floor;
	#ceiling = chamberHeight;
	#motion = 1;
	#collisionCount = 0;
	#bodies: ChamberBody[] = [];
	#clashes: Clash[] = [];
	#hydrogenLinks: HydrogenLink[] = [];

	get bodies(): readonly ChamberBody[] { return this.#bodies; }
	get clashes(): readonly Clash[] { return this.#clashes; }
	get hydrogenLinks(): readonly HydrogenLink[] { return this.#hydrogenLinks; }
	get collisionCount() { return this.#collisionCount; }
	get ceiling() { return this.#ceiling; }
	get gasFloor() { return this.#gasFloor; }
	get time() { return this.#time; }

	configure(specimen: ChamberSpecimen) {
		const gasParticleCount = specimen.gasParticleCount ?? 25;
		const capacity = specimen.pistonCapacity;
		const countKey = capacity || specimen.gasParticleCount === undefined ? '' : '/' + gasParticleCount;
		const key = specimen.key + '/' + specimen.layers.map(layer => layer.phase).join('/') + countKey;
		const nextFloor = specimen.layers.some(layer => layer.phase === 'liquid') ? liquidLevel + 0.035
			: specimen.layers.some(layer => layer.phase === 'solid') ? 0.275 : bounds.floor;
		const volume = specimen.gasVolume ?? 24.5;
		const compression = clamp(Math.log(volume / 2.5) / Math.log(100), 0, 1);
		const nextCeiling = specimen.layers.some(layer => layer.phase === 'gas') && !specimen.reaction
			? capacity ? nextFloor + (chamberHeight - nextFloor) * clamp(volume / capacity, 0, 1)
				: Math.max(nextFloor + 0.20, 0.25 + 0.4 * compression)
			: chamberHeight;
		this.#motion = clamp(specimen.speedRatio, 0, 4);

		if (this.#key !== key) {
			this.#key = key;
			this.#seed = Array.from(key).reduce((seed, character) => (31 * seed + character.charCodeAt(0)) >>> 0, 21231);
			this.#time = 0;
			this.#trailTime = 0;
			this.#collisionCount = 0;
			this.#clashes = [];
			this.#bodies = [];
			this.#ceiling = nextCeiling;
			this.#gasFloor = nextFloor;
			for (const layer of specimen.layers) {
				const count = layer.phase === 'solid' ? 24 : layer.phase === 'liquid' ? 27 : gasParticleCount;
				for (let index = 0; index < count; index++) this.#addBody(layer.phase, layer.groups, index, count, Boolean(capacity));
			}
		} else if (nextFloor !== this.#gasFloor || nextCeiling !== this.#ceiling) {
			const oldHeight = this.#ceiling - this.#gasFloor;
			for (const body of this.#bodies) {
				if (body.phase !== 'gas') continue;
				const fraction = oldHeight === 0 ? 0.5 : (body.y - this.#gasFloor) / oldHeight;
				body.y = nextFloor + fraction * (nextCeiling - nextFloor);
				if (capacity) body.y = clamp(body.y, nextFloor + body.radius, nextCeiling - body.radius);
				body.trail = [];
			}
			this.#clashes = [];
			this.#ceiling = nextCeiling;
			this.#gasFloor = nextFloor;
		}

		for (const layer of specimen.layers) {
			let bodies = this.#bodies.filter(body => body.phase === layer.phase);
			if (capacity && layer.phase === 'gas' && bodies.length !== gasParticleCount) {
				const removed = new Set(bodies.slice(gasParticleCount));
				this.#bodies = this.#bodies.filter(body => !removed.has(body));
				this.#clashes = this.#clashes.filter(({ a, b }) => !removed.has(a) && !removed.has(b));
				for (let index = bodies.length; index < gasParticleCount; index++) {
					this.#addBody('gas', layer.groups, index, gasParticleCount, true);
				}
				bodies = this.#bodies.filter(body => body.phase === 'gas');
			}
			for (const [index, body] of bodies.entries()) {
				body.species = bodySpecies(layer.groups, (index + 0.5) / bodies.length);
			}
		}
		this.#updateHydrogenLinks();
	}

	advance(seconds: number) {
		if (this.#motion === 0) return;
		// A bounded step keeps nearby contacts resolvable after tab switches and at fast playback.
		const duration = clamp(seconds, 0, 0.12);
		const steps = Math.max(1, Math.ceil(duration / 0.012));
		for (let step = 0; step < steps; step++) this.#step(duration / steps);
		this.#trailTime += duration;
		if (this.#trailTime >= 0.043) {
			this.#trailTime %= 0.043;
			for (const body of this.#bodies) {
				if (body.phase !== 'gas') continue;
				body.trail.push({ x: body.x, y: body.y });
				if (body.trail.length > 7) body.trail.shift();
			}
		}
		this.#updateHydrogenLinks();
	}

	#random() {
		this.#seed = (Math.imul(this.#seed, 1664525) + 1013904223) >>> 0;
		return this.#seed / 4294967296;
	}

	#addBody(phase: Phase, groups: readonly ParticleGroup[], index: number, count: number, idealGas: boolean) {
		const heading = tau * this.#random();
		const speed = (0.6 + 0.8 * this.#random()) * (phase === 'liquid' ? 0.14 : 0.31);
		const column = index % 6;
		const row = Math.floor(index / 6);
		const radius = phase === 'liquid' ? 0.034 : idealGas ? 0.018 : 0.025;
		let x = 0.25 + column * 0.098 + row % 2 * 0.02;
		let y = 0.065 + row * 0.058;
		if (phase === 'gas') {
			x = bounds.left + (column + 0.22 + 0.56 * this.#random()) * ((bounds.right - bounds.left) / 6);
			const floor = this.#gasFloor + radius;
			const height = Math.max(0, this.#ceiling - floor - radius);
			y = floor + (idealGas ? this.#random() : (row + 0.22 + 0.56 * this.#random()) / Math.ceil(count / 6)) * height;
		} else if (phase === 'liquid') {
			x = 0.10 + (index % 9) * 0.099 + (this.#random() - 0.5) * 0.035;
			y = 0.056 + Math.floor(index / 9) * 0.067 + (this.#random() - 0.5) * 0.026;
		}
		this.#bodies.push({
			id: this.#bodies.length, phase, species: bodySpecies(groups, (index + 0.5) / count), x, y, radius,
			depth: this.#random(), home: { x, y }, angle: heading, trail: [],
			angularVelocity: (this.#random() - 0.5) * 2.6,
			vx: Math.cos(heading) * speed, vy: Math.sin(heading) * speed
		});
	}

	#step(delta: number) {
		this.#time += delta;
		for (const clash of this.#clashes) clash.remaining -= delta;
		this.#clashes = this.#clashes.filter(clash => clash.remaining > 0);
		const time = this.#time;
		const motion = this.#motion;
		const scaledDelta = delta * motion;

		for (const body of this.#bodies) {
			if (body.phase === 'solid') {
				const amplitude = Math.min(0.011, 0.004 * motion);
				body.x = body.home.x + Math.sin(time * motion * 11 + body.id * 2.17) * amplitude;
				body.y = body.home.y + Math.cos(time * motion * 9 + body.id * 2.63) * amplitude;
				continue;
			}
			body.x += body.vx * scaledDelta;
			body.y += body.vy * scaledDelta;
			body.angle += body.angularVelocity * scaledDelta;
			this.#constrain(body);
		}
		for (let index = 0; index < this.#bodies.length; index++) {
			const a = this.#bodies[index];
			if (a.phase === 'solid') continue;
			for (let j = index + 1; j < this.#bodies.length; j++) {
				const b = this.#bodies[j];
				if (b.phase === a.phase) this.#collide(a, b);
			}
		}
	}

	#constrain(body: ChamberBody) {
		const top = (body.phase === 'gas' ? this.#ceiling : liquidLevel) - body.radius;
		const low = (body.phase === 'gas' ? this.#gasFloor : bounds.floor) + body.radius;
		const left = bounds.left + body.radius;
		const right = bounds.right - body.radius;
		if (body.x < left || body.x > right) {
			body.vx = body.x < left ? Math.abs(body.vx) : -Math.abs(body.vx);
			body.x = clamp(body.x, left, right);
		}
		if (body.y < low || body.y > top) {
			body.vy = body.y < low ? Math.abs(body.vy) : -Math.abs(body.vy);
			body.y = clamp(body.y, low, top);
		}
	}

	#collide(a: ChamberBody, b: ChamberBody) {
		const dx = b.x - a.x;
		const dy = b.y - a.y;
		const gap = a.radius + b.radius;
		const distanceSquared = dx * dx + dy * dy;
		if (distanceSquared >= gap * gap || distanceSquared < 1e-12) return;
		const distance = Math.sqrt(distanceSquared);
		const nx = dx / distance;
		const ny = dy / distance;
		const correction = (gap - distance) * 0.5;
		a.x -= nx * correction;
		a.y -= ny * correction;
		b.x += nx * correction;
		b.y += ny * correction;
		const closing = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
		if (closing <= 0) return;

		const aMass = a.species.mass ?? 28;
		const bMass = b.species.mass ?? 28;
		const impulse = 2 * closing / (1 / aMass + 1 / bMass);
		a.vx -= impulse / aMass * nx;
		a.vy -= impulse / aMass * ny;
		b.vx += impulse / bMass * nx;
		b.vy += impulse / bMass * ny;

		this.#collisionCount++;
		if (this.#clashes.length < 14 && closing > 0.11) {
			this.#clashes.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, a, b,
				angle: Math.atan2(ny, nx), remaining: lifetime });
		}
	}

	#updateHydrogenLinks() {
		const waters = this.#bodies.filter(body => body.phase !== 'gas' && body.species.water);
		const accepted = new Map<number, number>();
		const links: HydrogenLink[] = [];
		for (const donor of waters) {
			for (const site of donor.species.sites) {
				if (site.charge !== '+') continue;
				const hydrogen = atomPosition(donor, site);
				const ohx = hydrogen.x - donor.x;
				const ohy = hydrogen.y - donor.y;
				let bestDistance = 0.125;
				let acceptor: ChamberBody | undefined;
				for (const body of waters) {
					if (body === donor || body.phase !== donor.phase || (accepted.get(body.id) ?? 0) >= 2) continue;
					const hx = body.x - hydrogen.x;
					const hy = body.y - hydrogen.y;
					const distance = Math.hypot(hx, hy);
					// The donor O–H and the approach from H to the accepting O point in nearly the same direction.
					const aligned = hx * ohx + hy * ohy > distance * molecularScale * 0.86;
					if (aligned && distance > 0.026 && distance < bestDistance) {
						bestDistance = distance;
						acceptor = body;
					}
				}
				if (!acceptor) continue;
				accepted.set(acceptor.id, (accepted.get(acceptor.id) ?? 0) + 1);
				links.push({ donor, hydrogen, acceptor });
			}
		}
		this.#hydrogenLinks = links;
	}
}
