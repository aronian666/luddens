import { periodicCatalog } from './elements.js';

export type LewisElementNumber = number;

// Pauling electronegativities for modeled main-group elements with tabulated values.
// RSC, Chemistry Education Research and Practice, doi:10.1039/C8RP00035B, table 2 (supporting material).
const paulingElectronegativity: Readonly<Partial<Record<string, number>>> = {
	H: 2.20,
	Li: 0.98, Be: 1.57, B: 2.04, C: 2.55, N: 3.04, O: 3.44, F: 3.98,
	Na: 0.93, Mg: 1.31, Al: 1.61, Si: 1.90, P: 2.19, S: 2.58, Cl: 3.16,
	K: 0.82, Ca: 1.00, Ga: 1.81, Ge: 2.01, As: 2.18, Se: 2.55, Br: 2.96, Kr: 3.00,
	Rb: 0.82, Sr: 0.95, In: 1.78, Sn: 1.96, Sb: 2.05, Te: 2.10, I: 2.66, Xe: 2.60,
	Cs: 0.79, Ba: 0.89, Tl: 1.62, Pb: 2.33, Bi: 2.02, Po: 2.0, At: 2.2, Rn: 2.2,
	Fr: 0.7, Ra: 0.9
};

export function bondingPiece(atomicNumber: LewisElementNumber) {
	const atom = periodicCatalog[atomicNumber - 1];
	if (!atom) throw new RangeError('Elige un elemento de la tabla periódica.');
	const group = atom.group;
	const modeled = group !== undefined && (group <= 2 || group >= 13);
	const valenceElectrons = modeled ? (atomicNumber === 2 ? 2 : group <= 2 ? group : group - 10) : 0;
	return Object.freeze({ atomicNumber, symbol: atom.symbol, name: atom.name, covalentRadiusPm: atom.covalentRadiusPm,
		electronegativity: paulingElectronegativity[atom.symbol], valenceElectrons, modeled, metal: atom.category === 'metal' });
}
