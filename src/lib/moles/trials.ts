import { shuffle } from '#lib/campaign/deck.js';
import { readReactionSide } from '#lib/chemistry/chemical-formula.js';
import { elementalProperties } from '#lib/chemistry/elemental-properties.js';

export const moleTrialCatalog = [
	{
		id: 'calcular-masa-molar',
		title: 'Calcular la masa molar',
		detail: 'Multiplica la masa de cada elemento por su cantidad de átomos y suma los resultados.',
		prompt: '¿Cuál es la masa molar de esta molécula?',
		label: 'Masa molar (g/mol)',
		unit: 'g/mol',
		icon: 'tabler:math-function'
	},
	{
		id: 'calcular-moles',
		title: 'Calcular moles',
		detail: 'Calcula los moles de una muestra con su masa y su masa molar.',
		prompt: '¿Cuántos moles hay en esta muestra?',
		label: 'Cantidad de sustancia (mol)',
		unit: 'mol',
		icon: 'tabler:calculator'
	},
	{
		id: 'pureza-de-la-muestra',
		title: 'Pureza de la muestra',
		detail: 'Calcula los moles de una sustancia a partir de la masa y la pureza de la muestra.',
		prompt: '¿Cuántos moles de esta sustancia hay en la muestra?',
		label: 'Cantidad de sustancia (mol)',
		unit: 'mol',
		icon: 'tabler:percentage'
	}
] as const;

export type MoleTrialId = (typeof moleTrialCatalog)[number]['id'];

const molecules = [
	{ name: 'Agua', formula: 'H2O' },
	{ name: 'Dióxido de carbono', formula: 'CO2' },
	{ name: 'Oxígeno', formula: 'O2' },
	{ name: 'Nitrógeno', formula: 'N2' },
	{ name: 'Amoníaco', formula: 'NH3' },
	{ name: 'Metano', formula: 'CH4' },
	{ name: 'Etanol', formula: 'C2H6O' },
	{ name: 'Glucosa', formula: 'C6H12O6' }
] as const;

type AtomicContribution = Readonly<{ symbol: string; count: number; mass: number }>;

export type MoleQuestion = Readonly<{ name: string; formula: string; answer: number }> & (
	Readonly<{ kind: 'molar-mass'; atoms: readonly AtomicContribution[]; roundedAnswer: number }> |
	Readonly<{ kind: 'amount'; molarMass: number; grams: number }> |
	Readonly<{ kind: 'purity'; molarMass: number; grams: number; purity: number; substanceGrams: number }>
);

function readSample({ name, formula }: { name: string; formula: string }) {
	const species = readReactionSide(formula)[0];
	const atoms = Array.from(species.atoms, ([symbol, count]) => ({
		symbol, count: Number(count), mass: elementalProperties[symbol][0]
	}));
	const molarMass = species.molarMass;
	return { name, formula: species.display, atoms, molarMass, roundedMass: Math.round(molarMass * 100) / 100 };
}

const samples = molecules.map(readSample);
const copper = readSample({ name: 'Cobre', formula: 'Cu' });

export function makeMoleQuestions(id: MoleTrialId): readonly MoleQuestion[] {
	const [water, ...others] = samples;
	const deck = [water, ...shuffle(others)];
	if (id === 'calcular-masa-molar') {
		return deck.map(({ name, formula, atoms, molarMass, roundedMass }) => ({
			kind: 'molar-mass', name, formula, atoms, answer: molarMass, roundedAnswer: roundedMass
		}));
	}
	if (id === 'calcular-moles') {
		const amounts = [2, ...shuffle([1, 3]), ...shuffle([0.5, 1.5, 0.25, 0.75, 2.5])];
		return deck.map(({ name, formula, roundedMass }, index) => ({
			kind: 'amount', name, formula, molarMass: roundedMass, grams: roundedMass * amounts[index], answer: amounts[index]
		}));
	}
	const sampleSizes = [
		{ massFactor: 2, purity: 80 },
		{ massFactor: 2, purity: 50 },
		...shuffle([
			{ massFactor: 1, purity: 80 },
			{ massFactor: 3, purity: 80 },
			{ massFactor: 0.5, purity: 50 },
			{ massFactor: 1.5, purity: 80 },
			{ massFactor: 3, purity: 50 },
			{ massFactor: 5, purity: 50 }
		])
	];
	return [water, copper, ...deck.slice(2)].map(({ name, formula, roundedMass }, index) => {
		const { massFactor, purity } = sampleSizes[index];
		const grams = roundedMass * massFactor;
		const substanceGrams = grams * purity / 100;
		return {
			kind: 'purity', name, formula, molarMass: roundedMass, grams, purity, substanceGrams,
			answer: substanceGrams / roundedMass
		};
	});
}
