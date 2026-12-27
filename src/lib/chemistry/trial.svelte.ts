import { NumericTrials } from '#lib/campaign/numeric-trials.svelte.js';
import { chemistryPaths, type ChemistryPathId, type ChemistryTrial } from './paths.js';
import { makeChemistryQuestions, type ChemistryQuestion } from './trials.js';

const solutions = chemistryPaths.find(path => path.id === 'soluciones')!;
export type SolutionSection = typeof solutions.trials[number]['section'];
const catalog = chemistryPaths.flatMap<ChemistryTrial>(path => path.trials);
export class ChemistryTrials extends NumericTrials<ChemistryTrial, ChemistryQuestion> {
	constructor() {
		super(catalog, makeChemistryQuestions, question => question.ticket ? 900 : 0);
	}

	section(id: SolutionSection) {
		return this.progress({ trials: solutions.trials.filter(level => level.section === id) });
	}

	progress(path: { trials: readonly ChemistryTrial[] }) {
		const levels = path.trials.map(level => ({
			...level,
			stars: this.bestStars(level.id),
			active: this.round(level.id)?.running ?? false
		}));
		return {
			levels,
			completed: levels.filter(level => level.stars > 0).length
		};
	}

	path(id: ChemistryPathId) { return chemistryPaths.find(path => path.id === id)!; }
}
