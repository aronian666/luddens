import { ReactionBench } from './reaction-bench.svelte.js';
import { experimentCollections, reactionExamples, type ReactionCollection } from './reaction-experiments.js';

export class ReactionLaboratory {
	readonly #benches = new Map(reactionExamples.map(example => {
		const bench = new ReactionBench(example);
		bench.quantityMode = 'available';
		bench.seek(0);
		return [example.id, bench] as const;
	}));

	#selection = $state.raw({
		reactions: experimentCollections.reactions[0],
		redox: experimentCollections.redox[0]
	});

	experiment(collection: ReactionCollection) { return this.#selection[collection]; }
	bench(collection: ReactionCollection) { return this.#benches.get(this.experiment(collection).id)!; }

	select(collection: ReactionCollection, id: string) {
		const experiment = experimentCollections[collection].find(example => example.id === id);
		if (!experiment || this.experiment(collection) === experiment) return;
		this.bench(collection).pause();
		this.#selection = { ...this.#selection, [collection]: experiment };
	}
}
