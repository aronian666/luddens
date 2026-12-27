import type { LewisAtom, Bond } from './lewis-board.js';
import type { IonGroup } from './ion-group.js';

export type Reading = { recognized?: string; formula?: string; title: string; message: string; highlight: readonly number[] };

// Each introductory molecule has one center bonded to identical terminal atoms.
export const molecules = [
	{ name: 'Agua', formula: 'H₂O', center: 'O', end: 'H', count: 2, order: 1, charge: 0 },
	{ name: 'Dióxido de carbono', formula: 'CO₂', center: 'C', end: 'O', count: 2, order: 2, charge: 0 },
	{ name: 'Amoníaco', formula: 'NH₃', center: 'N', end: 'H', count: 3, order: 1, charge: 0 },
	{ name: 'Metano', formula: 'CH₄', center: 'C', end: 'H', count: 4, order: 1, charge: 0 },
	{ name: 'Hidrógeno molecular', formula: 'H₂', center: 'H', end: 'H', count: 1, order: 1, charge: 0 },
	{ name: 'Cloro molecular', formula: 'Cl₂', center: 'Cl', end: 'Cl', count: 1, order: 1, charge: 0 },
	{ name: 'Fluoruro de hidrógeno', formula: 'HF', center: 'F', end: 'H', count: 1, order: 1, charge: 0 },
	{ name: 'Oxígeno molecular', formula: 'O₂', center: 'O', end: 'O', count: 1, order: 2, charge: 0 },
	{ name: 'Nitrógeno molecular', formula: 'N₂', center: 'N', end: 'N', count: 1, order: 3, charge: 0 },
	{ name: 'Ion amonio', formula: '[NH₄]⁺', center: 'N', end: 'H', count: 4, order: 1, charge: 1 },
	{ name: 'Ion hidróxido', formula: '[OH]⁻', center: 'O', end: 'H', count: 1, order: 1, charge: -1 },
	{ name: 'Pentacloruro de fósforo', formula: 'PCl₅', center: 'P', end: 'Cl', count: 5, order: 1, charge: 0 },
	{ name: 'Hexafluoruro de azufre', formula: 'SF₆', center: 'S', end: 'F', count: 6, order: 1, charge: 0 }
] as const;

type LewisForm = Readonly<{
	// The first two entries index atoms. The third is the bond order.
	bonds: readonly (readonly [number, number, 1 | 2 | 3])[];
	formalCharges?: readonly number[];
}>;

type LewisStructure = LewisForm & Readonly<{
	formula: string;
	name: string;
	atoms: readonly number[];
	positions?: readonly (readonly [number, number])[];
	alternatives?: readonly LewisForm[];
	hint: string;
}>;

type LewisSpecies = LewisStructure & Readonly<{ charge: number }>;

const twoCenters = [[0, 0], [1, 0], [0, -1], [0, 1], [1, -1], [1, 1]] as const;
const shortChain = [[0, 0], [1, 0], [-1, 0], [1, -1]] as const;

export const neutralStructures = {
	hydrogenCyanide: {
		formula: 'HCN', name: 'Cianuro de hidrógeno', atoms: [6, 1, 7],
		bonds: [[0, 1, 1], [0, 2, 3]], hint: 'Pon el C entre el H y el N. El enlace triple une el C y el N.'
	},
	ethene: {
		formula: 'C₂H₄', name: 'Eteno', atoms: [6, 6, 1, 1, 1, 1],
		bonds: [[0, 1, 2], [0, 2, 1], [0, 3, 1], [1, 4, 1], [1, 5, 1]],
		positions: twoCenters,
		hint: 'Une los dos C con un enlace doble y coloca dos H en cada C.'
	},
	ethyne: {
		formula: 'C₂H₂', name: 'Etino', atoms: [6, 6, 1, 1],
		bonds: [[0, 1, 3], [0, 2, 1], [1, 3, 1]], positions: shortChain,
		hint: 'Une los dos C con un enlace triple y coloca un H en cada extremo.'
	},
	hydrogenPeroxide: {
		formula: 'H₂O₂', name: 'Peróxido de hidrógeno', atoms: [8, 8, 1, 1],
		bonds: [[0, 1, 1], [0, 2, 1], [1, 3, 1]], positions: shortChain,
		hint: 'Une los dos O con un enlace sencillo y coloca un H en cada O.'
	},
	formaldehyde: {
		formula: 'CH₂O', name: 'Formaldehído', atoms: [6, 8, 1, 1],
		bonds: [[0, 1, 2], [0, 2, 1], [0, 3, 1]], hint: 'Enlaza al C con los dos H y forma un enlace doble entre el C y el O.'
	},
	methanol: {
		formula: 'CH₃OH', name: 'Metanol', atoms: [6, 8, 1, 1, 1, 1],
		bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1], [1, 5, 1]],
		hint: 'Une el C al O con un enlace sencillo. Coloca tres H alrededor del C y un H en el O.'
	},
	hydrazine: {
		formula: 'N₂H₄', name: 'Hidracina', atoms: [7, 7, 1, 1, 1, 1],
		bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [1, 4, 1], [1, 5, 1]], positions: twoCenters,
		hint: 'Une los dos N con un enlace sencillo y coloca dos H en cada N.'
	},
	phosgene: {
		formula: 'COCl₂', name: 'Fosgeno', atoms: [6, 8, 17, 17],
		bonds: [[0, 1, 2], [0, 2, 1], [0, 3, 1]], hint: 'Forma un enlace doble entre el C y el O. Une cada Cl al C con un enlace sencillo.'
	}
} as const satisfies Record<string, LewisStructure>;

const ionStructures = [
	{ formula: '[H₃O]⁺', name: 'Hidronio', atoms: [8, 1, 1, 1], bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1]],
		formalCharges: [1, 0, 0, 0], hint: 'Une el O a tres H con enlaces sencillos. Deja un par libre en el O⁺.' },
	{ formula: '[CN]⁻', name: 'Cianuro', atoms: [6, 7], bonds: [[0, 1, 3]],
		formalCharges: [-1, 0], hint: 'Forma un enlace triple entre C y N. Deja un par libre en cada extremo.' },
	{ formula: '[NO₂]⁻', name: 'Nitrito', atoms: [7, 8, 8], bonds: [[0, 1, 2], [0, 2, 1]],
		formalCharges: [0, 0, -1], hint: 'Coloca el N en el centro con un par libre. El doble enlace puede ir hacia cualquiera de los dos O.' },
	{ formula: '[CO₃]²⁻', name: 'Carbonato', atoms: [6, 8, 8, 8], bonds: [[0, 1, 2], [0, 2, 1], [0, 3, 1]],
		formalCharges: [0, 0, -1, -1], hint: 'Une el C a un O con doble enlace y a los otros dos con enlaces sencillos. Completa los octetos.' },
	{ formula: '[NO₃]⁻', name: 'Nitrato', atoms: [7, 8, 8, 8], bonds: [[0, 1, 2], [0, 2, 1], [0, 3, 1]],
		formalCharges: [1, 0, -1, -1], hint: 'Une el N⁺ a un O con doble enlace y a los otros dos con enlaces sencillos. Completa los octetos.' },
	{ formula: '[CH₃]⁻', name: 'Anión metilo (carbanión)', atoms: [6, 1, 1, 1], bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1]],
		formalCharges: [-1, 0, 0, 0], hint: 'Une el C a tres H con enlaces sencillos. Coloca un par libre en el C⁻.' },
	{ formula: '[CH₃]⁺', name: 'Catión metilo (carbocatión)', atoms: [6, 1, 1, 1], bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1]],
		formalCharges: [1, 0, 0, 0], hint: 'Une el C a tres H con enlaces sencillos. El C⁺ queda con seis electrones enlazados y cero pares libres.' },
	{ formula: '[O₂]²⁻', name: 'Peróxido', atoms: [8, 8], bonds: [[0, 1, 1]],
		formalCharges: [-1, -1], hint: 'Une los dos O con un enlace sencillo. Coloca tres pares libres en cada O.' },
	{ formula: '[HCO₃]⁻', name: 'Bicarbonato', atoms: [6, 8, 8, 8, 1], bonds: [[0, 1, 1], [0, 2, 2], [0, 3, 1], [1, 4, 1]],
		formalCharges: [0, 0, 0, -1, 0], positions: [[0, 0], [0, -1], [1, 0], [0, 1], [-1, -1]],
		hint: 'Enlaza el H a un O con enlace sencillo. El doble enlace del C va hacia uno de los otros dos O.' },
	{ formula: '[NH₂]⁻', name: 'Amiduro', atoms: [7, 1, 1], bonds: [[0, 1, 1], [0, 2, 1]],
		formalCharges: [-1, 0, 0], hint: 'Une el N a ambos H con enlaces sencillos. Coloca dos pares libres en el N⁻.' },
	{ formula: '[HCO₂]⁻', name: 'Formiato', atoms: [6, 8, 8, 1], bonds: [[0, 1, 2], [0, 2, 1], [0, 3, 1]],
		formalCharges: [0, 0, -1, 0], hint: 'Une el H directamente al C. Uno de los O se enlaza al C con doble enlace y el otro con enlace sencillo.' },
	{ formula: '[CH₃O]⁻', name: 'Metóxido', atoms: [6, 8, 1, 1, 1], bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]],
		formalCharges: [0, -1, 0, 0, 0], hint: 'Enlaza el C con los tres H y con el O. Coloca tres pares libres en el O⁻.' }
] as const satisfies readonly LewisStructure[];

export const molecularIons = ionStructures.map(structure => ({
	...structure, charge: structure.formalCharges.reduce<number>((total, charge) => total + charge, 0)
}));

const additionalResonanceSpecies = [
	{ formula: 'O₃', name: 'Ozono', charge: 0, atoms: [8, 8, 8],
		bonds: [[0, 1, 2], [0, 2, 1]], formalCharges: [1, 0, -1],
		hint: 'El O central comparte un enlace sencillo y uno doble. Completa los octetos y revisa las cargas formales.' },
	{ formula: '[CH₃COO]⁻', name: 'Acetato', charge: -1, atoms: [6, 8, 8, 6, 1, 1, 1],
		bonds: [[0, 1, 2], [0, 2, 1], [0, 3, 1], [3, 4, 1], [3, 5, 1], [3, 6, 1]], formalCharges: [0, 0, -1, 0, 0, 0, 0],
		positions: [[0, 0], [0, -1], [0, 1], [-1, 0], [-2, 0], [-1, -1], [-1, 1]],
		hint: 'Une los dos C. Coloca los tres H en un C y los dos O en el otro. Uno de los enlaces C–O es doble.' },
	{ formula: 'N₂O', name: 'Óxido nitroso', charge: 0, atoms: [7, 7, 8],
		bonds: [[0, 1, 3], [0, 2, 1]], formalCharges: [1, 0, -1],
		alternatives: [
			{ bonds: [[0, 1, 2], [0, 2, 2]], formalCharges: [1, -1, 0] },
			{ bonds: [[0, 1, 1], [0, 2, 3]], formalCharges: [1, -2, 1] }
		],
		hint: 'Conecta N–N–O. Los órdenes de los dos enlaces deben sumar cuatro. Completa los octetos.' },
	{ formula: '[SCN]⁻', name: 'Tiocianato', charge: -1, atoms: [6, 16, 7],
		bonds: [[0, 1, 1], [0, 2, 3]], formalCharges: [0, -1, 0],
		alternatives: [
			{ bonds: [[0, 1, 2], [0, 2, 2]], formalCharges: [0, 0, -1] },
			{ bonds: [[0, 1, 3], [0, 2, 1]], formalCharges: [0, 1, -2] }
		],
		hint: 'Conecta S–C–N. Los órdenes de los dos enlaces deben sumar cuatro. Completa los octetos.' }
] as const satisfies readonly LewisSpecies[];

const resonanceIonFormulas = new Set(['[NO₂]⁻', '[CO₃]²⁻', '[NO₃]⁻', '[HCO₂]⁻']);
export const resonanceSpecies: readonly LewisSpecies[] = [
	...additionalResonanceSpecies,
	...molecularIons.filter(species => resonanceIonFormulas.has(species.formula))
];

const speciesKey = (atomicNumbers: readonly number[], charge: number) => [...atomicNumbers].sort((a, b) => a - b).join(',') + ':' + charge;
const structuresBySpecies = new Map<string, LewisSpecies>([
	...Object.values(neutralStructures).map(structure => [speciesKey(structure.atoms, 0), { ...structure, charge: 0 }] as const),
	...[...molecularIons, ...additionalResonanceSpecies].map(structure => [speciesKey(structure.atoms, structure.charge), structure] as const)
]);

export class LewisCatalog {
	static check(atoms: readonly LewisAtom[], bonds: readonly Bond[], groups: readonly IonGroup[]): Reading {
		const outside = { title: 'Fuera del catálogo', message: 'Puedes seguir explorando este dibujo. El catálogo aún no tiene un ejemplo para esta mesa.', highlight: [] };
		if (!atoms.length) return { title: 'Mesa vacía', message: 'Añade un átomo o abre un ejemplo de la guía.', highlight: [] };
		const group = groups.find(group => group.members.length === atoms.length);
		if (group) {
			const report = group.inspect(atoms);
			return { title: report.formula, message: report.message, highlight: group.members };
		}
		const symbols = atoms.map(atom => atom.specimen.element.symbol);
		if (atoms.length === 1) {
			const { specimen } = atoms[0];
			if (symbols[0] === 'Na' && specimen.charge === 1) return { title: 'Na⁺ · ion sodio', message: 'Perdió su electrón de valencia. Su símbolo de Lewis queda sin puntos.', highlight: [] };
			if (symbols[0] === 'Cl' && specimen.charge === -1) return { title: 'Cl⁻ · ion cloruro', message: 'Ganó un electrón y tiene ocho puntos de Lewis.', highlight: [] };
		}
		if (atoms.length === 2 && symbols.includes('Na') && symbols.includes('Cl')) {
			const ready = atoms.every(({ specimen }) => specimen.charge === (specimen.element.symbol === 'Na' ? 1 : -1));
			return { title: 'NaCl en construcción', message: ready ? 'Selecciona ambos iones con Agrupar iones y confirma el grupo.' : 'Para el ejemplo NaCl, prepara Na⁺ y Cl⁻. Desde Na y Cl neutros, transfiere un electrón del sodio al cloro.', highlight: atoms.map(atom => atom.id) };
		}
		const counts = [...symbols].sort().join(',');
		const charge = atoms.reduce((sum, atom) => sum + atom.specimen.charge, 0);
		const elements = atoms.map(atom => atom.specimen.element.atomicNumber);
		const structure = structuresBySpecies.get(speciesKey(elements, charge)) ?? structuresBySpecies.get(speciesKey(elements, 0));
		if (structure) return this.#checkStructure(structure, atoms, bonds);
		if (counts === 'H,N,O,O,O') return this.#checkNitricAcid(atoms, bonds);
		const target = molecules.find(t => [t.center, ...Array<string>(t.count).fill(t.end)].sort().join(',') === counts);
		if (!target) return outside;
		const center = atoms.find(atom => atom.specimen.element.symbol === target.center)!;
		const ends = atoms.filter(atom => atom !== center);
		const incomplete = (message: string, highlight: number[]) => ({ title: target.formula + ' en construcción', message, highlight });
		for (const end of ends) {
			const bond = bonds.find(b => (b.a === center.id && b.b === end.id) || (b.b === center.id && b.a === end.id));
			if (bond?.order !== target.order) {
				const order = ['','sencillo','doble','triple'][target.order];
				return incomplete('Para ' + target.formula + ', forma un enlace ' + order + ' entre ' + target.center + ' ' + center.id + ' y ' + target.end + ' ' + end.id + '.', [center.id,end.id]);
			}
		}
		if (bonds.length !== ends.length) return incomplete('Revisa las conexiones entre los átomos terminales.', ends.map(atom => atom.id));
		for (const atom of atoms) {
			const expected = atom === center ? target.charge : 0;
			if (atom.specimen.charge !== expected) return incomplete('Revisa los puntos libres de ' + atom.specimen.element.symbol + ' ' + atom.id + '. Su carga formal en este ejemplo es ' + expected + '.', [atom.id]);
		}
		const shared = 2 * target.count * target.order;
		const free = atoms.reduce((total, atom) => total + atom.specimen.freeElectrons, 0);
		return { recognized: target.formula, title: target.formula + ' · estructura reconocida', message: (shared + free) + ' electrones de valencia. ' + shared + ' en enlaces y ' + free + ' como puntos libres. Carga total ' + target.charge + '.', highlight: [] };
	}

	static #checkStructure(target: LewisSpecies, atoms: readonly LewisAtom[], bonds: readonly Bond[]): Reading {
		const { charge } = target;
		const incomplete = (message: string, highlight: readonly number[]): Reading => ({
			formula: charge ? undefined : target.formula, title: target.formula + ' en construcción', message, highlight
		});
		const drawnOrders = new Map(bonds.map(({ a, b, order }) => [a + ',' + b, order]));
		const matches = (form: LewisForm, checkCharges: boolean, assigned: readonly number[] = []): boolean => {
			if (assigned.length === target.atoms.length) return true;
			return atoms.some(({ id, specimen }) => {
				if (specimen.element.atomicNumber !== target.atoms[assigned.length] || assigned.includes(id)) return false;
				if (checkCharges && specimen.charge !== (form.formalCharges?.[assigned.length] ?? 0)) return false;
				const ids = [...assigned, id];
				return form.bonds.every(([a, b, order]) => a >= ids.length || b >= ids.length ||
					drawnOrders.get(Math.min(ids[a], ids[b]) + ',' + Math.max(ids[a], ids[b])) === order) && matches(form, checkCharges, ids);
			});
		};
		const ids = atoms.map(atom => atom.id);
		if (bonds.length !== target.bonds.length) return incomplete(target.hint, ids);
		const forms = [target, ...target.alternatives ?? []];
		if (!forms.some(form => matches(form, true))) {
			if (!forms.some(form => matches(form, false))) return incomplete(target.hint, ids);
			if (target.formalCharges) return incomplete('Revisa los pares libres y las cargas formales. ' + target.hint, ids);
			return incomplete('Revisa los pares libres. Cada átomo debe quedar con carga formal 0.',
				atoms.filter(atom => atom.specimen.charge !== 0).map(atom => atom.id));
		}

		const shared = bonds.reduce((sum, bond) => sum + 2 * bond.order, 0);
		const free = atoms.reduce((sum, atom) => sum + atom.specimen.freeElectrons, 0);
		return { recognized: target.formula, title: target.formula + ' · ' + target.name,
			message: shared + ' electrones en enlaces y ' + free + ' como puntos libres. Carga total ' + (charge > 0 ? '+' : '') + charge + '.', highlight: [] };
	}

	static #checkNitricAcid(atoms: readonly LewisAtom[], bonds: readonly Bond[]): Reading {
		const hydrogen = atoms.find(atom => atom.specimen.element.symbol === 'H')!;
		const nitrogen = atoms.find(atom => atom.specimen.element.symbol === 'N')!;
		const oxygens = atoms.filter(atom => atom.specimen.element.symbol === 'O');
		const orderBetween = (a: LewisAtom, b: LewisAtom) =>
			bonds.find(bond => bond.a === Math.min(a.id, b.id) && bond.b === Math.max(a.id, b.id))?.order;
		const hydroxyl = oxygens.find(oxygen => orderBetween(oxygen, hydrogen) === 1);
		const terminals = oxygens.filter(oxygen => oxygen !== hydroxyl);
		const double = terminals.find(oxygen => orderBetween(nitrogen, oxygen) === 2);
		const single = terminals.find(oxygen => orderBetween(nitrogen, oxygen) === 1);
		const complete = bonds.length === 4 && hydroxyl && orderBetween(nitrogen, hydroxyl) === 1 && double && single
			&& hydrogen.specimen.charge === 0 && hydroxyl.specimen.charge === 0 && double.specimen.charge === 0
			&& nitrogen.specimen.charge === 1 && single.specimen.charge === -1;
		if (complete) return {
			recognized: 'HNO₃', title: 'HNO₃ · estructura reconocida', highlight: [],
			message: 'Una forma de resonancia del ácido nítrico. El doble enlace puede alternar entre los dos oxígenos terminales.'
		};
		return {
			formula: 'HNO₃', title: 'HNO₃ en construcción', highlight: [nitrogen.id, ...oxygens.map(oxygen => oxygen.id)],
			message: 'Construye H–O–N⁺. Del N salen además un enlace doble hacia O y un enlace sencillo hacia O⁻.'
		};
	}
}
