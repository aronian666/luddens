import { molecularShape } from './vsepr.js';

export const polarityChoices = ['Sí', 'No'] as const;
type Question = Readonly<{ formula: string; prompt: string; details: string; explanation: string }>;
type GeometryQuestion = Question & Readonly<{ kind: 'geometry'; expected: string }>;
type PolarityQuestion = Question & Readonly<{
	kind: 'polarity';
	expected: typeof polarityChoices[number];
}>;
export type MoleculeQuestion = GeometryQuestion | PolarityQuestion;

function geometry(formula: string, center: string, neighbors: number, lonePairs: number): GeometryQuestion {
	const neighborsText = neighbors + ' átomos enlazados';
	const pairsText = lonePairs + (lonePairs === 1 ? ' par libre' : ' pares libres');
	const expected = molecularShape(neighbors, lonePairs);
	return {
		kind: 'geometry', formula, expected, prompt: '¿Qué geometría molecular tiene ' + formula + '?',
		details: 'Centro ' + center + ' · ' + neighborsText + ' · ' + pairsText,
		explanation: neighborsText + ' y ' + pairsText + ' en el centro dan una geometría ' + expected.toLocaleLowerCase('es') + '.'
	};
}

function polarity(formula: string, expected: PolarityQuestion['expected'], details: string, explanation: string): PolarityQuestion {
	return {
		kind: 'polarity', formula, expected, prompt: '¿Es polar ' + formula + '?', details, explanation
	};
}

export const geometryQuestions = [
	geometry('CO₂', 'C', 2, 0), geometry('H₂O', 'O', 2, 2), geometry('BF₃', 'B', 3, 0),
	geometry('NH₃', 'N', 3, 1), geometry('CH₄', 'C', 4, 0),
	geometry('HCN', 'C', 2, 0), geometry('[NO₂]⁻', 'N', 2, 1), geometry('[CO₃]²⁻', 'C', 3, 0),
	geometry('[H₃O]⁺', 'O', 3, 1), geometry('[NH₄]⁺', 'N', 4, 0)
] as const;

export const geometryChoices = Object.freeze([...new Set(geometryQuestions.map(question => question.expected))]);

export const polarityQuestions = [
	polarity('HF', 'Sí', 'Molécula diatómica', 'El flúor atrae con más fuerza los electrones del enlace y queda del lado parcialmente negativo.'),
	polarity('HCl', 'Sí', 'Molécula diatómica', 'El cloro atrae con más fuerza los electrones del enlace y queda del lado parcialmente negativo.'),
	polarity('CH₃OH', 'Sí', 'Estructura CH₃–O–H', 'Los enlaces C–O y O–H son polares. Su orientación deja un dipolo neto.'),
	polarity('CO₂', 'No', 'Geometría lineal', 'Los dos enlaces C=O son polares y apuntan en sentidos opuestos. Sus dipolos se cancelan.'),
	polarity('H₂O', 'Sí', 'Geometría angular', 'La forma angular hace que los dipolos de los enlaces O–H se sumen hacia el oxígeno.'),
	polarity('NH₃', 'Sí', 'Geometría piramidal trigonal', 'La forma piramidal hace que los dipolos de los enlaces N–H se sumen hacia el nitrógeno.'),
	polarity('BF₃', 'No', 'Geometría trigonal plana', 'Los tres dipolos de los enlaces B–F se cancelan por la simetría de la molécula.'),
	polarity('CH₄', 'No', 'Geometría tetraédrica', 'La distribución tetraédrica de los cuatro enlaces C–H hace que sus dipolos se cancelen.')
] as const;
