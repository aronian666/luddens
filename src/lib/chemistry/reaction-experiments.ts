import { ReactionBalancer, reactionEquation, type ReactionInput } from './reaction.js';

type OxidationChange = Readonly<{
	name: string;
	symbol: string;
	before: number;
	after: number;
	equation: string;
}>;

type HalfReaction = ReactionInput & Omit<OxidationChange, 'equation'>;

type ElectronTransfer = Readonly<{
	oxidation: OxidationChange;
	reduction: OxidationChange;
	electrons: number;
	note?: string;
}>;

export type ReactionExperiment = ReactionInput & Readonly<{
	id: string;
	name: string;
	category: string;
	description: string;
	icon: string;
	general?: true;
	transfer?: ElectronTransfer;
}>;

const balancer = new ReactionBalancer();

function electronTransfer(donor: HalfReaction, acceptor: HalfReaction, note?: string): ElectronTransfer {
	const oxidation = balancer.analyze(donor);
	const reduction = balancer.analyze(acceptor);
	if (!oxidation.ok || !reduction.ok) throw new Error('Las dos semirreacciones deben estar balanceadas.');

	const released = oxidation.reaction.products.find(species => species.formula === 'e')?.coefficient;
	const accepted = reduction.reaction.reactants.find(species => species.formula === 'e')?.coefficient;
	if (!released || !accepted) throw new Error('Las semirreacciones deben producir y consumir electrones.');
	let electrons = released;
	while (electrons % accepted !== 0) electrons += released;

	return {
		oxidation: { name: donor.name, symbol: donor.symbol, before: donor.before, after: donor.after,
			equation: reactionEquation(oxidation.reaction, electrons / released) },
		reduction: { name: acceptor.name, symbol: acceptor.symbol, before: acceptor.before, after: acceptor.after,
			equation: reactionEquation(reduction.reaction, electrons / accepted) },
		electrons,
		note
	};
}

const peroxide = electronTransfer(
	{ name: 'Oxígeno del peróxido', symbol: 'O', before: -1, after: 0, reactants: 'H2O2', products: 'O2 + H^+ + e^-' },
	{ name: 'Oxígeno del peróxido', symbol: 'O', before: -1, after: -2, reactants: 'H2O2 + H^+ + e^-', products: 'H2O' },
	'Parte del oxígeno del peróxido se oxida y parte se reduce. Los H⁺ de las semirreacciones en medio ácido se cancelan al sumarlas.'
);

export const reactionExamples: readonly ReactionExperiment[] = [
	{
		id: 'agua', name: 'Formación de agua', category: 'Síntesis', icon: 'tabler:droplet', general: true,
		reactants: 'H2 + O2', products: 'H2O',
		description: 'El hidrógeno y el oxígeno se combinan para formar agua.'
	},
	{
		id: 'metano', name: 'Combustión del metano', category: 'Combustión', icon: 'tabler:flame', general: true,
		reactants: 'CH4 + O2', products: 'CO2 + H2O',
		description: 'En la combustión completa del metano se forman dióxido de carbono y agua.'
	},
	{
		id: 'zinc-cobre', name: 'Zinc y cobre', category: 'Desplazamiento', icon: 'tabler:arrows-exchange',
		reactants: 'Zn(s) + Cu^2+(aq)', products: 'Zn^2+(aq) + Cu(s)',
		description: 'El zinc metálico se oxida y los iones cobre se reducen a cobre metálico.',
		transfer: electronTransfer(
			{ name: 'Zinc', symbol: 'Zn', before: 0, after: 2, reactants: 'Zn(s)', products: 'Zn^2+(aq) + e^-' },
			{ name: 'Cobre', symbol: 'Cu', before: 2, after: 0, reactants: 'Cu^2+(aq) + e^-', products: 'Cu(s)' }
		)
	},
	{
		id: 'cobre-plata', name: 'Cobre y plata', category: 'Desplazamiento', icon: 'tabler:arrows-exchange',
		reactants: 'Cu(s) + Ag^+(aq)', products: 'Cu^2+(aq) + Ag(s)',
		description: 'Al oxidarse un átomo de cobre, dos iones plata pueden reducirse a plata metálica.',
		transfer: electronTransfer(
			{ name: 'Cobre', symbol: 'Cu', before: 0, after: 2, reactants: 'Cu(s)', products: 'Cu^2+(aq) + e^-' },
			{ name: 'Plata', symbol: 'Ag', before: 1, after: 0, reactants: 'Ag^+(aq) + e^-', products: 'Ag(s)' }
		)
	},
	{
		id: 'peroxido', name: 'Descomposición del peróxido', category: 'Descomposición', icon: 'tabler:bubble', general: true,
		reactants: 'H2O2', products: 'H2O + O2', transfer: peroxide,
		description: 'El peróxido de hidrógeno se descompone en agua y oxígeno.'
	},
	{
		id: 'neutralizacion', name: 'Neutralización ácido-base', category: 'Ácido-base', icon: 'tabler:droplet-half-2', general: true,
		reactants: 'HCl + NaOH', products: 'NaCl + H2O',
		description: 'Al neutralizar ácido clorhídrico con hidróxido de sodio se forma agua y queda cloruro de sodio en disolución.'
	},
	{
		id: 'precipitacion', name: 'Precipitación de AgCl', category: 'Precipitación', icon: 'tabler:diamond', general: true,
		reactants: 'Ag^+(aq) + Cl^-(aq)', products: 'AgCl(s)',
		description: 'Los iones plata y cloruro en disolución forman cloruro de plata sólido.'
	}
];

export type ReactionCollection = 'reactions' | 'redox';

export const experimentCollections = {
	reactions: reactionExamples.filter(example => example.general),
	redox: reactionExamples.filter(example => example.transfer)
} satisfies Record<ReactionCollection, readonly ReactionExperiment[]>;
