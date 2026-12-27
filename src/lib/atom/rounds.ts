import type { TopicId } from './atomic-unit.svelte.js';
import { periodicCatalog } from './elements.js';

export const kernelCores = periodicCatalog.filter(element => element.group === 18 && element.protons > 2);
export const starScores = [800, 1700, 3200] as const;
export const roundSeconds: Record<TopicId, number> = {
	construir: 150,
	variantes: 150,
	tabla: 180,
	configuracion: 180,
	kernel: 180,
	cuanticos: 180
};
