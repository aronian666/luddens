import { Atom, neutralCatalog } from './atom.js';
import { periodicCatalog, type PeriodicAtom } from './elements.js';
import { nearbyIsotopeMasses } from './isotope-status.js';

export const atomMatchKinds = ['isotopos', 'isobaros', 'isoelectronicos', 'isotonos'] as const;
export type AtomMatchKind = typeof atomMatchKinds[number];

export const atomMatchRules = {
	isotopos: { prompt: 'Encuentra un isótopo', property: 'protons', explanation: 'Mismos protones, distinta masa.' },
	isobaros: { prompt: 'Encuentra un isóbaro', property: 'mass', explanation: 'Misma masa, distintos protones.' },
	isoelectronicos: { prompt: 'Encuentra una especie isoelectrónica', property: 'electrons', explanation: 'Mismos electrones (Z − carga).' },
	isotonos: { prompt: 'Encuentra un isótono', property: 'neutrons', explanation: 'Mismos neutrones (A − Z), distintos protones.' }
} as const satisfies Record<AtomMatchKind, { prompt: string; property: keyof Atom; explanation: string }>;

function nearbyIsotopes(element: PeriodicAtom) {
	return nearbyIsotopeMasses(element, 5).map(mass => new Atom(element.protons, mass - element.protons, element.protons));
}

function electronSpecimens(element: PeriodicAtom) {
	const atoms = [neutralCatalog[element.protons - 1]];
	for (const charge of [-1, 1, 2, 3]) {
		if (charge < element.protons && !element.chargeIssue(charge)) {
			atoms.push(new Atom(element.protons, element.neutrons, element.protons - charge));
		}
	}
	return atoms;
}

export function matchAtomPool(kind: AtomMatchKind, limit: number) {
	const { property } = atomMatchRules[kind];
	const specimens = periodicCatalog.slice(0, limit).flatMap(kind === 'isoelectronicos' ? electronSpecimens : nearbyIsotopes);
	const groups = new Map<number, Atom[]>();
	for (const atom of specimens) {
		const key = atom[property];
		const group = groups.get(key);
		if (group) group.push(atom);
		else groups.set(key, [atom]);
	}
	return { specimens, groups: [...groups.values()].filter(atoms => atoms.length > 1) };
}
