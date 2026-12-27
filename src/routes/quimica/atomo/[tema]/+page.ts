import { error } from '@sveltejs/kit';
import type { PageLoad } from './$types';
import type { TopicId } from '#lib/atom/atomic-unit.svelte.js';

export const load = (({ params }): { topic: TopicId } => {
    const topic = params.tema;
    if (topic !== 'construir' && topic !== 'variantes' && topic !== 'tabla' && topic !== 'configuracion' && topic !== 'kernel' && topic !== 'cuanticos') error(404, 'Tema de átomos no encontrado');
    return { topic };
}) satisfies PageLoad;
