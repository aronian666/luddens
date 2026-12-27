<script lang="ts">
	import { asset } from '$app/paths';
	import { MolecularView } from './molecular-view.js';
	import type { Player } from './player.svelte.js';

	let { player, muted, reduced }: { player: Player; muted: boolean; reduced: boolean } = $props();
	let canvas = $state<HTMLCanvasElement>();
	let video = $state<HTMLVideoElement>();
	let failed = $state(false);
	let duration = $state(0);
	const scene = $derived(player.frame.action.scene);
	const time = $derived(reduced ? Math.round(player.time * 3) / 3 : player.time);
	const view = $derived(canvas ? new MolecularView(canvas) : undefined);
	const note = $derived(player.time < .32 ? 'Cian · Los protones atraviesan la membrana.'
		: player.time < .65 ? 'Naranja · Los protones impulsan el giro del rotor.'
		: 'Dorado · La proteína libera ATP.');

	$effect(() => {
		if (scene !== 'respiration') view?.draw(scene, time, player.gene);
	});

	$effect(() => {
		const clip = video;
		if (!clip) return;
		if (player.playing && !reduced) {
			void clip.play().catch(error => {
				if (error.name === 'NotAllowedError') {
					clip.muted = true;
					void clip.play();
				}
			});
		} else clip.pause();
		return () => clip.pause();
	});
	$effect(() => {
		if (!video || !duration) return;
		const target = time * duration;
		if (Math.abs(video.currentTime - target) > (player.playing && !reduced ? .2 : .025)) {
			video.currentTime = target;
		}
	});
</script>

<figure class="mx-auto w-full shrink-0 overflow-hidden rounded-2xl border border-line bg-[#020811]">
	{#if scene === 'respiration'}
		<video bind:this={video} bind:duration class="aspect-[8/5] w-full" playsinline preload="auto"
			src={asset('biology/atp-sintasa.mp4')} muted={muted || reduced}
			aria-label="ATP sintasa en la membrana interna mitocondrial"
			onerror={() => failed = true}>
			<track kind="captions" src={asset('biology/atp-sintasa.vtt')} srclang="es" label="Español" />
		</video>
		<figcaption class="p-3 text-center text-sm font-semibold text-mint">
			{failed ? 'No se pudo reproducir el vídeo de la ATP sintasa.' : note}
		</figcaption>
	{:else}
		<canvas width="960" height="600" class="block w-full" bind:this={canvas}
			aria-label={player.frame.action.title}>{player.frame.action.explanation}</canvas>
	{/if}
</figure>

<style>
	@media (min-width: 42rem) {
		figure { max-width: clamp(28rem, calc((100dvh - 25rem) * 1.6), 54rem); }
	}
	@media (min-width: 56rem) and (max-width: 65rem) {
		figure { max-width:100%; }
	}
</style>
