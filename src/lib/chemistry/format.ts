const decimal = new Intl.NumberFormat('es', { maximumFractionDigits: 3 });
const significant = new Intl.NumberFormat('es', { maximumSignificantDigits: 5 });
const scientific = new Intl.NumberFormat('es', {
	notation: 'scientific', maximumSignificantDigits: 4
});

export const formatDecimal = (value: number) => decimal.format(value);
export const formatQuantity = (value: number) =>
	(value !== 0 && (Math.abs(value) < 0.001 || Math.abs(value) >= 1e7) ? scientific : significant).format(value);

export function readDecimal(text: string): number | undefined {
	const normalized = text.trim().replace(',', '.').replaceAll('−', '-');
	if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(normalized)) return;
	const value = Number(normalized);
	if (Number.isFinite(value)) return value;
}

const subscripts = '₀₁₂₃₄₅₆₇₈₉';
export const superscripts = '⁰¹²³⁴⁵⁶⁷⁸⁹';

export function displayFormula(formula: string, charge = 0, phase = '') {
	const body = formula.split('·').map((part, index) => {
		const prefix = index > 0 ? (part.match(/^\d+/)?.[0] ?? '') : '';
		return prefix + part.slice(prefix.length).replace(/\d/g, digit => subscripts[Number(digit)]);
	}).join('·');
	const magnitude = Math.abs(charge);
	const displayCharge = magnitude > 1
		? String(magnitude).replace(/\d/g, digit => superscripts[Number(digit)])
		: '';
	return body + (charge === 0 ? '' : displayCharge + (charge > 0 ? '⁺' : '⁻')) + phase;
}

export function plainSubscripts(text: string) {
	return text.replace(/[₀-₉]/g, character => String(subscripts.indexOf(character)));
}

export function formulaTokens(display: string) {
	return Array.from(display.matchAll(/([A-Z][a-z]?)[₀-₉]*|[^A-Z]+/g), ([text, symbol]) => ({ text, symbol: symbol || undefined }));
}
