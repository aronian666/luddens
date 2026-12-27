import { GeneFragment, type Base } from './gene.js';
import type { Process, Resource } from './model.js';

export class Player {
	#gene = $state.raw(new GeneFragment('G'));
	#supplies = $state.raw<readonly Resource[]>([]);
	#index = $state(0);
	#playing = $state(false);
	#time = $state(0);
	#frames = $derived.by(() => this.process.run(this.#supplies));

	constructor(readonly process: Process) {
		this.#supplies = process.supplies;
	}

	get gene() { return this.#gene; }

	changeBase(base: Base) {
		this.#gene = new GeneFragment(base);
		this.seek(0);
	}

	get frame() { return this.#frames[this.#index]; }
	get index() { return this.#index; }
	get playing() { return this.#playing; }
	get time() { return this.#time; }
	get last() { return this.#index === this.#frames.length - 1; }
	get blocked() { return this.frame.missing.length > 0; }
	get finished() { return (this.last || this.frame.action.scene === 'hydrolysis') && this.#time === 1; }

	has(resource: Resource) {
		return this.#supplies.includes(resource);
	}

	toggle(resource: Resource) {
		if (!this.process.supplies.includes(resource)) return;
		this.#supplies = this.has(resource)
			? this.#supplies.filter(item => item !== resource)
			: [...this.#supplies, resource];
		this.seek(0);
	}

	seek(index: number) {
		this.#playing = false;
		this.#index = Math.max(0, Math.min(index, this.#frames.length - 1));
		this.#time = 0;
	}

	scrub(progress: number) {
		if (this.blocked) return;
		this.#playing = false;
		this.#time = Math.max(0, Math.min(1, progress));
	}

	play() {
		if (this.finished) this.seek(this.frame.action.scene === 'synthesis' ? this.#index : 0);
		this.#playing = !this.#playing && !this.blocked;
	}

	tick(seconds: number) {
		if (!this.#playing || seconds <= 0) return;
		this.#time = Math.min(1, this.#time + seconds / (['hydrolysis','synthesis','respiration'].includes(this.frame.action.scene) ? 12 : 8));
		if (this.#time < 1) return;
		if (this.finished) this.#playing = false;
		else {
			this.#index++;
			this.#time = 0;
			if (this.blocked) this.#playing = false;
		}
	}
}
