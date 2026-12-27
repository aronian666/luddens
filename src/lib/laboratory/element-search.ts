import { periodicCatalog } from '#lib/atom/elements.js';

const normalize = (value: string) => value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').trim();

export function searchElements(query: string) {
	const term = normalize(query);
	if (!term) return [];
	return periodicCatalog.filter(atom => normalize(atom.name).includes(term)
		|| atom.symbol.toLowerCase().startsWith(term) || String(atom.protons) === term)
		.sort((a, b) => Number(b.symbol.toLowerCase() === term) - Number(a.symbol.toLowerCase() === term));
}
