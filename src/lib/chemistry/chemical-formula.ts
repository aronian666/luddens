import { displayFormula, plainSubscripts, superscripts } from './format.js';
import { elementalProperties } from './elemental-properties.js';

export type ChemicalSpecies = Readonly<{
	formula: string;
	display: string;
	charge: number;
	atoms: ReadonlyMap<string, bigint>;
	molarMass: number;
	givenCoefficient: bigint;
}>;

type AtomCounts = Map<string, bigint>;

export class FormulaError extends Error {}

const maxTermLength = 180;
const maxSpecies = 16;
export const maxSideLength = 400;

function positiveInteger(digits: string) {
	if (digits.length > 6 || Number(digits) < 1) {
		throw new FormulaError('Usa números enteros de 1 a 999 999 en las fórmulas y los coeficientes.');
	}
	return BigInt(digits);
}

function mergeAtoms(target: AtomCounts, source: ReadonlyMap<string, bigint>, factor = 1n) {
	for (const [element, count] of source) {
		target.set(element, (target.get(element) ?? 0n) + count * factor);
	}
}

class FormulaReader {
	#position = 0;

	constructor(private readonly text: string) {}

	read(): AtomCounts {
		return this.#group();
	}

	#group(closing?: string): AtomCounts {
		const atoms: AtomCounts = new Map();
		while (this.#position < this.text.length && this.text[this.#position] !== closing) {
			const token = this.text[this.#position];
			if (token === '(' || token === '[') {
				this.#position++;
				mergeAtoms(atoms, this.#group(token === '(' ? ')' : ']'), this.#subscript());
				continue;
			}

			const symbol = /^[A-Z][a-z]?/.exec(this.text.slice(this.#position))?.[0];
			if (!symbol) {
				throw new FormulaError('Revisa la fórmula, los paréntesis y las mayúsculas de cada elemento.');
			}
			if (!Object.hasOwn(elementalProperties, symbol)) {
				throw new FormulaError(`El símbolo «${symbol}» no está en la tabla periódica.`);
			}
			this.#position += symbol.length;
			atoms.set(symbol, (atoms.get(symbol) ?? 0n) + this.#subscript());
		}

		if (closing) {
			if (this.text[this.#position] !== closing) throw new FormulaError(`Falta cerrar «${closing}».`);
			this.#position++;
		}
		if (atoms.size === 0) throw new FormulaError('Escribe al menos un elemento en cada fórmula o grupo.');
		return atoms;
	}

	#subscript() {
		const digits = /^\d+/.exec(this.text.slice(this.#position))?.[0];
		if (!digits) return 1n;
		this.#position += digits.length;
		return positiveInteger(digits);
	}
}

function readComposition(formula: string) {
	const atoms: AtomCounts = new Map();
	const parts = formula.split('·');
	for (const [index, part] of parts.entries()) {
		const digits = index > 0 ? /^\d+/.exec(part)?.[0] : undefined;
		const multiplier = digits ? positiveInteger(digits) : 1n;
		const composition = new FormulaReader(part.slice(digits?.length ?? 0)).read();
		mergeAtoms(atoms, composition, multiplier);
	}
	return atoms;
}

function readSpecies(text: string): ChemicalSpecies {
	if (!text) throw new FormulaError('Completa la fórmula a cada lado del signo +.');
	if (text.length > maxTermLength) throw new FormulaError('Una de las fórmulas es demasiado larga para este editor.');

	const leading = /^\d+/.exec(text)?.[0];
	const givenCoefficient = leading ? positiveInteger(leading) : 1n;
	let formula = text.slice(leading?.length ?? 0).trim();
	const state = /\((aq|ac|s|l|g)\)$/.exec(formula);
	const phase = state ? (state[1] === 'ac' ? '(aq)' : state[0]) : '';
	if (state) formula = formula.slice(0, -state[0].length).trimEnd();

	const explicitCharge = /\^(\d*)([+-])$/.exec(formula);
	const unicodeCharge = /([⁰¹²³⁴⁵⁶⁷⁸⁹]*)([⁺⁻])$/.exec(formula);
	const plainCharge = /([+-])$/.exec(formula);
	const suffix = explicitCharge ?? unicodeCharge ?? plainCharge;
	let charge = 0;
	if (suffix) {
		const digits = explicitCharge?.[1] ?? [...(unicodeCharge?.[1] ?? '')]
			.map(character => superscripts.indexOf(character)).join('');
		const sign = suffix.at(-1);
		charge = (digits ? Number(positiveInteger(digits)) : 1) * (sign === '+' || sign === '⁺' ? 1 : -1);
		formula = formula.slice(0, -suffix[0].length).trimEnd();
	}

	const isElectron = formula === 'e' && charge === -1 && !phase;
	formula = plainSubscripts(formula).replace(/[.⋅]/g, '·');
	const atoms = isElectron ? new Map<string, bigint>() : readComposition(formula);
	let molarMass = 0;
	for (const [symbol, count] of atoms) {
		molarMass += elementalProperties[symbol][0] * Number(count);
	}
	// Standard atomic weights approximate ion masses. For a free electron use its molar mass.
	if (isElectron) molarMass = 0.00054858;

	return { formula, display: displayFormula(formula, charge, phase), charge, atoms, molarMass, givenCoefficient };
}

export function readReactionSide(source: string): readonly ChemicalSpecies[] {
	const input = source.trim().replaceAll('−', '-');
	if (!input) throw new FormulaError('Escribe al menos una fórmula.');
	if (source.length > maxSideLength) throw new FormulaError('Reduce el número de fórmulas o su longitud.');

	const terms: string[] = [];
	let start = 0;
	for (let index = 0; index < input.length; index++) {
		if (input[index] !== '+') continue;
		const previous = input.slice(start, index);
		const following = input.slice(index + 1).trimStart();
		// A plus attached to a formula can close its charge before the separator or state label.
		const endsInCharge = /\^\d*$/.test(previous)
			|| (/\S$/.test(previous) && /^(?:$|\+|\((?:aq|ac|s|l|g)\)(?:\s*\+|\s*$))/.test(following));
		if (endsInCharge) continue;
		terms.push(previous.trim());
		start = index + 1;
	}
	terms.push(input.slice(start).trim());
	if (terms.length > maxSpecies) throw new FormulaError(`Usa hasta ${maxSpecies} fórmulas por lado.`);

	const species = terms.map(term => {
		try {
			return readSpecies(term);
		} catch (error) {
			if (!(error instanceof FormulaError) || !term) throw error;
			throw new FormulaError(`En «${term}», ${error.message.charAt(0).toLowerCase() + error.message.slice(1)}`);
		}
	});
	const repeated = species.find((item, index) => species.findIndex(other => other.display === item.display) !== index);
	if (repeated) {
		throw new FormulaError(`Agrupa las apariciones de «${repeated.display}» en una sola con su coeficiente.`);
	}
	return species;
}
