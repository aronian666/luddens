import { error } from '@sveltejs/kit';
import { topicLevel } from '#lib/biology/organization.js';
import type { Topic } from '#lib/biology/biochemistry/catalog.js';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ params }) => {
	const topic = params.tema as Topic;
	if (!Object.hasOwn(topicLevel, topic) || topicLevel[topic] !== params.nivel) {
		error(404, 'Tema no disponible en este nivel de Biología');
	}
	return { topic };
};
