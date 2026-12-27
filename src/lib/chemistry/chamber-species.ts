import { waterBondAngle } from '#lib/molecule/vsepr.js';
import { elementalProperties } from './elemental-properties.js';
import { displayFormula } from './format.js';
import type { Sample } from './phase.js';

type AtomSite = Readonly<{ x: number; y: number; radius: number; color: string; charge?: '+' | '−' }>;

export type ParticleSpecies = Readonly<{
	formula: string;
	sites: readonly AtomSite[];
	bonds: readonly (readonly [number, number])[];
	mass?: number;
	label?: boolean;
	water?: boolean;
	magneticResponse?: 'paramagnetic' | 'diamagnetic';
}>;

const atomPigments: Readonly<Record<string, string>> = {
	H: '#edf5ff', C: '#929ab9', N: '#5485ff', O: '#ff596c', F: '#a7ed78', Cl: '#84e775',
	Br: '#d87a52', I: '#ba81ff', S: '#ffe366', P: '#faa365', Na: '#ba91ff', K: '#9d82f1',
	Fe: '#c2d0e8', Cu: '#ef9b66', Au: '#f9cd60', Hg: '#c1def4', He: '#91f5ed', Ne: '#ffa8cf',
	Ar: '#6edee5', Zn: '#b4c5f2', Ag: '#d3e3ff', Al: '#c1c8ec', Si: '#ffba89'
};
export const atomColor = (symbol: string) => atomPigments[symbol] ?? '#7ab9e8';
const mass = (symbol: string) => elementalProperties[symbol]?.[0];
const pairAtoms = new Set(['H', 'N', 'O', 'F', 'Cl', 'Br', 'I']);
const atomicVapor = new Set(['He', 'Ne', 'Ar', 'Kr', 'Xe', 'Rn', 'Na', 'K', 'Zn', 'Cd', 'Hg', 'Cu', 'Fe']);

function site(symbol: string, x: number, y: number, radius: number, charge?: AtomSite['charge']): AtomSite {
	return { x, y, radius, color: atomColor(symbol), charge };
}

const waterAngle = waterBondAngle * Math.PI / 360;
export const water: ParticleSpecies = {
	formula: 'H₂O', mass: 2 * mass('H')! + mass('O')!, water: true, magneticResponse: 'diamagnetic',
	sites: [site('O', 0, 0, 0.82, '−'), site('H', Math.cos(waterAngle), Math.sin(waterAngle), 0.55, '+'),
		site('H', Math.cos(waterAngle), -Math.sin(waterAngle), 0.55, '+')],
	bonds: [[0, 1], [0, 2]]
};

function pair(left: string, right: string, negativeOnRight = false): ParticleSpecies {
	const magneticResponse = left === right && left === 'O' ? 'paramagnetic'
		: left === right && left === 'N' ? 'diamagnetic' : undefined;
	return {
		formula: displayFormula(left === right ? left + '2' : left + right),
		sites: [site(left, -0.62, 0, left === 'H' ? 0.61 : 0.8, negativeOnRight ? '+' : undefined),
			site(right, 0.62, 0, 0.8, negativeOnRight ? '−' : undefined)],
		bonds: [[0, 1]],
		mass: mass(left)! + mass(right)!,
		magneticResponse
	};
}

const diatomicPatterns = new Map([...pairAtoms].map(symbol => [symbol, pair(symbol, symbol)]));
const knownFormulas = new Map<string, ParticleSpecies>([
	...Array.from(diatomicPatterns, ([symbol, pattern]) => [symbol + '2', pattern] as const),
	['H2O', water],
	['HCl', pair('H', 'Cl', true)],
	['CO2', {
		formula: 'CO₂', mass: mass('C')! + 2 * mass('O')!,
		sites: [site('C', 0, 0, 0.66), site('O', -1.12, 0, 0.75), site('O', 1.12, 0, 0.75)],
		bonds: [[0, 1], [0, 2]]
	}]
]);

export function sampleSpecies(sample: Sample): ParticleSpecies {
	if (sample.symbol === 'H₂O') return water;
	const diatomic = diatomicPatterns.get(sample.symbol);
	if (diatomic) return diatomic;
	return {
		formula: sample.symbol,
		sites: [site(sample.symbol, 0, 0, 0.95)],
		bonds: [],
		mass: atomicVapor.has(sample.symbol) ? mass(sample.symbol) : undefined
	};
}

export function reactionSpecies(formula: string, display: string, product: boolean): ParticleSpecies {
	// A formula badge is used when geometry has not been supplied for the species.
	const known = knownFormulas.get(formula);
	if (known && display === known.formula) return known;
	return { formula: display, sites: [{ x: 0, y: 0, radius: 1, color: product ? '#51e5be' : '#ffbf71' }], bonds: [], label: true };
}

export function materialColor(symbol: string, phase: 'solid' | 'liquid' | 'gas') {
	if (symbol === 'O' && phase === 'liquid') return '#6dc8ff';
	if (symbol === 'Br') return phase === 'solid' ? '#a04439' : '#c65c3e';
	if (symbol === 'I') return phase === 'gas' ? '#9d68eb' : '#776386';
	if (symbol === 'Cu') return '#df986a';
	if (symbol === 'Au' || symbol === 'S') return '#efbf53';
	if (symbol === 'C') return '#747d99';
	if (['Na', 'Fe', 'Hg', 'Zn', 'Ag', 'Al', 'K'].includes(symbol)) return '#b8c6e5';
	return phase === 'solid' ? '#9ebade' : '#87c7ed';
}

const appearances: Readonly<Record<string, Partial<Record<'solid' | 'liquid' | 'gas', string>>>> = {
	N: { gas: 'El nitrógeno gaseoso es incoloro.', liquid: 'El nitrógeno líquido es transparente e incoloro.' },
	O: { gas: 'El oxígeno gaseoso es incoloro.', liquid: 'El oxígeno líquido es azul pálido.' },
	Na: { solid: 'El sodio puro recién expuesto tiene brillo plateado.', liquid: 'El sodio fundido tiene brillo metálico.' }
};

export function materialAppearance(symbol: string, phase: string) {
	if (phase === 'solid' || phase === 'liquid' || phase === 'gas') return appearances[symbol]?.[phase];
}
