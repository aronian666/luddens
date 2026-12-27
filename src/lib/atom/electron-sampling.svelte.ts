export class ElectronSampling {
	#frame = $state<number>();
	#playing = $state(false);

	get frame() { return this.#frame; }
	get playing() { return this.#playing; }

	play() {
		this.#frame ??= 0;
		this.#playing = true;
	}

	pause() { this.#playing = false; }

	advance() { this.#frame = (this.#frame ?? -1) + 1; }

	hide() {
		this.#playing = false;
		this.#frame = undefined;
	}
}
