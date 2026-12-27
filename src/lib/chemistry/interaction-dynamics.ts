import { Box3, Quaternion, Vector3, type Ray } from 'three';
import { interactionSpecies, type InteractionKind, type InteractionSpecies, type InteractionSpeciesId, type MoleculeId } from './interaction-species.js';

export const moleculeLimit = 32;
export const saltLimit = 10;
export const maxBodies = 3 * moleculeLimit + 2 * saltLimit;
const movementHalfSize = 5.2;
const initialSpread = 2.6;
const fixedStep = 1 / 75;
const axes = ['x', 'y', 'z'] as const;
const hydrogenBondDistance = 2.08; // Model units, proportional to the O–H bond length.
const inductionDistance = 1.96;
const acceptorAxes = [-1, 1].map(sign => new Vector3(-1 / Math.sqrt(3), 0, sign * Math.sqrt(2 / 3)));
const cutoff = 3.4;
const crystalSpacing = 0.98;
const crystalRows = [0, 1, -1];
const crystalLayers = [0, 1, -1, 2];
const displayedContactsPerIon = 6;
const waterIonDistance = (ion: InteractionSpecies) => ion.charge > 0 ? 1.68 : 2.03;

export type InteractionBody = Readonly<{
	id: number;
	species: InteractionSpecies;
	center: Vector3;
	sites: readonly Vector3[];
	dipole: Vector3;
	orientation: Quaternion;
	saltUnit?: number;
	inCrystal: boolean;
}>;

type Body = Omit<InteractionBody, 'inCrystal'> & {
	inCrystal: boolean;
	exposure: number;
	hydrationInfluence: number;
	solventPull: Vector3;
	velocity: Vector3;
	spin: Vector3;
	force: Vector3;
	torque: Vector3;
	phase: number;
};

type WaterBridge = {
	donor: Body;
	acceptor: Body;
	hydrogen: number;
	acceptorSite: number;
};

export type InteractionLink = Readonly<{
	kind: InteractionKind;
	from: Vector3;
	to: Vector3;
}>;

export function chargeForce(distanceSquared: number, chargeProduct: number) {
	return -chargeProduct / (distanceSquared + 0.33) ** 1.5;
}

function isApolar(species: InteractionSpecies) {
	return !species.charge && species.dipole.lengthSq() < 1e-8;
}

export class InteractionDynamics {
	#bodies: Body[] = [];
	#links: InteractionLink[] = [];
	#waterBridges = new Map<number, WaterBridge>();
	#experiment: InteractionKind = 'hydrogen';
	#seed = 74063;
	#nextId = 0;
	#time = 0;
	#remainder = 0;
	readonly #direction = new Vector3();
	readonly #force = new Vector3();
	readonly #arm = new Vector3();
	readonly #rotation = new Quaternion();
	readonly #spinAxis = new Vector3();

	get bodies(): readonly InteractionBody[] { return this.#bodies; }
	get links(): readonly InteractionLink[] { return this.#links; }
	get time() { return this.#time; }
	get experiment() { return this.#experiment; }

	get #usesWaterInteractions() {
		return this.#experiment === 'hydrogen' || this.#experiment === 'hydration' || this.#experiment === 'induced';
	}

	reset(experiment: InteractionKind) {
		this.#bodies = [];
		this.#links = [];
		this.#waterBridges.clear();
		this.#experiment = experiment;
		this.#seed = 74063;
		this.#nextId = 0;
		this.#time = 0;
		this.#remainder = 0;
	}

	setExperiment(experiment: InteractionKind) {
		this.#experiment = experiment;
		if (!this.#usesWaterInteractions) this.#waterBridges.clear();
		this.#observe();
	}

	setCount(id: InteractionSpeciesId, count: number) {
		const existing = this.#bodies.filter(body => body.species.id === id);
		if (existing.length > count) {
			const removed = new Set(existing.slice(count));
			this.#bodies = this.#bodies.filter(body => !removed.has(body));
		}
		for (let i = existing.length; i < count; i++) this.#add(id, this.#space());
		if (existing.length !== count) this.#prepareIsolatedSample();
		this.#observe();
	}

	setSalt(count: number) {
		const existing = this.#bodies.filter(body => body.species.id === 'sodium').length;
		this.#bodies = this.#bodies.filter(body => body.saltUnit === undefined || body.saltUnit < count);
		for (let unit = existing; unit < count; unit++) {
			// Adjacent layers exchange signs to form an alternating rock-salt fragment.
			const row = crystalRows[unit % crystalRows.length];
			const layer = crystalLayers[Math.floor(unit / crystalRows.length)];
			const left = new Vector3(-0.5, row, layer).multiplyScalar(crystalSpacing);
			const right = left.clone().add(new Vector3(crystalSpacing, 0, 0));
			const even = (row + layer) % 2 === 0;
			this.#add('sodium', even ? left : right, unit);
			this.#add('chloride', even ? right : left, unit);
		}
		if (existing !== count) this.#prepareIsolatedSample();
		this.#observe();
	}

	launch(id: MoleculeId, ray: Ray) {
		if (this.#bodies.filter(body => body.species.id === id).length >= moleculeLimit) return false;
		if (!Number.isFinite(ray.origin.lengthSq()) || !Number.isFinite(ray.direction.lengthSq()) || ray.direction.lengthSq() === 0) return false;
		const limit = movementHalfSize - interactionSpecies[id].radius * 0.78 - 0.14;
		const bounds = new Box3(new Vector3().setScalar(-limit), new Vector3().setScalar(limit));
		const entry = ray.intersectBox(bounds, new Vector3());
		if (!entry) return false;
		const body = this.#add(id, entry);
		body.velocity.copy(ray.direction).normalize().multiplyScalar(2.6);
		this.#observe();
		return true;
	}

	advance(seconds: number) {
		if (!Number.isFinite(seconds) || seconds <= 0) return;
		this.#remainder += Math.min(seconds, 0.1);
		while (this.#remainder >= fixedStep) {
			this.#step(fixedStep);
			this.#remainder -= fixedStep;
		}
		this.#observe(false);
	}

	#random() {
		this.#seed = (Math.imul(this.#seed, 1664525) + 1013904223) >>> 0;
		return this.#seed / 4294967296;
	}

	#randomDirection() {
		const z = 2 * this.#random() - 1;
		const angle = 2 * Math.PI * this.#random();
		const radial = Math.sqrt(1 - z ** 2);
		return new Vector3(radial * Math.cos(angle), radial * Math.sin(angle), z);
	}

	#space() {
		let best = new Vector3();
		let clearance = -1;
		for (let attempt = 0; attempt < 20; attempt++) {
			const point = new Vector3(this.#random(), this.#random(), this.#random()).multiplyScalar(2 * initialSpread).addScalar(-initialSpread);
			const distance = this.#bodies.reduce((nearest, body) => Math.min(nearest, point.distanceToSquared(body.center)), Infinity);
			if (distance > clearance) {
				best = point;
				clearance = distance;
			}
			if (clearance > 2.3 ** 2) break;
		}
		return best;
	}

	#add(id: InteractionSpeciesId, center: Vector3, saltUnit?: number) {
		const species = interactionSpecies[id];
		const body: Body = {
			id: this.#nextId++, species, center, saltUnit, inCrystal: saltUnit !== undefined,
			exposure: 0, hydrationInfluence: 0, solventPull: new Vector3(),
			orientation: new Quaternion().setFromAxisAngle(this.#randomDirection(), 2 * Math.PI * this.#random()),
			sites: species.sites.map(() => new Vector3()), dipole: new Vector3(),
			velocity: this.#randomDirection().multiplyScalar((id === 'water' ? 0.65 : 1) * (0.55 + this.#random() * 0.65)),
			spin: this.#randomDirection().multiplyScalar(0.5 + this.#random() * 0.8),
			force: new Vector3(), torque: new Vector3(), phase: this.#random() * 2 * Math.PI
		};
		this.#syncSites(body);
		this.#bodies.push(body);
		return body;
	}

	#syncSites(body: Body) {
		body.species.sites.forEach(({ local }, index) => body.sites[index].copy(local).applyQuaternion(body.orientation).add(body.center));
	}

	get #isolatedSample() {
		const count = this.#bodies.length;
		return count === 1 || this.#isolatedInducedPair ||
			(count >= 2 && count <= 4 && this.#bodies.every(body => body.species.id === 'water'));
	}

	get #isolatedInducedPair() {
		return this.#experiment === 'induced' && this.#bodies.length === 2 &&
			this.#bodies.some(body => body.species.id === 'water') && this.#bodies.some(body => body.species.id === 'argon');
	}

	#prepareIsolatedSample() {
		if (!this.#isolatedSample) return;
		const [first, second] = this.#bodies;
		const distance = hydrogenBondDistance + 0.16;
		if (this.#isolatedInducedPair) {
			const [water, argon] = first.species.id === 'water' ? [first, second] : [second, first];
			const halfDistance = (inductionDistance + 0.17) / 2;
			water.center.set(-halfDistance, 0, 0);
			argon.center.set(halfDistance, 0, 0);
			const dipole = this.#arm.copy(water.species.dipole).normalize();
			water.orientation.setFromUnitVectors(dipole, this.#direction.set(1, 0, 0));
		} else if (this.#bodies.length >= 3) {
			this.#prepareWaterRing(distance);
		} else if (second) {
			const halfDistance = distance / 2;
			first.center.set(-halfDistance, 0, 0);
			second.center.set(halfDistance, 0, 0);
			const axis = this.#direction.set(1, 0, 0);
			const donor = this.#arm.copy(first.species.sites[1].local).normalize();
			first.orientation.setFromUnitVectors(donor, axis);
			second.orientation.setFromUnitVectors(acceptorAxes[0], axis.negate());
		} else {
			first.center.set(0, 0, 0);
		}
		for (const body of this.#bodies) {
			body.velocity.set(0, 0, 0);
			body.spin.set(0, 0, 0);
			this.#syncSites(body);
		}
		this.#waterBridges.clear();
	}

	#prepareWaterRing(distance: number) {
		const count = this.#bodies.length;
		const turn = 2 * Math.PI / count;
		const radius = distance / (2 * Math.sin(turn / 2));
		for (const [index, body] of this.#bodies.entries()) {
			const angle = Math.PI / 2 + index * turn;
			body.center.set(radius * Math.cos(angle), radius * Math.sin(angle), 0);
		}

		const donor = interactionSpecies.water.sites[1].local.clone().normalize();
		const outgoing = new Vector3();
		const incoming = new Vector3();
		for (const [index, body] of this.#bodies.entries()) {
			const next = this.#bodies[(index + 1) % count];
			const previous = this.#bodies[(index + count - 1) % count];
			outgoing.subVectors(next.center, body.center).normalize();
			incoming.subVectors(previous.center, body.center).normalize();
			const acceptor = acceptorAxes[index % acceptorAxes.length];
			const molecularNormal = this.#arm.crossVectors(donor, acceptor).normalize();
			const ringNormal = this.#spinAxis.crossVectors(outgoing, incoming).normalize();
			body.orientation.setFromUnitVectors(molecularNormal, ringNormal);
			// Align the bisectors so each water can donate and accept despite the ring's angle.
			const molecularBisector = this.#arm.copy(donor).add(acceptor).normalize().applyQuaternion(body.orientation);
			const ringBisector = outgoing.add(incoming).normalize();
			body.orientation.premultiply(this.#rotation.setFromUnitVectors(molecularBisector, ringBisector)).normalize();
		}
	}

	#step(dt: number) {
		this.#time += dt;
		const isolated = this.#isolatedSample;
		const ions = this.#bodies.filter(body => body.species.charge);
		const solventFraction = ions.length
			? Math.min(1, this.#bodies.filter(body => body.species.id === 'water').length / (4 * ions.length))
			: 0;
		for (const body of this.#bodies) {
			body.hydrationInfluence = 0;
			body.solventPull.set(0, 0, 0);
			if (isolated) {
				body.force.set(0, 0, 0);
				body.torque.set(0, 0, 0);
				continue;
			}
			const phase = body.phase;
			body.force.set(
				0.6 * Math.sin(this.#time * 2.6 + phase),
				0.6 * Math.cos(this.#time * 2.1 + phase * 2),
				0.6 * Math.sin(this.#time * 1.8 + phase * 5)
			);
			body.torque.set(
				0.55 * Math.sin(this.#time * 3.1 + phase),
				0.55 * Math.sin(this.#time * 2.4 - phase),
				0.55 * Math.cos(this.#time * 2.2 + phase * 3)
			);
		}
		for (const [index, a] of this.#bodies.entries()) {
			for (let j = index + 1; j < this.#bodies.length; j++) {
				const b = this.#bodies[j];
				if (!a.inCrystal || !b.inCrystal) this.#interact(a, b, dt, solventFraction);
			}
		}
		for (const bridge of this.#waterBridges.values()) this.#pullWaterBridge(bridge);
		for (const body of this.#bodies) {
			if (body.inCrystal) {
				const neighbors = ions.filter(ion => ion.inCrystal && ion.species.charge !== body.species.charge &&
					body.center.distanceToSquared(ion.center) <= (crystalSpacing * 1.04) ** 2).length;
				if (body.exposure < 1 + 0.55 * neighbors || body.solventPull.lengthSq() < 0.01) continue;
				body.inCrystal = false;
				body.velocity.copy(body.solventPull).normalize().multiplyScalar(0.95);
			}
			const { species, center, velocity, spin } = body;
			velocity.multiplyScalar(Math.exp(-0.45 * dt)).addScaledVector(body.force, dt / species.inertia).clampLength(0, 2.6);
			center.addScaledVector(velocity, dt);
			const limit = movementHalfSize - species.radius * 0.78;
			for (const axis of axes) {
				if (Math.abs(center[axis]) <= limit) continue;
				center[axis] = Math.sign(center[axis]) * limit;
				velocity[axis] *= -0.83;
			}
			if (species.bonds.length) {
				spin.multiplyScalar(Math.exp(-0.95 * dt)).addScaledVector(body.torque, dt * 2.0);
				if (species.id === 'water' && !isolated) {
					// Angular thermal fluctuations let water exchange neighbors while it stays cohesive.
					const agitation = this.#arm.set(this.#random() - 0.5, this.#random() - 0.5, this.#random() - 0.5);
					spin.addScaledVector(agitation, (4.5 - 2.8 * body.hydrationInfluence) * Math.sqrt(dt));
				}
				spin.clampLength(0, 3.6);
				this.#rotation.setFromAxisAngle(this.#spinAxis.copy(spin).normalize(), spin.length() * dt);
				body.orientation.premultiply(this.#rotation).normalize();
			}
			this.#syncSites(body);
		}
		if (this.#usesWaterInteractions) this.#updateWaterBridges();
	}

	#interact(a: Body, b: Body, dt: number, solventFraction: number) {
		const axis = this.#direction.subVectors(b.center, a.center);
		const distance = axis.length();
		if (distance > cutoff || distance < 1e-6) return;
		axis.divideScalar(distance);

		if (a.species.id === 'water' && b.species.id === 'argon') {
			this.#polarize(a, b, axis, distance);
			return;
		}
		if (a.species.id === 'argon' && b.species.id === 'water') {
			this.#polarize(b, a, axis.negate(), distance);
			return;
		}

		const rest = a.species.radius + b.species.radius;
		const apolar = isApolar(a.species) || isApolar(b.species);
		const ionPair = a.species.charge !== 0 && b.species.charge !== 0;
		const core = Math.max(rest - distance, 0) * (ionPair ? 55 : 17);
		// A solvent-rich solution favors space for water between mobile ions.
		const shellOverlap = ionPair ? Math.max(rest + 1.8 * solventFraction - distance, 0) * 28 * solventFraction : 0;
		const dispersion = apolar ? 0.85 * (rest / Math.max(rest, distance)) ** 6 : 0;
		const expansion = core + shellOverlap - dispersion;
		a.force.addScaledVector(axis, -expansion);
		b.force.addScaledVector(axis, expansion);

		if (a.species.id === 'water' && b.species.charge) {
			this.#hydrate(a, b, axis, distance, dt);
			return;
		}
		if (b.species.id === 'water' && a.species.charge) {
			this.#hydrate(b, a, axis.negate(), distance, dt);
			return;
		}

		const screen = ionPair ? 1 - 0.84 * solventFraction : 1;
		const taper = Math.min(1, (cutoff - distance) * 1.6);
		const strength = 5.5 * screen * taper;
		for (const [i, siteA] of a.species.sites.entries()) {
			if (!siteA.charge) continue;
			for (const [j, siteB] of b.species.sites.entries()) {
				if (!siteB.charge) continue;
				const force = this.#force.subVectors(b.sites[j], a.sites[i]);
				force.multiplyScalar(strength * chargeForce(force.lengthSq(), siteA.charge * siteB.charge));
				a.force.add(force);
				a.torque.add(this.#arm.subVectors(a.sites[i], a.center).cross(force));
				b.force.sub(force);
				b.torque.sub(this.#arm.subVectors(b.sites[j], b.center).cross(force));
			}
		}
	}

	#polarize(water: Body, argon: Body, axis: Vector3, distance: number) {
		const dipole = this.#arm.copy(water.species.dipole).applyQuaternion(water.orientation).normalize();
		const alignment = dipole.dot(axis);
		const ratio = inductionDistance / Math.max(distance, 1.3);
		const taper = Math.min(1, (cutoff - distance) * 1.6);
		// Dipole-induced attraction falls as r⁻⁷, with a short-range repulsion.
		const force = Math.max(-12, 2.8 * (1 + 3 * alignment ** 2) * ratio ** 7 * (1 - ratio ** 6)) * taper;
		water.force.addScaledVector(axis, force);
		argon.force.addScaledVector(axis, -force);
		water.torque.addScaledVector(dipole.cross(axis), 0.8 * alignment * Math.min(1, ratio ** 6) * taper);
	}

	#ionFacingSite(water: Body, ion: Body) {
		if (ion.species.charge > 0) return water.sites[0];
		return water.sites[1].distanceToSquared(ion.center) <= water.sites[2].distanceToSquared(ion.center)
			? water.sites[1] : water.sites[2];
	}

	#waterFacingDirection(water: Body, ion: Body, site: Vector3) {
		return ion.species.charge > 0
			? this.#arm.copy(water.species.dipole).applyQuaternion(water.orientation).normalize()
			: this.#arm.subVectors(site, water.center).normalize();
	}

	#hydrate(water: Body, ion: Body, axis: Vector3, distance: number, dt: number) {
		// A radial well and orientation torque approximate the first hydration shell.
		const rest = waterIonDistance(ion.species);
		const influence = Math.min(1, (cutoff - distance) / (cutoff - rest));
		const speed = this.#force.subVectors(ion.velocity, water.velocity).dot(axis);
		const radial = (6.0 * (distance - rest) + 0.8 * speed) * influence;
		water.force.addScaledVector(axis, radial);
		ion.force.addScaledVector(axis, -radial);
		const facing = this.#waterFacingDirection(water, ion, this.#ionFacingSite(water, ion));
		const alignment = facing.dot(axis);
		water.torque.addScaledVector(facing.cross(axis), (ion.species.charge > 0 ? 8 : 6) * influence);
		water.hydrationInfluence = Math.max(water.hydrationInfluence, influence);
		if (ion.inCrystal) {
			const contact = influence * Math.max(0, alignment);
			ion.exposure += 0.2 * dt * contact;
			ion.solventPull.addScaledVector(axis, -contact);
		}
	}

	#observe(updateWaterBridges = true) {
		this.#links = [];
		for (const body of this.#bodies) body.dipole.copy(body.species.dipole).applyQuaternion(body.orientation);
		if (this.#usesWaterInteractions) {
			if (updateWaterBridges) this.#updateWaterBridges();
			this.#observeWater();
		}
		switch (this.#experiment) {
			case 'dipole':
				this.#observePermanent();
				break;
			case 'induced':
				this.#observeInduced();
				break;
			case 'dispersion':
				this.#observeLondon();
				break;
		}
	}

	#updateWaterBridges() {
		const molecules = this.#bodies.filter(body => body.species.id === 'water');
		const acceptorDirections = molecules.map(body => acceptorAxes.map(axis => axis.clone().applyQuaternion(body.orientation)));
		const candidates: (WaterBridge & { score: number })[] = [];
		for (const donor of molecules) {
			for (const hydrogen of [1, 2]) {
				const forward = this.#arm.subVectors(donor.sites[hydrogen], donor.center).normalize();
				const previous = this.#waterBridges.get(2 * donor.id + hydrogen - 1);
				for (const [index, acceptor] of molecules.entries()) {
					if (acceptor === donor) continue;
					const axis = this.#direction.subVectors(acceptor.center, donor.center);
					const distance = axis.length();
					if (distance < 1.55 || distance > 2.65) continue;
					axis.divideScalar(distance);
					const donorAlignment = forward.dot(axis);
					for (const [acceptorSite, direction] of acceptorDirections[index].entries()) {
						const continuing = previous?.acceptor === acceptor && previous.acceptorSite === acceptorSite;
						const acceptorAlignment = -direction.dot(axis);
						if (distance > (continuing ? 2.65 : 2.42)
							|| donorAlignment < (continuing ? 0.75 : 0.88)
							|| acceptorAlignment < (continuing ? 0.44 : 0.66)) continue;
						const score = donorAlignment + acceptorAlignment
							- Math.abs(distance - hydrogenBondDistance) + (continuing ? 0.55 : 0);
						candidates.push({ donor, acceptor, hydrogen, acceptorSite, score });
					}
				}
			}
		}

		// Each H donates once and each of the two acceptor directions is occupied at most once.
		const occupiedAcceptors = new Set<number>();
		const paired = new Set<string>();
		this.#waterBridges.clear();
		for (const bridge of candidates.sort((a, b) => b.score - a.score)) {
			const donor = 2 * bridge.donor.id + bridge.hydrogen - 1;
			const acceptor = 2 * bridge.acceptor.id + bridge.acceptorSite;
			const pair = [bridge.donor.id, bridge.acceptor.id].sort((a, b) => a - b).join(':');
			if (this.#waterBridges.has(donor) || occupiedAcceptors.has(acceptor) || paired.has(pair)) continue;
			this.#waterBridges.set(donor, bridge);
			occupiedAcceptors.add(acceptor);
			paired.add(pair);
		}
	}

	#pullWaterBridge({ donor, acceptor, hydrogen, acceptorSite }: WaterBridge) {
		const axis = this.#direction.subVectors(acceptor.center, donor.center);
		const distance = axis.length();
		axis.divideScalar(distance);
		const stretch = distance - hydrogenBondDistance;
		const speed = this.#force.subVectors(acceptor.velocity, donor.velocity).dot(axis);
		const force = 11 * stretch + 1.45 * speed;
		donor.force.addScaledVector(axis, force);
		acceptor.force.addScaledVector(axis, -force);
		const forward = this.#arm.subVectors(donor.sites[hydrogen], donor.center).normalize();
		donor.torque.addScaledVector(forward.cross(axis), 2.6);
		const lonePair = this.#arm.copy(acceptorAxes[acceptorSite]).applyQuaternion(acceptor.orientation);
		acceptor.torque.addScaledVector(lonePair.cross(axis), -2.1);
	}

	#observeWater() {
		for (const { donor, hydrogen, acceptor } of this.#waterBridges.values()) {
			this.#link('hydrogen', donor.sites[hydrogen], acceptor.sites[0]);
		}
		const ions = this.#bodies.filter(body => body.species.charge);
		if (!ions.length) return;
		const waters = this.#bodies.filter(body => body.species.id === 'water');
		const candidates: { water: Body; ion: Body; site: Vector3; score: number }[] = [];
		for (const water of waters) {
			for (const ion of ions) {
				const inward = this.#direction.subVectors(ion.center, water.center);
				const distance = inward.length();
				const offset = Math.abs(distance - waterIonDistance(ion.species));
				if (offset > 0.4) continue;
				const site = this.#ionFacingSite(water, ion);
				const alignment = this.#waterFacingDirection(water, ion, site).dot(inward.divideScalar(distance));
				if (alignment < (ion.species.charge > 0 ? 0.56 : 0.7)) continue;
				candidates.push({ water, ion, site, score: offset - 0.35 * alignment });
			}
		}
		const assigned = new Set<Body>();
		const counts = new Map<Body, number>();
		for (const { water, ion, site } of candidates.sort((a, b) => a.score - b.score)) {
			const count = counts.get(ion) ?? 0;
			if (assigned.has(water) || count >= displayedContactsPerIon) continue;
			assigned.add(water);
			counts.set(ion, count + 1);
			this.#link('hydration', site, ion.center);
		}
	}

	#observePermanent() {
		const molecules = this.#bodies.filter(body => body.species.id === 'hcl');
		for (const a of molecules) {
			const positive = a.sites[0];
			let closest = 1.9 ** 2;
			let negative: Vector3 | undefined;
			for (const b of molecules) {
				if (a === b) continue;
				const distance = positive.distanceToSquared(b.sites[1]);
				if (distance < closest && distance < a.sites[1].distanceToSquared(b.sites[1])
					&& distance < positive.distanceToSquared(b.sites[0])) {
					closest = distance;
					negative = b.sites[1];
				}
			}
			if (negative) this.#link('dipole', positive, negative);
		}
	}

	#observeInduced() {
		const molecules = this.#bodies.filter(body => body.species.id === 'water');
		for (const argon of this.#bodies) {
			if (argon.species.id !== 'argon') continue;
			const source = this.#nearest(argon, molecules, cutoff);
			if (!source) continue;
			const distance = this.#induce(source, argon);
			if (distance < 2.85 && argon.dipole.lengthSq() > 0.0036) this.#link('induced', source.center, argon.center);
		}
	}

	#observeLondon() {
		const particles = this.#bodies.filter(body => isApolar(body.species));
		const unpaired = new Set(particles);
		for (const a of particles) {
			if (!unpaired.delete(a)) continue;
			const t = this.#time * 3 + a.phase;
			a.dipole.set(Math.sin(t), Math.cos(t * 0.79 + a.phase), Math.sin(t * 1.43 + 0.6))
				.multiplyScalar(0.35 + 0.12 * Math.sin(t * 1.6));
			const b = this.#nearest(a, unpaired, 2.7);
			if (!b) continue;
			unpaired.delete(b);
			this.#induce(a, b);
			if (b.dipole.lengthSq() > 0.018) this.#link('dispersion', a.center, b.center);
		}
	}

	#induce(source: Body, target: Body) {
		const direction = this.#direction.subVectors(target.center, source.center);
		const distance = direction.length();
		direction.divideScalar(Math.max(distance, 1e-6));
		target.dipole.copy(direction).multiplyScalar(3 * source.dipole.dot(direction)).sub(source.dipole)
			.multiplyScalar(2.8 / (1 + distance ** 3)).clampLength(0, 0.65);
		return distance;
	}

	#nearest(body: Body, candidates: Iterable<Body>, range: number) {
		let distance = range ** 2;
		let nearest: Body | undefined;
		for (const other of candidates) {
			const separation = body.center.distanceToSquared(other.center);
			if (other !== body && separation < distance) {
				distance = separation;
				nearest = other;
			}
		}
		return nearest;
	}

	#link(kind: InteractionKind, from: Vector3, to: Vector3) {
		this.#links.push({ kind, from, to });
	}
}
