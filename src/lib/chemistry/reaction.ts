import { FormulaError, readReactionSide, type ChemicalSpecies } from './chemical-formula.js';

export type ReactionInput = Readonly<{ reactants: string; products: string }>;
export type ReactionSide = keyof ReactionInput;

type CountLine = Readonly<{
	label: string;
	entered: readonly [bigint, bigint];
	balanced?: readonly [bigint, bigint];
}>;

export type BalancedSpecies = ChemicalSpecies & Readonly<{ coefficient: number }>;

export type BalancedReaction = Readonly<{
	reactants: readonly BalancedSpecies[];
	products: readonly BalancedSpecies[];
	counts: readonly CountLine[];
	usedGivenRatios: boolean;
}>;

export function reactionEquation(reaction: BalancedReaction, factor = 1) {
	return [reaction.reactants, reaction.products].map(side => side.map(species => {
		const count = species.coefficient * factor;
		return (count === 1 ? '' : count + ' ') + species.display;
	}).join(' + ')).join(' → ');
}

export type ReactionResult = Readonly<{ ok: true; reaction: BalancedReaction }> | Readonly<{
	ok: false;
	message: string;
	field?: ReactionSide;
	counts?: readonly CountLine[];
}>;

function gcd(a: bigint, b: bigint): bigint {
	while (b !== 0n) [a, b] = [b, a % b];
	return a < 0n ? -a : a;
}

function smallestIntegers(values: readonly bigint[]) {
	const divisor = values.reduce(gcd, 0n) || 1n;
	return values.map(value => value / divisor);
}

function echelon(matrix: readonly bigint[][], columns: number) {
	const rows = matrix.map(row => [...row]);
	const pivots: number[] = [];
	for (let col = 0; col < columns && pivots.length < rows.length; col++) {
		const rank = pivots.length;
		const next = rows.findIndex((row, index) => index >= rank && row[col] !== 0n);
		if (next === -1) continue;
		[rows[rank], rows[next]] = [rows[next], rows[rank]];
		const pivot = rows[rank];
		for (let index = rank + 1; index < rows.length; index++) {
			const row = rows[index];
			const entry = row[col];
			if (entry === 0n) continue;
			const divisor = gcd(pivot[col], entry);
			rows[index] = smallestIntegers(row.map((value, c) =>
				value * (pivot[col] / divisor) - pivot[c] * (entry / divisor)
			));
		}
		pivots.push(col);
	}
	return { rows, pivots };
}

function singleRatio(rows: readonly bigint[][], pivots: readonly number[], columns: number) {
	let coefficients = Array<bigint>(columns).fill(0n);
	const freeCol = coefficients.findIndex((_, index) => !pivots.includes(index));
	coefficients[freeCol] = 1n;

	// Scale the intermediate vector as we substitute pivots so the math stays integral.
	for (let index = pivots.length - 1; index >= 0; index--) {
		const col = pivots[index];
		const row = rows[index];
		const sum = row.reduce((total, value, c) => total + value * coefficients[c], 0n);
		coefficients = coefficients.map(value => value * row[col]);
		coefficients[col] = -sum;
		coefficients = smallestIntegers(coefficients);
	}
	return coefficients[freeCol] < 0n ? coefficients.map(value => -value) : coefficients;
}

export class ReactionBalancer {
	analyze(input: ReactionInput): ReactionResult {
		let field: ReactionSide = 'reactants';
		let reactants: readonly ChemicalSpecies[];
		let products: readonly ChemicalSpecies[];
		try {
			reactants = readReactionSide(input.reactants);
			field = 'products';
			products = readReactionSide(input.products);
		} catch (error) {
			if (!(error instanceof FormulaError)) throw error;
			return { ok: false, field, message: error.message };
		}

		const species = [...reactants, ...products];
		const entered = species.map(item => item.givenCoefficient);
		const elementLabels = [...new Set(species.flatMap(item => [...item.atoms.keys()]))];
		const labels = species.some(item => item.charge !== 0) ? [...elementLabels, 'Carga'] : elementLabels;
		const matrix = labels.map(label => species.map((item, index) => {
			const count = label === 'Carga' ? BigInt(item.charge) : (item.atoms.get(label) ?? 0n);
			return index < reactants.length ? count : -count;
		}));
		const totals = (row: readonly bigint[], coefficients: readonly bigint[]): readonly [bigint, bigint] => [
			row.slice(0, reactants.length).reduce((total, value, index) => total + value * coefficients[index], 0n),
			row.slice(reactants.length).reduce((total, value, index) => total - value * coefficients[reactants.length + index], 0n)
		];
		const counts = (balanced?: readonly bigint[]) => labels.map((label, index): CountLine => ({
			label, entered: totals(matrix[index], entered), balanced: balanced && totals(matrix[index], balanced)
		}));

		const absent = matrix.findIndex((row, index) => index < elementLabels.length &&
			(!row.some(value => value > 0n) || !row.some(value => value < 0n)));
		if (absent !== -1) {
			const missing = matrix[absent].some(value => value > 0n) ? 'productos' : 'reactivos';
			return { ok: false, message: `El elemento ${labels[absent]} falta en los ${missing}.`, counts: counts() };
		}

		const { rows, pivots } = echelon(matrix, species.length);
		const nullity = species.length - pivots.length;
		const noRatio = {
			ok: false,
			message: 'Estas fórmulas no se pueden balancear juntas. Revisa el conteo y las cargas.',
			counts: counts()
		} as const;
		if (nullity === 0) return noRatio;

		const usedGivenRatios = nullity > 1;
		if (usedGivenRatios && !counts().every(line => line.entered[0] === line.entered[1])) {
			return {
				ok: false,
				message: 'El balance admite más de una proporción algebraica. Escribe coeficientes que igualen el conteo o revisa las fórmulas.',
				counts: counts()
			};
		}
		const coefficients = usedGivenRatios ? smallestIntegers(entered) : singleRatio(rows, pivots, species.length);
		if (coefficients.some(value => value <= 0n)) return noRatio;
		if (coefficients.some(value => value > BigInt(Number.MAX_SAFE_INTEGER))) {
			return { ok: false, message: 'Los coeficientes superan la precisión numérica del laboratorio.', counts: counts() };
		}

		const balanced = species.map((item, index): BalancedSpecies => ({
			...item, coefficient: Number(coefficients[index])
		}));
		return {
			ok: true,
			reaction: {
				reactants: balanced.slice(0, reactants.length),
				products: balanced.slice(reactants.length),
				counts: counts(coefficients),
				usedGivenRatios
			}
		};
	}
}

export class Stoichiometry {
	constructor(private readonly reaction: BalancedReaction) {}

	scale(factor: number) {
		const toAmount = (species: BalancedSpecies) => {
			const moles = species.coefficient * factor;
			return { species, moles, grams: species.molarMass * moles };
		};
		return {
			reactants: this.reaction.reactants.map(toAmount),
			products: this.reaction.products.map(toAmount)
		};
	}

	apply(available: readonly number[], progress: number) {
		const ratios = this.reaction.reactants.map((item, index) => available[index] / item.coefficient);
		const maximum = Math.min(...ratios);
		const limiting = ratios.map(ratio => ratio - maximum <= maximum * 1e-10);
		const amounts = this.scale(maximum * progress);
		const reactants = amounts.reactants.map((row, index) => {
			const input = available[index];
			const moles = Math.min(row.moles, input);
			const remaining = progress === 1 && limiting[index] ? 0 : input - moles;
			return { ...row, moles, input, remaining, limiting: limiting[index] };
		});
		return { maximum, reactants, products: amounts.products };
	}
}
