import { LewisSpecimen } from './lewis-specimen.js';
import { type LewisElementNumber } from '../atom/bonding.js';

export type LewisAtom = Readonly<{
	id: number;
	specimen: LewisSpecimen;
	origins: readonly number[];
	sites: readonly (readonly number[])[];
}>;

export type Bond = Readonly<{ a: number; b: number; order: number; ports?: readonly [number, number]; donors: readonly (number | null)[]; origins: readonly (readonly number[])[] }>;
export type BondResult = { ok: true } | { ok: false; reason: string };
export type ReserveElectron = Readonly<{ origin: number; index: number }>;

function atomWithSites(id: number, specimen: LewisSpecimen, sites: number[][]): LewisAtom {
	return Object.freeze({
		id, specimen,
		origins: Object.freeze(sites.flat()),
		sites: Object.freeze(sites.map(site => Object.freeze(site)))
	});
}

function placeElectron(sites: number[][], origin: number, preferred?: number) {
	const site = preferred !== undefined && sites[preferred].length < 2
		? sites[preferred]
		: sites.find(site => !site.length) ?? sites.find(site => site.length < 2);
	site?.push(origin);
}

function takeOrigin(reserve: number[], origin: number) {
	const index = reserve.indexOf(origin);
	return index < 0 ? undefined : reserve.splice(index, 1)[0];
}

export class LewisBoard {
	#atoms: LewisAtom[] = [];
	#nextId = 1;
	#bonds: Bond[];
	#reserve: number[] | undefined;

	constructor(atoms: readonly LewisAtom[] = [], bonds: readonly Bond[] = [], reserve?: readonly number[]) {
		this.#atoms = [...atoms];
		this.#bonds = [...bonds];
		this.#reserve = reserve && [...reserve];
		this.#nextId = atoms.reduce((next, atom) => Math.max(next, atom.id + 1), 1);
	}

	removeAtoms(ids: ReadonlySet<number>) {
		if (!this.#reserve) {
			for (const bond of this.#bonds.filter(bond => ids.has(bond.a) || ids.has(bond.b))) {
				this.setBond(bond.a, bond.b, 0);
			}
			this.#atoms = this.#atoms.filter(atom => !ids.has(atom.id));
			return;
		}
		const reserve = this.#reserve;
		const kept = (origin: number) => !ids.has(origin);
		this.#bonds = this.#bonds.flatMap(bond => {
			const origins: Bond['origins'][number][] = [];
			const donors: Bond['donors'][number][] = [];
			bond.origins.forEach((pair, index) => {
				if (!ids.has(bond.a) && !ids.has(bond.b) && pair.every(kept)) {
					origins.push(pair);
					donors.push(bond.donors[index]);
				} else reserve.push(...pair);
			});
			return origins.length ? [Object.freeze({ ...bond, order: origins.length, origins: Object.freeze(origins), donors: Object.freeze(donors) })] : [];
		});
		this.#atoms = this.#atoms.flatMap(atom => {
			if (ids.has(atom.id)) {
				reserve.push(...atom.origins);
				return [];
			}
			const sites = atom.sites.map(site => site.filter(kept));
			const pairs = this.#bonds.reduce((count, bond) => count + (bond.a === atom.id || bond.b === atom.id ? bond.order : 0), 0);
			return [this.#withSites(atom, sites, pairs)];
		});
		this.#reserve = this.#atoms.length ? reserve.filter(kept) : [];
	}

	get atoms(): readonly LewisAtom[] {
		return this.#atoms.slice();
	}

	addAtom(atomicNumber: LewisElementNumber, electrons?: number): LewisAtom {
		const specimen = new LewisSpecimen(atomicNumber, electrons, 0, this.#reserve !== undefined);
		const id = this.#nextId++;
		const sites: number[][] = [[], [], [], []];
		for (let index = 0; index < specimen.freeElectrons; index++) {
			if (this.#reserve) this.#reserve.push(id);
			else placeElectron(sites, id, atomicNumber <= 2 ? 0 : undefined);
		}
		const atom = atomWithSites(id, this.#reserve ? new LewisSpecimen(atomicNumber, 0, 0, true) : specimen, sites);
		this.#atoms.push(atom);
		return atom;
	}

	get reserve(): readonly number[] | undefined { return this.#reserve?.slice(); }

	#withSites(atom: LewisAtom, sites: number[][], pairs = atom.specimen.sharedPairs) {
		return atomWithSites(atom.id,
			new LewisSpecimen(atom.specimen.element.atomicNumber, sites.flat().length, pairs, atom.specimen.expanded), sites);
	}

	#takeElectrons(preferred: readonly number[], selected: readonly number[], nearby: readonly number[]) {
		const remaining = [...this.#reserve!];
		const matches = (selected.length ? selected : preferred).map(origin => takeOrigin(remaining, origin));
		const origins: number[] = [];
		for (const origin of matches) {
			if (origin !== undefined) origins.push(origin);
			else {
				if (selected.length) return;
				const index = remaining.findIndex(candidate => nearby.includes(candidate));
				origins.push(remaining.splice(index < 0 ? 0 : index, 1)[0]);
			}
		}
		this.#reserve = remaining;
		return origins;
	}

	setCharge(charge: number): BondResult {
		if (!this.#reserve || !Number.isSafeInteger(charge)) return { ok: false, reason: 'Escribe una carga total entera.' };
		const delta = this.charge - charge;
		if (-delta > this.#reserve.length) {
			return { ok: false, reason: 'Devuelve electrones a la reserva antes de retirarlos de la mesa.' };
		}
		const error = delta > 0 && this.#additionError(delta);
		if (error) return { ok: false, reason: error };
		for (let count = 0; count < -delta; count++) {
			if (takeOrigin(this.#reserve, 0) === undefined) this.#reserve.shift();
		}
		for (let count = 0; count < delta; count++) this.#reserve.push(0);
		return { ok: true };
	}

	#additionError(count: number) {
		const capacity = this.#atoms.reduce((total, { specimen }) => total +
			(specimen.element.modeled ? specimen.element.symbol === 'Na' ? 1 : specimen.capacity : 0), 0);
		return this.valenceElectrons + count > capacity ? 'La carga requiere más electrones de los que caben en estas piezas.' : '';
	}

	removeReserveElectrons(electrons: readonly ReserveElectron[]): BondResult {
		const reserve = this.#reserve;
		if (!reserve || !electrons.length) return { ok: false, reason: 'Selecciona los electrones de la reserva que quieres quitar.' };
		const removed = new Set<number>();
		for (const { origin, index } of electrons) {
			const positions = [...reserve.keys()].filter(position => reserve[position] === origin);
			const position = positions[index];
			if (position === undefined || removed.has(position)) return { ok: false, reason: 'Alguno de esos electrones ya no está disponible.' };
			removed.add(position);
		}
		this.#reserve = reserve.filter((_, position) => !removed.has(position));
		return { ok: true };
	}

	adjustAtomElectrons(id: number, delta: -1 | 1): BondResult {
		const index = this.#atoms.findIndex(atom => atom.id === id);
		const atom = this.#atoms[index];
		if (!atom?.specimen.element.modeled) return { ok: false, reason: 'Elige un átomo con valencia representada en la mesa.' };
		const reserve = this.#reserve;
		if (delta === -1 && !atom.origins.length) {
			return reserve && takeOrigin(reserve, id) !== undefined ? { ok: true }
				: { ok: false, reason: 'Este átomo no tiene electrones libres ni de su color en la reserva.' };
		}
		const error = atom.specimen.limitError(atom.specimen.freeElectrons + delta)
			|| (delta === 1 && reserve ? this.#additionError(1) : '');
		if (error) return { ok: false, reason: error };
		const sites = atom.sites.map(site => [...site]);
		if (delta === 1) {
			const single = sites.findIndex(site => site.length === 1);
			placeElectron(sites, reserve ? 0 : id, single >= 0 ? single : undefined);
		} else {
			const extra = sites.findLast(site => site.includes(0));
			if (extra) extra.splice(extra.lastIndexOf(0), 1);
			else sites.findLast(site => site.length)!.pop();
		}
		this.#atoms[index] = this.#withSites(atom, sites);
		return { ok: true };
	}

	allocate(id: number, side: number, delta: number, selected: readonly number[] = []): BondResult {
		const index = this.#atoms.findIndex(atom => atom.id === id);
		const atom = this.#atoms[index];
		if (!this.#reserve || !atom?.sites[side] || !Number.isInteger(delta) || Math.abs(delta) > 2 || !delta) {
			return { ok: false, reason: 'Elige un lado del átomo.' };
		}
		const sites = atom.sites.map(site => [...site]);
		const site = sites[side];
		if (delta > this.#reserve.length) return { ok: false, reason: 'Faltan electrones en la reserva. Devuelve puntos o reduce un enlace.' };
		if (site.length + delta > 2) return { ok: false, reason: 'En este lado caben dos puntos. Elige otro lado.' };
		if (site.length + delta < 0) return { ok: false, reason: 'Elige un lado con puntos para devolver.' };
		const error = atom.specimen.limitError(atom.specimen.freeElectrons + delta);
		if (error) return { ok: false, reason: error };
		if (delta < 0) this.#reserve.push(...site.splice(delta));
		else {
			if (selected.length && selected.length !== delta) return { ok: false, reason: 'Elige en la reserva la cantidad de electrones que vas a colocar.' };
			const neighbors = this.#bonds.flatMap(({ a, b }) => a === id ? [b] : b === id ? [a] : []);
			const origins = this.#takeElectrons(Array<number>(delta).fill(id), selected, neighbors);
			if (!origins) return { ok: false, reason: 'Alguno de los electrones elegidos ya no está disponible.' };
			site.push(...origins);
		}
		this.#atoms[index] = this.#withSites(atom, sites);
		return { ok: true };
	}

	reserveForCopy(ids: ReadonlySet<number>): number[] {
		if (ids.size === this.#atoms.length) return [...(this.#reserve ?? [])];
		return [
			...(this.#reserve ?? []),
			...this.#atoms.filter(atom => !ids.has(atom.id)).flatMap(atom => atom.origins),
			...this.#bonds.filter(bond => !ids.has(bond.a) || !ids.has(bond.b)).flatMap(bond => bond.origins.flat())
		].filter(origin => ids.has(origin));
	}

	moveElectronSite(id: number, from: number, to: number) {
		const index = this.#atoms.findIndex(atom => atom.id === id);
		const atom = this.#atoms[index];
		if (!atom?.sites[from]?.length || !atom.sites[to] || from === to) return false;
		const sites = atom.sites.map(site => [...site]);
		if (sites[from].length === 1 && sites[to].length === 1) {
			sites[to].push(...sites[from].splice(0));
		} else {
			[sites[from], sites[to]] = [sites[to], sites[from]];
		}
		this.#atoms[index] = atomWithSites(id, atom.specimen, sites);
		return true;
	}

	editElectrons(id: number, electrons: number) {
		const index = this.#atoms.findIndex(atom => atom.id === id);
		const atom = this.#atoms[index];
		if (!atom) return;
		const { specimen } = atom;
		const sites = atom.sites.map(site => [...site]);
		for (let count = specimen.freeElectrons; count < electrons; count++) {
			placeElectron(sites, id, specimen.element.atomicNumber <= 2 ? 0 : undefined);
		}
		for (let count = electrons; count < specimen.freeElectrons; count++) {
			sites.findLast(site => site.length)?.pop();
		}
		this.#atoms[index] = this.#withSites(atom, sites);
	}

	transferElectron(from: number, to: number, ports: readonly [number, number]): BondResult {
		const fromIndex = this.#atoms.findIndex(atom => atom.id === from);
		const toIndex = this.#atoms.findIndex(atom => atom.id === to);
		const donor = this.#atoms[fromIndex];
		const receiver = this.#atoms[toIndex];
		if (!donor || !receiver || from === to) return { ok: false, reason: 'Selecciona dos átomos distintos.' };
		const donorError = donor.specimen.limitError(donor.specimen.freeElectrons - 1);
		if (donorError) return { ok: false, reason: donor.specimen.element.symbol + ' · ' + donorError };
		const receiverError = receiver.specimen.limitError(receiver.specimen.freeElectrons + 1);
		if (receiverError) return { ok: false, reason: receiver.specimen.element.symbol + ' · ' + receiverError };
		const donorSites = donor.sites.map(site => [...site]);
		const receiverSites = receiver.sites.map(site => [...site]);
		const origin = donorSites[ports[0]]?.pop();
		if (origin === undefined) return { ok: false, reason: 'El lado de origen necesita un electrón libre.' };
		if (!receiverSites[ports[1]] || receiverSites[ports[1]].length === 2) {
			return { ok: false, reason: 'Deja un espacio libre en el lado receptor.' };
		}
		receiverSites[ports[1]].push(origin);
		this.#atoms[fromIndex] = this.#withSites(donor, donorSites);
		this.#atoms[toIndex] = this.#withSites(receiver, receiverSites);
		return { ok: true };
	}

	get bonds(): readonly Bond[] { return this.#bonds.slice(); }

	setBond(first: number, second: number, order: number, donate = false, ports?: readonly [number, number],
		selected: readonly number[] = []): BondResult {
		if (first === second) return { ok: false, reason: 'Elige dos átomos distintos.' };
		if (!Number.isInteger(order) || order < 0 || order > 3) return { ok: false, reason: 'El orden máximo es triple.' };
		const a = Math.min(first, second), b = Math.max(first, second);
		const previous = this.#bonds.find(bond => bond.a === a && bond.b === b);
		const delta = order - (previous?.order ?? 0);
		if (!delta) return { ok: true };
		if (this.#reserve && !donate) return this.#allocateBond(a, b, order, delta, selected, previous);
		const donors = previous?.donors.slice(0, order) ?? [];
		if (donate && delta !== 1) return { ok: false, reason: 'Dona un par por vez.' };
		for (let i = 0; i < delta; i++) donors.push(donate ? first : null);
		const changed = delta < 0 ? previous!.donors.slice(order) : donors.slice(previous?.order ?? 0);
		const pairOrigins = previous?.origins.slice(0, order) ?? [];
		const contributions = new Map<number, readonly number[]>();
		const replacements = new Map<number, LewisAtom>();
		for (const id of [a, b]) {
			const atom = this.#atoms.find(item => item.id === id);
			if (!atom) return { ok: false, reason: 'Selecciona dos átomos de la mesa.' };
			const { specimen } = atom;
			const number = specimen.element.atomicNumber;
			if (!specimen.element.modeled) return { ok: false, reason: 'Este elemento aún no tiene reglas de enlace en el taller.' };
			if (number === 11) return { ok: false, reason: 'El sodio se explora con la herramienta iónica.' };
			const capacity = specimen.capacity;
			// A shared pair returns one electron to each end. A donated pair returns both to its donor.
			const contribution = changed.reduce<number>((sum, donor) =>
				sum + (donor === null ? 1 : donor === id ? 2 : 0), 0);
			const free = specimen.freeElectrons - Math.sign(delta) * contribution;
			const sharedPairs = specimen.sharedPairs + delta;
			if (free + 2 * sharedPairs > capacity) {
				return { ok: false, reason: specimen.element.symbol + ' superaría su límite de ' + capacity + ' electrones. Elige otro extremo o reduce el orden.' };
			}
			if (free < 0) return { ok: false, reason: specimen.element.symbol + ' necesita más puntos libres para compartir.' };
			const sites = atom.sites.map(site => [...site]);
			const contributed: number[] = [];
			if (delta > 0 && contribution) {
				const requested = ports?.[id === first ? 0 : 1];
				if (donate || requested !== undefined) {
					const site = requested === undefined ? sites.find(site => site.length >= contribution) : sites[requested];
					if (!site || site.length < contribution) {
						return { ok: false, reason: specimen.element.symbol + (donate
							? ' necesita un par libre en el lado donante.'
							: ' necesita un electrón libre en el lado que toca el enlace.') };
					}
					contributed.push(...site.splice(-contribution));
				} else {
					for (let index = 0; index < contribution; index++) {
						const site = sites.findLast(site => site.length === 1) ?? sites.findLast(site => site.length)!;
						contributed.push(site.pop()!);
					}
				}
			}
			contributions.set(id, contributed);
			if (delta < 0 && previous) {
				const preferred = previous.ports?.[id === a ? 0 : 1];
				changed.forEach((donor, index) => {
					const pair = previous.origins[order + index];
					if (donor === id) pair.forEach(origin => placeElectron(sites, origin, preferred));
					else if (donor === null) placeElectron(sites, pair[id === a ? 0 : 1], preferred);
				});
			}
			replacements.set(id, this.#withSites(atom, sites, sharedPairs));
		}
		this.#atoms = this.#atoms.map(atom => replacements.get(atom.id) ?? atom);
		this.#bonds = this.#bonds.filter(bond => bond !== previous);
		for (let index = 0; index < delta; index++) {
			const pair = donate ? contributions.get(first)! : [contributions.get(a)![index], contributions.get(b)![index]];
			pairOrigins.push(Object.freeze(pair));
		}
		if (order) this.#bonds.push(Object.freeze({ a, b, order, ports: previous?.ports ?? (ports && (first === a ? ports : [ports[1], ports[0]] as const)), donors: Object.freeze(donors), origins: Object.freeze(pairOrigins) }));
		return { ok: true };
	}

	#allocateBond(a: number, b: number, order: number, delta: number, selected: readonly number[], previous?: Bond): BondResult {
		const ends = this.#atoms.filter(atom => atom.id === a || atom.id === b);
		if (ends.length !== 2) return { ok: false, reason: 'Selecciona dos átomos de la mesa.' };
		for (const { specimen } of ends) {
			const { symbol, modeled } = specimen.element;
			if (!modeled) return { ok: false, reason: 'Este elemento aún no tiene reglas de enlace en el taller.' };
			if (symbol === 'Na') return { ok: false, reason: 'Para formar Na⁺, asigna su electrón de valencia al otro átomo con Puntos libres.' };
			if (specimen.shellElectrons + 2 * delta > specimen.capacity) {
				return { ok: false, reason: symbol + ' admite hasta ' + specimen.capacity + ' electrones. Devuelve puntos o reduce un enlace.' };
			}
		}
		const origins = previous?.origins.slice(0, order) ?? [];
		const donors = previous?.donors.slice(0, order) ?? [];
		if (delta > 0) {
			if (selected.length && selected.length !== 2 * delta) return { ok: false, reason: 'Elige dos electrones de la reserva por cada par que quieras enlazar.' };
			if (2 * delta > this.#reserve!.length) return { ok: false, reason: 'Se necesitan dos electrones de la reserva por enlace. Devuelve puntos si ya los repartiste.' };
			const preferred = Array.from({ length: delta }, () => [a, b]).flat();
			const taken = this.#takeElectrons(preferred, selected, [a, b]);
			if (!taken) return { ok: false, reason: 'Alguno de los electrones elegidos ya no está disponible.' };
			for (let index = 0; index < taken.length; index += 2) {
				origins.push(Object.freeze(taken.slice(index, index + 2)));
				donors.push(null);
			}
		} else {
			this.#reserve!.push(...previous!.origins.slice(order).flat());
		}
		this.#atoms = this.#atoms.map(atom => atom.id === a || atom.id === b
			? this.#withSites(atom, atom.sites.map(site => [...site]), atom.specimen.sharedPairs + delta) : atom);
		this.#bonds = this.#bonds.filter(bond => bond !== previous);
		if (order) this.#bonds.push(Object.freeze({ a, b, order, donors: Object.freeze(donors), origins: Object.freeze(origins) }));
		return { ok: true };
	}

	speciesAt(id: number) {
		const members = new Set([id]);
		for (const current of members) {
			for (const { a, b } of this.#bonds) {
				if (a === current) members.add(b);
				if (b === current) members.add(a);
			}
		}
		return this.#composition(members);
	}

	get composition() { return this.#composition(new Set(this.#atoms.map(atom => atom.id))); }

	#composition(members: ReadonlySet<number>) {
		const counts = new Map<string, number>();
		let charge = 0;
		for (const { id, specimen } of this.#atoms) {
			if (!members.has(id)) continue;
			const symbol = specimen.element.symbol;
			counts.set(symbol, (counts.get(symbol) ?? 0) + 1);
			charge += specimen.charge;
		}
		const preferred = ['Na', 'C', 'N', 'H', 'P', 'S', 'O', 'F', 'Cl'];
		const symbols = [...preferred.filter(symbol => counts.has(symbol)), ...[...counts.keys()].filter(symbol => !preferred.includes(symbol)).sort()];
		const formula = symbols.map(symbol => {
			const count = counts.get(symbol)!;
			const suffix = count === 1 ? '' : String(count).replace(/\d/g, digit => '₀₁₂₃₄₅₆₇₈₉'[Number(digit)]);
			return symbol + suffix;
		}).join('');
		return { formula, charge };
	}

	get valenceElectrons() {
		return this.#atoms.reduce((total, atom) => total + atom.specimen.freeElectrons + atom.specimen.sharedPairs, this.#reserve?.length ?? 0);
	}

	get charge() {
		const neutralElectrons = this.#atoms.reduce((sum, atom) => sum + atom.specimen.element.valenceElectrons, 0);
		return neutralElectrons - this.valenceElectrons;
	}
}
