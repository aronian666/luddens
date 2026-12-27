import type { InteractionKind } from './interaction-kinds.js';
export { interactionKinds, interactionStyles, type InteractionKind } from './interaction-kinds.js';
import { Vector3 } from 'three';
import { reactionSpecies, sampleSpecies, water, type ParticleSpecies } from './chamber-species.js';
import { samplesBySymbol } from './phase.js';

export const speciesIds = ['water', 'hcl', 'argon', 'carbonDioxide', 'oxygen', 'sodium', 'chloride'] as const;
export type InteractionSpeciesId = typeof speciesIds[number];
export type MoleculeId = Exclude<InteractionSpeciesId, 'sodium' | 'chloride'>;

export type InteractionSpecies = Readonly<{
	id: InteractionSpeciesId;
	formula: string;
	label: string;
	radius: number;
	inertia: number;
	charge: number;
	dipole: Vector3;
	sites: readonly { local: Vector3; radius: number; charge: number; color: string }[];
	bonds: ParticleSpecies['bonds'];
}>;

function molecule(id: MoleculeId, model: ParticleSpecies, label: string, radius: number, charges: readonly number[]): InteractionSpecies {
	const sites = model.sites.map((site, index) => ({
		local: new Vector3(site.x * 0.72, site.y * 0.72, 0), radius: site.radius * 0.49,
		color: site.color, charge: charges[index] ?? 0
	}));
	// Use the chemical arrow convention, from the positive end to the negative end.
	const dipole = sites.reduce((sum, site) => sum.addScaledVector(site.local, -site.charge), new Vector3());
	return { id, formula: model.formula, label, radius, charge: 0, inertia: Math.sqrt((model.mass ?? 18) / 18),
		sites, bonds: model.bonds, dipole };
}

function ion(id: 'sodium' | 'chloride', symbol: string, charge: number, radius: number, color: string): InteractionSpecies {
	const formula = symbol + (charge > 0 ? '⁺' : '⁻');
	return { id, formula, label: formula,
		radius: radius + 0.18, inertia: 1.3, charge, dipole: new Vector3(), bonds: [],
		sites: [{ local: new Vector3(), charge, radius, color }] };
}

export const interactionSpecies: Readonly<Record<InteractionSpeciesId, InteractionSpecies>> = {
	water: molecule('water', water, 'Agua', 0.84, [-0.68, 0.34, 0.34]),
	hcl: molecule('hcl', reactionSpecies('HCl', 'HCl', false), 'Cloruro de hidrógeno', 0.83, [0.36, -0.36]),
	argon: molecule('argon', sampleSpecies(samplesBySymbol.get('Ar')!), 'Argón', 0.64, []),
	carbonDioxide: molecule('carbonDioxide', reactionSpecies('CO2', 'CO₂', false), 'Dióxido de carbono', 1.04, [0.44, -0.22, -0.22]),
	oxygen: molecule('oxygen', reactionSpecies('O2', 'O₂', false), 'Oxígeno', 0.81, []),
	sodium: ion('sodium', 'Na', 1, 0.36, '#c49bff'),
	chloride: ion('chloride', 'Cl', -1, 0.54, '#85e690')
};

export type InteractionExperiment = Readonly<{
	id: InteractionKind;
	material: string;
	amounts: Readonly<Partial<Record<MoleculeId, number>>>;
	explanation: string;
}>;

export const interactionExperiments: readonly InteractionExperiment[] = [
	{ id: 'hydrogen', material: 'Agua · H₂O', amounts: { water: 2 },
		explanation: 'El puente turquesa va del hidrógeno con carga parcial positiva (Hδ+) al oxígeno con carga parcial negativa (Oδ−) de una vecina. En el agua líquida, los puentes se reorganizan cuando las moléculas giran y cambian de vecinas.' },
	{ id: 'dipole', material: 'Cloruro de hidrógeno · HCl', amounts: { hcl: 14 },
		explanation: 'El extremo Hδ+ de una molécula se atrae con el extremo Clδ− de otra. El giro cambia hacia dónde apunta el dipolo permanente.' },
	{ id: 'induced', material: 'Agua y argón · H₂O + Ar', amounts: { water: 1, argon: 1 },
		explanation: 'El dipolo permanente del agua redistribuye la nube electrónica del argón cercano. En esta orientación, el lado δ− del agua atrae al lado δ+ del argón. La atracción es débil y disminuye al separarlos.' },
	{ id: 'dispersion', material: 'CO₂, O₂ y argón', amounts: { carbonDioxide: 8, oxygen: 0, argon: 8 },
		explanation: 'Una fluctuación de carga induce un dipolo temporal en una partícula vecina. En el CO₂, los enlaces C=O tienen polaridad local y sus dipolos permanentes se cancelan.' },
	{ id: 'hydration', material: 'Agua y sal · H₂O + NaCl', amounts: { water: 16 },
		explanation: 'El NaCl empieza como una red de iones alternados. El agua se orienta y rodea a los iones que se desprenden. El oxígeno apunta hacia Na⁺ y un hidrógeno hacia Cl⁻. Las líneas amarillas destacan los contactos cercanos.' }
];
