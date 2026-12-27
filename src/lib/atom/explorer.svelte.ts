import { orbitalLetters, periodicCatalog, type Orbital } from './elements.js';
import { isotopeStatus } from './isotope-status.js';
import { orbitalFamilies } from './orbital-colors.js';

const spinMarks = ['', '↑', '↑↓'];
const spinLabels = ['vacío', 'un electrón, espín arriba', 'dos electrones, espines opuestos'];
const fillingOrder = [...periodicCatalog[0].subshells].sort((a, b) => (a.n + a.l) - (b.n + b.l) || a.n - b.n);
const fillingRanks = new Map(fillingOrder.map((group, index) => [group.name, index + 1]));
const diagonalStops = new Set(fillingOrder.filter(group =>
	fillingOrder.some(next => next.n === group.n + 1 && next.l === group.l - 1)
).map(group => group.name));

export class AtomExplorer {
	#atom: (typeof periodicCatalog)[number] = $state.raw()!;
	#hidden = $state.raw<ReadonlySet<string>>(new Set());
	readonly maxProtons = periodicCatalog.length;
	readonly maxMass = 400;
	readonly orbitalTypes = [...orbitalLetters];
	#editError = $state<{ field: string; message: string } | null>(null);
	readonly #isotopeStatus = $derived(isotopeStatus(this.#atom));
	readonly #visibleOrbitals = $derived(this.#atom.occupiedOrbitals.filter(orbital => !this.#hidden.has(orbital.key)));

	constructor(atom = periodicCatalog[0]) {
		this.#atom = atom;
	}

	get atom() { return this.#atom; }
	get editError() { return this.#editError; }
	get feedback() {
		return this.#editError ? { tone: 'error' as const, message: this.#editError.message } : this.#isotopeStatus;
	}

	get protons() { return this.#atom.protons; }
	set protons(value: number) {
		if (this.#validCount('Protones', value, 1, this.maxProtons)) this.select(value);
	}

	get mass() { return this.#atom.mass; }
	set mass(value: number) {
		if (this.#validCount('Número de masa', value, this.protons, this.maxMass)) {
			this.#atom = this.#atom.withComposition(value, this.#atom.charge);
		}
	}

	get neutrons() { return this.#atom.neutrons; }
	set neutrons(value: number) {
		if (this.#validCount('Neutrones', value, 0, this.maxMass - this.protons)) {
			this.#atom = this.#atom.withComposition(this.protons + value, this.#atom.charge);
		}
	}

	#validCount(field: string, value: number, min: number, max: number) {
		const valid = Number.isInteger(value) && value >= min && value <= max;
		this.#editError = valid ? null : { field, message: '«' + field + '» debe ser un número entero entre ' + min + ' y ' + max + '.' };
		return valid;
	}

	get charge() { return this.#atom.charge; }
	set charge(value: number) {
		const message = this.#atom.chargeIssue(value);
		this.#editError = message ? { field: 'Carga', message } : null;
		if (message || value === this.#atom.charge) return;
		this.#atom = this.#atom.withComposition(this.mass, value);
		this.#hidden = new Set();
	}

	#diagramMode = $state<'Möller' | 'Iguano'>('Möller');
	get diagramMode() { return this.#diagramMode; }
	set diagramMode(value: 'Möller' | 'Iguano') { this.#diagramMode = value; }

	get diagram() {
		const rows = Array.from({ length: 7 }, (_, index) => {
			const n = index + 1;
			return {
				n,
				cells: this.orbitalTypes.map((letter, l) => {
					const group = this.#atom.subshells.find(group => group.n === n && group.l === l);
					return group && {
						...group,
						color: orbitalFamilies[group.l].color,
						rank: fillingRanks.get(n + letter),
						nextDiagonal: diagonalStops.has(group.name),
						slots: group.orbitals.map(orbital => ({
							orbital,
							checked: orbital.electrons > 0 && !this.#hidden.has(orbital.key),
							spin: spinMarks[orbital.electrons],
							label: group.name + ' ' + orbital.label + ', ' + spinLabels[orbital.electrons]
						}))
					};
				})
			};
		});
		if (this.diagramMode === 'Möller') return rows;
		// Each Iguano row reads one filling diagonal from left to right.
		const diagonals = new Map<number, (typeof rows)[number]>();
		for (const row of rows) {
			for (const cell of row.cells) {
				if (!cell) continue;
				const diagonal = cell.n + cell.l;
				if (!diagonals.has(diagonal)) diagonals.set(diagonal, { n: diagonal, cells: [] });
				diagonals.get(diagonal)!.cells.push(cell);
			}
		}
		return [...diagonals.values()].sort((a, b) => a.n - b.n);
	}

	get visibleOrbitals(): readonly Orbital[] { return this.#visibleOrbitals; }

	select(protons: number) {
		const atom = periodicCatalog[protons - 1];
		if (!atom) return;
		this.#editError = null;
		if (atom.protons === this.protons) return;
		const charge = atom.chargeIssue(this.charge) ? 0 : this.charge;
		this.#atom = atom.withComposition(atom.mass, charge);
		this.#hidden = new Set();
	}

	setOrbitalVisible(orbital: Orbital, visible: boolean) {
		if (!orbital.electrons) return;
		const hidden = new Set(this.#hidden);
		if (visible) hidden.delete(orbital.key);
		else hidden.add(orbital.key);
		this.#hidden = hidden;
	}
}
