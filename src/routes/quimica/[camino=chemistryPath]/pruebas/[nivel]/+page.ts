import { error } from '@sveltejs/kit';
import { chemistryPaths, followUp, type ChemistryTrial } from '#lib/chemistry/paths.js';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ params }) => {
	const path = chemistryPaths.find(path => path.id === params.camino);
	const index = path?.trials.findIndex(trial => trial.id === params.nivel) ?? -1;
	if (!path || path.id === 'reacciones' || index < 0) error(404, 'Prueba no disponible en este camino');
	const level: ChemistryTrial = path.trials[index];
	return { pathId: path.id, level, next: path.trials.find(item => item.id === followUp[level.id]) };
};
