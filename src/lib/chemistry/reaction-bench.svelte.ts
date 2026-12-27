import { readDecimal } from './format.js';
import { ReactionBalancer, Stoichiometry, type ReactionInput,
	type ReactionResult, type ReactionSide } from './reaction.js';
import { reactionExamples } from './reaction-experiments.js';

const maxMoles = 1e12;
type QuantityMode = 'scale' | 'available';

function readMoles(text: string) {
	const number = readDecimal(text);
	if (number !== undefined && number >= 0 && number <= maxMoles) return number;
}

export class ReactionBench {
	#balancer = new ReactionBalancer();
	#input = $state<ReactionInput>(reactionExamples[0]);
	#result = $state.raw<ReactionResult | undefined>(undefined);
	#quantityMode = $state<QuantityMode>('scale');
	#factor = $state('1');
	#available = $state<string[]>([]);
	#progress = $state(100);
	#playing = $state(false);
	#reaction = $derived(this.#result?.ok ? this.#result.reaction : undefined);
	#calculator = $derived(this.#reaction ? new Stoichiometry(this.#reaction) : undefined);
	#scaled = $derived.by(() => {
		const factor = readMoles(this.#factor);
		return factor === undefined ? undefined : this.#calculator?.scale(factor);
	});
	#mixture = $derived.by(() => {
		const amounts = this.#available.map(readMoles);
		if (amounts.every(amount => amount !== undefined)) {
			return this.#calculator?.apply(amounts, this.#progress / 100);
		}
	});
	#chamberMixture = $derived(this.#quantityMode === 'available' ? this.#mixture
		: this.#scaled && this.#calculator?.apply(this.#scaled.reactants.map(row => row.moles), this.#progress / 100));

	constructor(input: ReactionInput = reactionExamples[0]) { this.load(input); }

	get input() { return this.#input; }
	get result() { return this.#result; }
	get reaction() { return this.#reaction; }
	get quantityMode() { return this.#quantityMode; }
	set quantityMode(mode: QuantityMode) { this.#quantityMode = mode; }
	get factor() { return this.#factor; }
	set factor(factor: string) { this.#factor = factor; }
	get factorIsValid() { return readMoles(this.#factor) !== undefined; }
	get available(): readonly string[] { return this.#available; }
	get progress() { return this.#progress; }
	set progress(percent: number) {
		if (Number.isFinite(percent)) this.#progress = Math.max(0, Math.min(100, percent));
	}
	get scaled() { return this.#scaled; }
	get mixture() { return this.#mixture; }
	get chamberMixture() { return this.#chamberMixture; }
	get playing() { return this.#playing; }

	togglePlayback() {
		if (this.#playing) {
			this.pause();
			return;
		}
		if (!this.chamberMixture?.maximum) return;
		if (this.progress === 100) this.progress = 0;
		this.#playing = true;
	}

	pause() { this.#playing = false; }

	seek(percent: number) {
		this.pause();
		this.progress = percent;
	}

	advance(elapsedMs: number) {
		if (!this.#playing) return;
		if (!this.chamberMixture?.maximum) {
			this.pause();
			return;
		}
		this.progress += Math.min(elapsedMs, 100) / 65;
		if (this.progress >= 100) this.pause();
	}

	edit(side: ReactionSide, value: string) {
		this.pause();
		this.#input = { ...this.#input, [side]: value };
		this.#result = undefined;
	}

	balance() {
		this.pause();
		const result = this.#balancer.analyze(this.#input);
		this.#result = result;
		if (result.ok) {
			this.#available = result.reaction.reactants.map(item => String(item.coefficient));
			this.#progress = 100;
		}
		return result;
	}

	load(input: ReactionInput, available?: readonly number[]) {
		this.#input = { reactants: input.reactants, products: input.products };
		this.#factor = '1';
		this.#quantityMode = available ? 'available' : 'scale';
		const result = this.balance();
		if (available && result.ok && available.length === result.reaction.reactants.length) {
			this.#available = available.map(String);
		}
	}

	setAvailable(index: number, moles: string) { this.#available[index] = moles; }
	availableIsValid(index: number) { return readMoles(this.#available[index]) !== undefined; }
}
