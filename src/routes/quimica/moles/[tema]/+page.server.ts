import { error } from '@sveltejs/kit';
import { makeMoleQuestions, moleTrialCatalog } from '#lib/moles/trials.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ params }) => {
	const index = moleTrialCatalog.findIndex(level => level.id === params.tema);
	if (index < 0) error(404, 'Tema de Moles no disponible');
	const level = moleTrialCatalog[index];
	return { level, next: moleTrialCatalog.at(index + 1), examples: makeMoleQuestions(level.id).slice(0, 3) };
};
