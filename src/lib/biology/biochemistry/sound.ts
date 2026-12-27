import { AtpReaction } from './atp-reaction.js';
import type { Scene } from './model.js';

export class MolecularSound {
	#context?: AudioContext;
	#tone?: OscillatorNode;
	#beat = -1;
	#scene?: Scene;

	enable() {
		if (!window.AudioContext) return;
		this.#context ??= new AudioContext();
		void this.#context.resume();
	}

	sync(scene: Scene, progress: number, audible: boolean) {
		const ctx = this.#context;
		if (!ctx) return;
		if (!audible || scene === 'respiration') {
			this.#tone?.stop();
			this.#tone = undefined;
			this.#beat = -1;
			return;
		}
		if (!this.#tone) {
			const volume = ctx.createGain();
			volume.gain.value = .055;
			this.#tone = ctx.createOscillator();
			this.#tone.frequency.value = 98;
			this.#tone.connect(volume).connect(ctx.destination);
			this.#tone.start();
		}
		const beat = scene === 'hydrolysis' ? AtpReaction.phase(progress)
			: scene === 'synthesis' ? 4 - AtpReaction.phase(1-progress)
			: scene === 'transcription' ? Math.floor(6 * progress)
			: Math.floor(4 * progress + 6 * progress ** 2);
		if (beat === this.#beat && scene === this.#scene) return;
		this.#beat = beat;
		this.#scene = scene;
		const voice = ctx.createOscillator();
		const envelope = ctx.createGain();
		const now = ctx.currentTime;
		voice.frequency.value = [587, 880, 660, 784][beat % 4];
		envelope.gain.setValueAtTime(0, now);
		envelope.gain.linearRampToValueAtTime(.085, now + .009);
		envelope.gain.exponentialRampToValueAtTime(.0001, now + .29);
		voice.connect(envelope).connect(ctx.destination);
		voice.start(now);
		voice.stop(now + .3);
	}

	dispose() {
		void this.#context?.close();
	}
}
