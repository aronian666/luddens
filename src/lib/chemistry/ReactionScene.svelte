<script lang="ts">
	import { onMount } from 'svelte';
	import CameraControls from '#lib/atom/CameraControls.svelte';
	import type { AxisHandle } from '#lib/atom/axes.js';
	import { InteractionVisual } from './interaction-visual.js';
	import ReactionPlayback from './ReactionPlayback.svelte';
	import type { ReactionBench } from './reaction-bench.svelte.js';
	import type { ReactionStoryboard } from './reaction-storyboard.js';

	let { bench, storyboard, controls = true }: { bench: ReactionBench; storyboard: ReactionStoryboard; controls?: boolean } = $props();
	const id = $props.id();
	let canvas: HTMLCanvasElement;
	let visual = $state.raw<InteractionVisual>();
	let axes = $state.raw<AxisHandle[]>([]);
	let unavailable = $state(false);

	onMount(() => {
		let scene: InteractionVisual;
		try {
			scene = new InteractionVisual(canvas, handles => { axes = handles; }, 3.4);
		} catch {
			unavailable = true;
			return;
		}
		visual = scene;
		return () => {
			scene.dispose();
			visual = undefined;
		};
	});

	$effect(() => {
		const { atoms, bonds } = storyboard.at(bench.progress);
		visual?.drawReaction(atoms, bonds);
	});

</script>

<section class="reaction-3d" aria-label="Reacción 3D">
	{#if controls}<p class="chem-formula equation">{storyboard.equation}</p>{/if}
	<div class="reaction-stage">
		<div class="stage-image" role="img" aria-label={'Secuencia 3D de ' + storyboard.equation} aria-describedby={id + '-note'}>
			<canvas bind:this={canvas} aria-hidden="true"></canvas>
		</div>
		{#if unavailable}
			<p class="scene-message" role="status">La visualización 3D necesita WebGL 2. Puedes seguir el avance en la tabla de cantidades.</p>
		{:else if axes.length}
			<div class="camera-slot">
				<CameraControls {axes} orient={view => visual?.orient(view)} magnify={direction => visual?.magnify(direction)} />
			</div>
		{/if}
	</div>
	{#if controls}
		<div class="progress">
			<label class="chem-label" for={id + '-progress'}>Avance teórico de la reacción</label>
			<output class="chem-mono" for={id + '-progress'}>{Math.round(bench.progress)} %</output>
			<input id={id + '-progress'} class="chem-range" type="range" min="0" max="100" step="1" value={Math.round(bench.progress)}
				oninput={event => bench.seek(event.currentTarget.valueAsNumber)} />
		</div>
		<ReactionPlayback {bench} />
	{/if}
	<p id={id + '-note'} class="chem-hint">La escena ilustra una proporción balanceada y conserva sus átomos. El recorrido entre las dos estructuras es esquemático.</p>
</section>

<style>
	.reaction-3d { display:grid; gap:.48rem; margin-block: .45rem .7rem; }
	.equation { color:var(--lab-accent); font-size:clamp(.87rem, 2.2vw, 1.14rem); font-weight:650; }
	.reaction-stage {
		position:relative; block-size:clamp(17.5rem, 46dvh, 34rem); overflow:clip; border:1px solid #536589;
		border-radius:.72rem; content-visibility:auto; contain-intrinsic-block-size:auto 23rem;
		background:radial-gradient(ellipse at 48% 43%,#243752,#111c31 68%,#0b1526);
	}
	.stage-image, canvas { position:absolute; inset:0; inline-size:100%; block-size:100%; }
	canvas { display:block; cursor:grab; touch-action:none; }
	canvas:active { cursor:grabbing; }
	.camera-slot { position:absolute; inset:auto auto .3rem .25rem; inline-size:120px; block-size:153px; }
	.scene-message { position:absolute; inset:45% .8rem auto; color:var(--lab-dim); text-align:center; }
	.progress { display:grid; grid-template-columns:1fr auto; align-items:center; gap:.12rem .5rem; }
	.progress label { margin:0; }
	.progress output { color:var(--lab-accent); }
	.progress input { grid-column:1/-1; min-block-size:3rem; }
</style>
