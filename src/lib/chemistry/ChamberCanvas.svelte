<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import { ChamberDynamics } from './chamber-dynamics.js';
	import { ChamberPainter, type PistonLayout } from './chamber-painter.js';
	import type { ChamberSpecimen } from './laboratory.svelte.js';

	let { specimen, temperatureK, playing, playback, particles, trails, electric, magnetic, hydrogen, label, piston, onStats, onReduceMotion }: {
		specimen: ChamberSpecimen;
		temperatureK: number;
		playing: boolean;
		playback: number;
		particles: boolean;
		trails: boolean;
		electric: boolean;
		magnetic: boolean;
		hydrogen: boolean;
		label: string;
		piston?: Snippet<[PistonLayout]>;
		onStats?: (collisions: number, bonds: number) => void;
		onReduceMotion: () => void;
	} = $props();

	let stage: HTMLDivElement;
	let canvas: HTMLCanvasElement;
	let painter = $state.raw<ChamberPainter>();
	let layout = $state.raw<PistonLayout>();
	let visible = $state(true);
	let documentVisible = $state(true);
	const scene = new ChamberDynamics();

	function paint() {
		painter?.draw(scene, specimen, { temperatureK, particles, trails, electric, magnetic, hydrogen });
	}

	function report() {
		onStats?.(scene.collisionCount, scene.hydrogenLinks.length);
	}

	function positionPiston() {
		if (piston && painter) layout = painter.pistonLayout(scene.ceiling, scene.gasFloor);
	}

	onMount(() => {
		const context = canvas.getContext('2d');
		if (!context) return;
		const viewport = new ChamberPainter(canvas, context);
		painter = viewport;
		const resize = new ResizeObserver(([entry]) => {
			if (!entry.contentRect.width || !entry.contentRect.height) return;
			viewport.resize(entry.contentRect.width, entry.contentRect.height, window.devicePixelRatio);
			paint();
			positionPiston();
		});
		resize.observe(stage);
		const media = window.matchMedia('(prefers-reduced-motion: reduce)');
		const updateMotion = () => { if (media.matches) onReduceMotion(); };
		const updateVisibility = () => documentVisible = !document.hidden;
		updateMotion();
		updateVisibility();
		media.addEventListener('change', updateMotion);
		document.addEventListener('visibilitychange', updateVisibility);
		const observer = 'oncontentvisibilityautostatechange' in stage ? undefined
			: new IntersectionObserver(([entry]) => visible = entry.isIntersecting);
		observer?.observe(stage);
		return () => {
			resize.disconnect();
			observer?.disconnect();
			media.removeEventListener('change', updateMotion);
			document.removeEventListener('visibilitychange', updateVisibility);
		};
	});

	$effect(() => {
		scene.configure(specimen);
		paint();
		positionPiston();
		report();
	});

	$effect(() => {
		if (!painter || !playing || !visible || !documentVisible || specimen.layers.length === 0) return;
		let previous = 0;
		let lastReport = 0;
		let frameId: number;
		const frame = (time: number) => {
			if (previous) scene.advance((time - previous) / 1000 * playback);
			previous = time;
			paint();
			if (time - lastReport >= 140) {
				report();
				lastReport = time;
			}
			frameId = requestAnimationFrame(frame);
		};
		frameId = requestAnimationFrame(frame);
		return () => cancelAnimationFrame(frameId);
	});
</script>

<div class="stage" class:gas-stage={Boolean(piston)} bind:this={stage}
	oncontentvisibilityautostatechange={event => visible = !event.skipped}>
	<div class="chamber-image" role="img" aria-label={label}><canvas bind:this={canvas} aria-hidden="true"></canvas></div>
	{#if piston && layout && layout.travel > 1}{@render piston(layout)}{/if}
	{#if specimen.layers.length === 0}<p class="no-specimen">Vista de partículas sin datos</p>{/if}
</div>

<style>
	.stage {
		position: relative;
		block-size: clamp(15.8rem, 29vw, 24rem);
		overflow: clip;
		content-visibility: auto;
		contain-intrinsic-block-size: auto 22rem;
		border: 1px solid #4e5b84;
		border-radius: .72rem;
		background:
			radial-gradient(ellipse at 51% 55%, #273962a0, transparent 76%),
			linear-gradient(90deg, #6c8ec118 1px, transparent 1px) center / 28px 28px,
			linear-gradient(#6c8ec118 1px, transparent 1px) center / 28px 28px,
			#0c1429;
		box-shadow: inset 0 0 2.3rem #070d1c94;
	}
	.chamber-image { position: absolute; inset: 0; }
	canvas { display: block; inline-size: 100%; block-size: 100%; }
	.gas-stage {
		block-size: clamp(16rem, 47dvh, 30rem);
		border-color: #344b60;
		background:
			radial-gradient(ellipse at center, #31536d57, transparent 73%),
			linear-gradient(#8ab3d214 1px, transparent 1px) center / 26px 26px,
			linear-gradient(90deg, #8ab3d214 1px, transparent 1px) center / 26px 26px,
			#101a28;
	}
	.no-specimen { position: absolute; inset: 45% 0 auto; padding: .5rem; color: #d5d8ec; text-align: center; font-size: .88rem; }
	@media (max-width: 56rem) {
		.gas-stage { block-size: clamp(15rem, 39dvh, 25rem); }
	}
</style>
