<script lang="ts">
	import { onMount } from 'svelte';
	import { AtpReaction } from './atp-reaction.js';
	import { AtpView } from './atp-view.js';
	import type { Player } from './player.svelte.js';

	let { player, reduced }: { player: Player; reduced: boolean } = $props();
	let canvas: HTMLCanvasElement;
	let overlay: HTMLCanvasElement;
	let view = $state.raw<AtpView>();
	const reverse = $derived(player.frame.action.scene === 'synthesis');
	const reaction = $derived(new AtpReaction(reduced ? Math.round(player.time*10)/10 : player.time, reverse));
	const steps = [
		{ name: 'Agua', back: 'ATP', time: 0 },
		{ name: 'Acercamiento', back: 'Separación', time: .34 },
		{ name: 'Enlaces', back: 'Enlaces', time: .49 },
		{ name: 'Transferencia', back: 'Transferencia', time: .64 },
		{ name: 'Productos', back: 'ADP', time: 1 }
	];
	onMount(() => {
		const stage = new AtpView(canvas, overlay);
		view = stage;
		return () => stage.dispose();
	});
	$effect(() => view?.update(reaction, reduced));
</script>

<figure>
	<div class="stage">
		<canvas bind:this={canvas} aria-label="Reacción del ATP en 3D. Arrastra para girar la vista." tabindex="0"
			onkeydown={(e) => {
				if (e.key === 'Home') view?.reset();
				if (e.key.startsWith('Arrow')) {
					e.preventDefault();
					view?.turn(e.key);
				}
			}}></canvas>
		<canvas class="overlay" bind:this={overlay} width="1200" height="750" aria-hidden="true"></canvas>
		<div class="labels" aria-hidden="true">
			{#if reaction.phase === 0}
				<span>ATP · 3 fosfatos</span><span>Agua · H₂O</span>
			{:else if reaction.phase === 4}
				<span>ADP · 2 fosfatos</span><span>Fosfato libre</span>
			{:else}
				<span>Último fosfato</span><span>Átomos del agua</span>
			{/if}
		</div>
		<div class="view-tools">
			<span>Arrastra para girar</span>
			<button onclick={() => view?.reset()}>Centrar vista</button>
		</div>
	</div>
	<figcaption aria-live="polite">{reaction.caption}</figcaption>
</figure>

<nav aria-label="Momentos de la reacción">
	{#each steps as step, i}
		{@const phase = reverse ? steps.length - i - 1 : i}
		<button aria-current={reaction.phase === phase ? 'step' : undefined}
			onclick={() => player.scrub(reverse ? 1 - steps[phase].time : step.time)}>
			{reverse ? steps[phase].back : step.name}
		</button>
	{/each}
</nav>

<style>
	figure { overflow:hidden; border:1px solid #2b4354; border-radius:1rem; background:#091b29; }
	.stage {
		position:relative; isolation:isolate; aspect-ratio:8/5; width:100%;
		background:radial-gradient(ellipse at 66% 46%,#103549 0,#081d2f 38%,#020811 84%);
	}
	canvas { width:100%; height:100%; position:absolute; inset:0; cursor:grab; }
	canvas:active { cursor:grabbing; }
	canvas:focus-visible { outline:2px solid var(--color-focus); outline-offset:-3px; }
	.overlay { pointer-events:none; }
	.labels,.view-tools {
		position:absolute; left:0; right:0; display:flex; align-items:center; justify-content:space-between;
		padding:.5rem .85rem; pointer-events:none; gap:.25rem; font-size:clamp(.72rem,1.4vw,.9rem);
	}
	.labels { top:0; font-weight:650; color:#ffd17b; }
	.labels span:last-child { color:#7bf8ea; }
	.labels span { background:#05121dbc; border-radius:.5rem; padding:.2rem .35rem; }
	.view-tools { bottom:0; color:#bfd0dd; padding-block:.1rem; }
	button { cursor:pointer; padding:.4rem; border-radius:.5rem; min-height:2.5rem; pointer-events:auto; }
	button:hover { color:var(--color-mint); }
	.view-tools button { text-decoration:underline; text-underline-offset:3px; }
	figcaption { padding:.65rem 1rem; color:#e3f5fa; font-size:.92rem; min-height:4.2rem; }
	nav { display:flex; justify-content:center; flex-wrap:wrap; gap:.2rem; font-size:.8rem; color:var(--color-muted); }
	[aria-current] { background:var(--color-selected); color:var(--color-mint); }
	@media(min-width:42rem) {
		figure { width:min(100%,clamp(27rem,calc((100dvh - 26rem)*1.6),55rem)); margin-inline:auto; }
	}
	@media(max-width:32rem) {
		.labels,.view-tools { padding-inline:.45rem; }
		figcaption { min-height:5.7rem; font-size:.87rem; }
		nav { gap:0; font-size:.74rem; }
		button { padding:.25rem; }
	}
</style>
