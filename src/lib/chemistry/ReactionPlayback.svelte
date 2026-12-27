<script lang="ts">
	import { onDestroy } from 'svelte';
	import type { ReactionBench } from './reaction-bench.svelte.js';

	let { bench }: { bench: ReactionBench } = $props();

	$effect(() => {
		const active = bench;
		if (!active.playing) return;
		let previous: number | undefined;
		let request: number;
		function frame(now: number) {
			if (previous !== undefined) active.advance(now - previous);
			previous = now;
			if (active.playing) request = requestAnimationFrame(frame);
		}
		request = requestAnimationFrame(frame);
		return () => cancelAnimationFrame(request);
	});

	onDestroy(() => bench.pause());
</script>

<div class="playback" role="group" aria-label="Recorrer la reacción">
	<button type="button" class="chem-button chem-preset" onclick={() => bench.seek(0)}>
		<iconify-icon icon="tabler:player-skip-back" width="16" height="16" aria-hidden="true"></iconify-icon>
		Reactivos
	</button>
	<button type="button" class="chem-button chem-primary" onclick={() => bench.togglePlayback()}
		disabled={!bench.playing && !bench.chamberMixture?.maximum}>
		<iconify-icon icon={bench.playing ? 'tabler:player-pause' : 'tabler:player-play'} width="18" height="18" aria-hidden="true"></iconify-icon>
		{bench.playing ? 'Pausar reacción' : 'Animar reacción'}
	</button>
	<button type="button" class="chem-button chem-preset" onclick={() => bench.seek(100)}>
		<iconify-icon icon="tabler:player-skip-forward" width="16" height="16" aria-hidden="true"></iconify-icon>
		Productos
	</button>
</div>

<style>
	.playback { display: flex; flex-wrap: wrap; justify-content: center; gap: .25rem; }
	.playback .chem-button { min-block-size: 2.75rem; padding-inline: .53rem; font-size: .8rem; }
	.playback .chem-primary { min-inline-size: 8.5rem; }
	@media (max-width: 31rem) {
		iconify-icon { display: none; }
		.playback .chem-button { padding-inline: .35rem; }
		.playback .chem-primary { min-inline-size: 0; }
	}
</style>
