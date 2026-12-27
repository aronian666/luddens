import { NumericTrials } from '#lib/campaign/numeric-trials.svelte.js';
import { makeMoleQuestions, moleTrialCatalog, type MoleQuestion } from './trials.js';

export class MoleTrials extends NumericTrials<(typeof moleTrialCatalog)[number], MoleQuestion> {
	constructor() {
		super(moleTrialCatalog, makeMoleQuestions, question => question.kind === 'purity' ? 1200 : 0);
	}

	override restore(snapshot: unknown) {
		if (snapshot && typeof snapshot === 'object' && 'version' in snapshot &&
			snapshot.version === 1 && 'stars' in snapshot) {
			super.restore({ version: 2, stars: { 'calcular-moles': snapshot.stars } });
		} else {
			super.restore(snapshot);
		}
	}
}
