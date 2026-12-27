import { shuffle } from '#lib/campaign/deck.js';
import type { NumericQuestion } from '#lib/campaign/numeric-trials.svelte.js';
import { SolutionPractice } from './solution-practice.js';
import { acids, Titration } from './acid-base.js';
import { formatDecimal, formatQuantity } from './format.js';
import { solveIdealGas } from './ideal-gas.js';
import { Solution } from './molarity.svelte.js';
import { experimentCollections } from './reaction-experiments.js';
import { ReactionBalancer, reactionEquation, Stoichiometry, type BalancedSpecies } from './reaction.js';
import type { ChemistryTrialId } from './paths.js';

export type ChemistryQuestion = NumericQuestion & Readonly<{
	formula?: string;
	measurements?: readonly (readonly [label: string, value: string])[];
	solution: string;
	hint?: string;
	dispersion?: 0 | 1 | 2;
}>;

const pressures = [
	[1, 25, 300], [0.5, 20, 300], [1.5, 30, 320], [2, 50, 280],
	[0.75, 35, 400], [1.25, 26, 310], [1.8, 45, 330], [0.6, 18, 360]
] as const;

const compressions = [
	[100, 30, 15], [120, 40, 30], [90, 40, 20], [80, 45, 30],
	[150, 50, 30], [100, 30, 20], [80, 50, 20], [120, 35, 28]
] as const;

const temperatureChanges = [
	[20, 100, 300, 330], [25, 120, 250, 300], [32, 96, 320, 280], [30, 150, 300, 360],
	[15, 90, 240, 320], [27, 115, 310, 350], [42, 180, 420, 350], [18, 105, 270, 300]
] as const;

const gasAmounts = [
	[100, 25, 300], [120, 24, 290], [80, 16, 310], [160, 35, 350],
	[90, 22, 280], [135, 40, 320], [105, 30, 360], [150, 18, 270]
] as const;

const combinedChanges = [
	[100, 24, 300, 120, 330], [80, 36, 270, 90, 300], [110, 20, 280, 150, 350], [140, 30, 350, 120, 300],
	[90, 25, 300, 75, 360], [180, 16, 320, 100, 280], [105, 28, 310, 125, 295], [160, 22, 400, 120, 330]
] as const;

const mixtures = [
	[0.25, 500], [0.5, 250], [0.1, 400], [0.35, 700],
	[0.04, 800], [0.12, 600], [0.2, 1000], [0.45, 750]
] as const;

const hydroniumConcentrations = [0.01, 0.001, 0.002, 0.0004, 1e-6, 1e-7, 1e-8, 5e-9];

const dilutions = [
	[0.5, 100, 250], [0.4, 150, 300], [0.8, 50, 400], [0.3, 150, 500],
	[0.2, 100, 500], [0.25, 125, 250], [0.6, 75, 450], [0.9, 80, 300]
] as const;

const neutralizations = [
	[25, 0.1, 0.1, 10], [30, 0.1, 0.1, 30], [20, 0.15, 0.15, 35], [50, 0.08, 0.12, 40],
	[40, 0.05, 0.1, 30], [20, 0.1, 0.05, 25], [36, 0.1, 0.12, 30], [15, 0.2, 0.15, 24]
] as const;

const reactionSamples = [
	{ reactants: 'H2 + O2', products: 'H2O', missing: 1, source: 1, moles: 2, yieldPercent: 80 },
	{ reactants: 'N2 + H2', products: 'NH3', missing: 1, source: 1, moles: 6, yieldPercent: 75 },
	{ reactants: 'Mg + O2', products: 'MgO', missing: 2, source: 1, moles: 1.5, yieldPercent: 60 },
	{ reactants: 'Fe + O2', products: 'Fe2O3', missing: 0, source: 1, moles: 9, yieldPercent: 90 },
	{ reactants: 'CO + O2', products: 'CO2', missing: 1, source: 0, moles: 4, yieldPercent: 50 },
	{ reactants: 'Na + Cl2', products: 'NaCl', missing: 2, source: 1, moles: 0.25, yieldPercent: 40 },
	{ reactants: 'Al + O2', products: 'Al2O3', missing: 1, source: 0, moles: 3, yieldPercent: 85 },
	{ reactants: 'CaCO3 + HCl', products: 'CaCl2 + CO2 + H2O', missing: 1, source: 1, moles: 5, yieldPercent: 95 }
] as const;

const balancer = new ReactionBalancer();
const balancedSamples = reactionSamples.map(sample => {
	const result = balancer.analyze(sample);
	if (!result.ok) throw new Error(result.message);
	return { ...sample, reaction: result.reaction, formula: reactionEquation(result.reaction) };
});
const oxidations = experimentCollections.redox.flatMap(experiment => experiment.transfer ? [experiment.transfer.oxidation] : []);

function reading(label: string, value: number, unit: string): readonly [string, string] {
	return [label, `${formatDecimal(value)} ${unit}`];
}

function approximate(answer: number, expression: string, unit = '') {
	const roundedAnswer = Math.round(answer * 100) / 100;
	return { answer, roundedAnswer, solution: expression + ' ≈ ' + formatDecimal(roundedAnswer) + (unit ? ' ' + unit : '') };
}

function withMissingCoefficient(side: readonly BalancedSpecies[], missing: BalancedSpecies) {
	return side.map(species => {
		if (species === missing) return '? ' + species.display;
		return species.coefficient === 1 ? species.display : `${species.coefficient} ${species.display}`;
	}).join(' + ');
}

const questionDecks = {
	presion: () => pressures.map(([moles, volume, temperature]) => ({
		...approximate(solveIdealGas('pressure', { moles, volume, temperature, pressure: 0 }), 'P = nRT ÷ V', 'kPa'),
		measurements: [reading('Cantidad de gas', moles, 'mol'), reading('Volumen', volume, 'L'), reading('Temperatura', temperature, 'K')]
	})),
	compresion: () => compressions.map(([pressure, initialVolume, finalVolume]) => {
		const answer = pressure * initialVolume / finalVolume;
		return {
			answer, formula: 'Temperatura y moles constantes',
			measurements: [reading('Presión inicial', pressure, 'kPa'), reading('Volumen inicial', initialVolume, 'L'),
				reading('Volumen final', finalVolume, 'L')],
			solution: `P₂ = ${pressure} × ${initialVolume} ÷ ${finalVolume} = ${formatDecimal(answer)} kPa`
		};
	}),
	calentamiento: () => temperatureChanges.map(([volume, , initialTemperature, finalTemperature]) => ({
		...approximate(volume * finalTemperature / initialTemperature, `V₂ = ${volume} × ${finalTemperature} ÷ ${initialTemperature}`, 'L'),
		formula: 'Presión y moles constantes',
		measurements: [reading('Volumen inicial', volume, 'L'), reading('Temperatura inicial', initialTemperature, 'K'),
			reading('Temperatura final', finalTemperature, 'K')]
	})),
	'volumen-fijo': () => temperatureChanges.map(([, pressure, initialTemperature, finalTemperature]) => ({
		...approximate(pressure * finalTemperature / initialTemperature, `P₂ = ${pressure} × ${finalTemperature} ÷ ${initialTemperature}`, 'kPa'),
		formula: 'Volumen y moles constantes',
		measurements: [reading('Presión inicial', pressure, 'kPa'), reading('Temperatura inicial', initialTemperature, 'K'),
			reading('Temperatura final', finalTemperature, 'K')]
	})),
	'cantidad-gas': () => gasAmounts.map(([pressure, volume, temperature]) => ({
		...approximate(solveIdealGas('moles', { pressure, volume, temperature, moles: 0 }), 'n = PV ÷ (RT)', 'mol'),
		measurements: [reading('Presión', pressure, 'kPa'), reading('Volumen', volume, 'L'), reading('Temperatura', temperature, 'K')]
	})),
	'ley-combinada': () => combinedChanges.map(([initialPressure, volume, initialTemperature, finalPressure, finalTemperature]) => ({
		...approximate(initialPressure * volume * finalTemperature / (finalPressure * initialTemperature),
			'V₂ = P₁ × V₁ × T₂ ÷ (P₂ × T₁)', 'L'),
		measurements: [reading('Presión inicial', initialPressure, 'kPa'), reading('Volumen inicial', volume, 'L'),
			reading('Temperatura inicial', initialTemperature, 'K'), reading('Presión final', finalPressure, 'kPa'),
			reading('Temperatura final', finalTemperature, 'K')]
	})),
	balance: () => balancedSamples.map(({ reaction, missing, formula }) => {
		const species = [...reaction.reactants, ...reaction.products][missing];
		return {
			answer: species.coefficient,
			formula: withMissingCoefficient(reaction.reactants, species) + ' → ' + withMissingCoefficient(reaction.products, species),
			solution: formula
		};
	}),
	estequiometria: () => balancedSamples.map(({ reaction, formula, source, moles }) => {
		const reactant = reaction.reactants[source];
		const product = reaction.products[0];
		const answer = moles * product.coefficient / reactant.coefficient;
		return {
			answer, formula,
			measurements: [reading(`Moles disponibles de ${reactant.display}`, moles, 'mol'), ['Producto a calcular', product.display]],
			solution: `${formatDecimal(moles)} × (${product.coefficient} ÷ ${reactant.coefficient}) = ${formatDecimal(answer)} mol de ${product.display}`
		};
	}),
	'reactivo-limitante': () => balancedSamples.map(({ reaction, formula, source }, index) => {
		const limitingFactor = .5 + index / 4;
		const available = reaction.reactants.map((reactant, position) => reactant.coefficient * (limitingFactor + (position === source ? 0 : 1)));
		const { reactants, products, maximum } = new Stoichiometry(reaction).apply(available, 1);
		const limiting = reactants.find(reactant => reactant.limiting)!;
		const product = products[0];
		return {
			answer: product.moles, formula,
			measurements: [...reactants.map(({ species, input }) => reading(`Cantidad inicial de ${species.display}`, input, 'mol')),
				['Producto a calcular', product.species.display]],
			solution: `${limiting.species.display} es el limitante. ${formatDecimal(maximum)} × ${product.species.coefficient} = ${formatDecimal(product.moles)} mol.`
		};
	}),
	rendimiento: () => balancedSamples.map(({ reaction, formula, source, moles, yieldPercent }) => {
		const reactant = reaction.reactants[source];
		const product = reaction.products[0];
		const theoretical = moles * product.coefficient / reactant.coefficient;
		const obtained = theoretical * yieldPercent / 100;
		return {
			answer: yieldPercent, formula,
			measurements: [reading(`Cantidad inicial de ${reactant.display}`, moles, 'mol'),
				reading(`Cantidad obtenida de ${product.display}`, obtained, 'mol'), ['Otros reactivos', 'En exceso']],
			solution: `${formatDecimal(obtained)} ÷ ${formatDecimal(theoretical)} × 100 = ${yieldPercent} %`
		};
	}),
	redox: () => [.5, 1, 1.5, 2, 2.5, 3, 4, 5].map((moles, index) => {
		const { name, symbol, before, after } = oxidations[index % oxidations.length];
		const answer = (after - before) * moles;
		return {
			answer, formula: name,
			measurements: [['Número de oxidación inicial', String(before)], ['Número de oxidación final', String(after)],
				reading(`Átomos de ${symbol} que se oxidan`, moles, 'mol')],
			solution: `[${after} − (${before})] × ${formatDecimal(moles)} = ${formatDecimal(answer)} mol de e⁻`
		};
	}),
	mezclas: SolutionPractice.mixtures,
	porcentajes: SolutionPractice.percentages,
	normalidad: SolutionPractice.equivalents,
	'iones-agua': SolutionPractice.ions,
	molaridad: () => mixtures.map(([moles, volume]) => {
		const solution = new Solution(moles, volume);
		return {
			answer: solution.molarity,
			measurements: [reading('Cantidad de soluto', moles, 'mol'), reading('Volumen de disolución', volume, 'mL')],
			solution: `${formatDecimal(moles)} mol ÷ ${formatDecimal(solution.volumeLiters)} L = ${formatDecimal(solution.molarity)} mol/L`
		};
	}),
	ph: () => hydroniumConcentrations.map(concentration => {
		const value = formatQuantity(concentration);
		return {
			...approximate(-Math.log10(concentration), `pH ≈ −log₁₀(${value})`),
			measurements: [['Concentración de H₃O⁺', `${value} mol/L`]]
		};
	}),
	dilucion: () => dilutions.map(([concentration, initialVolume, finalVolume]) => {
		const solution = new Solution(concentration * initialVolume / 1000, finalVolume);
		return {
			...approximate(solution.molarity, `C₂ = ${formatDecimal(concentration)} × ${initialVolume} ÷ ${finalVolume}`, 'mol/L'),
			measurements: [reading('Molaridad inicial', concentration, 'mol/L'), reading('Volumen inicial', initialVolume, 'mL'),
				reading('Volumen final', finalVolume, 'mL')]
		};
	}),
	'ph-desde-poh': SolutionPractice.water,
	equivalencia: () => neutralizations.flatMap(([volume, acid, base]) => {
		const equations = [
			['HCl + NaOH → NaCl + H₂O', 1],
			['H₂SO₄ + 2 NaOH → Na₂SO₄ + 2 H₂O', 2],
			['2 HCl + Ba(OH)₂ → BaCl₂ + 2 H₂O', 0.5]
		] as const;
		return equations.map(([formula, ratio]) => ({
			...approximate(volume * acid * ratio / base,
				`V(base) = ${formatDecimal(volume)} × ${formatDecimal(acid)} × ${formatDecimal(ratio)} ÷ ${formatDecimal(base)}`, 'mL'),
			variant: formula, formula, ticket: formula.split(' → ')[0] + ' · ' + volume + ' mL',
			measurements: [reading('Volumen de ácido', volume, 'mL'), reading('Molaridad del ácido', acid, 'mol/L'),
				reading('Molaridad de la base', base, 'mol/L')]
		}));
	}),
	'ph-neutralizacion': () => neutralizations.map(([acidVolumeMl, acidConcentration, baseConcentration, baseVolumeMl]) => {
		const titration = new Titration({ acid: acids[0], acidVolumeMl, acidConcentration, baseConcentration });
		const result = titration.at(baseVolumeMl)!;
		const excess = titration.acidMoles - result.baseMoles;
		const concentration = formatQuantity(Math.abs(excess) * 1000 / (acidVolumeMl + baseVolumeMl));
		const calculation = excess > 0 ? `Sobra ácido. pH ≈ −log₁₀(${concentration})` : `Sobra base. pH ≈ 14 + log₁₀(${concentration})`;
		return {
			...(result.atEquivalence
				? { answer: 7, solution: 'Los moles de ácido y base son iguales. pH = 7.' }
				: approximate(result.pH, calculation)),
			formula: 'HCl + NaOH → NaCl + H₂O',
			measurements: [reading('Volumen de HCl', acidVolumeMl, 'mL'), reading('Molaridad de HCl', acidConcentration, 'mol/L'),
				reading('Volumen de NaOH', baseVolumeMl, 'mL'), reading('Molaridad de NaOH', baseConcentration, 'mol/L')]
		};
	})
} satisfies Record<ChemistryTrialId, () => readonly ChemistryQuestion[]>;

export function makeChemistryQuestions(id: ChemistryTrialId): readonly ChemistryQuestion[] {
	return shuffle<ChemistryQuestion>(questionDecks[id]());
}
