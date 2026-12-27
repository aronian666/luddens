<script lang="ts">
	import { onMount } from 'svelte';
	import type { AxisHandle } from './axes.js';
	import type { AtomVisual } from './atom-visual.js';
	import CameraControls from './CameraControls.svelte';
	import { ElectronSampling } from './electron-sampling.svelte.js';
	import type { AtomExplorer } from './explorer.svelte.js';
	import type { OrbitalRepresentation } from './model-visual.js';
	import { orbitalFamilies } from './orbital-colors.js';

	let { explorer }: { explorer: AtomExplorer } = $props();
	const sampling = new ElectronSampling();
	let representation = $state<OrbitalRepresentation>('surface');
	let family = $state<number>();
	let canvas: HTMLCanvasElement;
	let scene = $state.raw<AtomVisual>();
	let axes = $state.raw<AxisHandle[]>([]);
	let unavailable = $state(false);
	let reducedMotion = $state(false);
	let pixelsPerPm = $state(0);
	const samplingHintId = $props.id();
	const orbitals = $derived(family === undefined
		? explorer.visibleOrbitals : explorer.visibleOrbitals.filter(orbital => orbital.l === family));
	const hasElectrons = $derived(orbitals.length > 0);
	const ruler = $derived.by(() => {
		if (!pixelsPerPm) return;
		const limit = 68 / pixelsPerPm;
		const magnitude = 10 ** Math.floor(Math.log10(limit));
		const length = (limit >= 5 * magnitude ? 5 : limit >= 2 * magnitude ? 2 : 1) * magnitude;
		return { length, width: length * pixelsPerPm };
	});

	onMount(() => {
		let active = true;
		const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
		const updateMotion = () => {
			reducedMotion = motion.matches;
			if (reducedMotion) sampling.pause();
		};
		updateMotion();
		motion.addEventListener('change', updateMotion);
		void import('./atom-visual.js').then(({ AtomVisual }) => {
			if (!active) return;
			if (!canvas.getContext('webgl2', { alpha: true, antialias: true })) {
				unavailable = true;
				return;
			}
			scene = new AtomVisual(canvas, scale => pixelsPerPm = scale, handles => axes = handles);
		}).catch(() => { if (active) unavailable = true; });
		return () => {
			active = false;
			motion.removeEventListener('change', updateMotion);
			scene?.dispose();
		};
	});

	$effect(() => { scene?.update(explorer.atom, orbitals, representation); });
	$effect(() => { scene?.showSampleFrame(sampling.frame); });
	$effect(() => {
		if (!scene || !sampling.playing || reducedMotion) return;
		if (!hasElectrons) { sampling.pause(); return; }
		const timer = window.setInterval(() => { if (!document.hidden) sampling.advance(); }, 800);
		return () => window.clearInterval(timer);
	});
</script>

<div class="viewport" data-representation={representation}>
	<div class="scene" role="img" aria-label={(representation === 'surface'
		? 'Superficies orbitales de ' : 'Densidad de probabilidad de ') + explorer.atom.name}>
		<canvas bind:this={canvas} aria-hidden="true"></canvas>
	</div>

	{#if unavailable}
		<p class="notice" role="status">La vista 3D requiere WebGL 2. El modelo de anillos está disponible en 2D.</p>
	{:else if scene}
		{#if axes.length}
			<div class="camera">
				<CameraControls {axes} orient={view => scene?.orient(view)} magnify={step => scene?.magnify(step)} />
			</div>
		{/if}
		<div class="representation" role="group" aria-label="Representación orbital">
			<button type="button" aria-pressed={representation === 'surface'} onclick={() => representation = 'surface'}>Globo</button>
			<button type="button" aria-pressed={representation === 'density'} onclick={() => representation = 'density'}>Probabilidad</button>
		</div>
		<div class="families" role="group" aria-label="Subniveles visibles">
			<button type="button" aria-pressed={family === undefined} onclick={() => family = undefined}>Todos</button>
			{#each orbitalFamilies as option, index (option.symbol)}
				<button type="button" aria-label={'Orbitales ' + option.symbol} title={'Orbitales ' + option.symbol}
					aria-pressed={family === index} style:--family={option.color} onclick={() => family = index}>{option.symbol}</button>
			{/each}
		</div>
		{#if !hasElectrons}
			<p class="notice" role="status">No hay orbitales ocupados visibles.</p>
		{:else}
			<div class="sampling" role="group" aria-label="Muestras de electrones" aria-describedby={samplingHintId}>
				{#if !reducedMotion}
					<button type="button" onclick={() => sampling.playing ? sampling.pause() : sampling.play()}>
						<iconify-icon icon={sampling.playing ? 'tabler:player-pause' : 'tabler:player-play'} width="17" height="17" aria-hidden="true"></iconify-icon>
						{sampling.playing ? 'Pausar' : 'Animar electrones'}
					</button>
				{/if}
				<button type="button" aria-label="Siguiente muestra" title="Siguiente muestra"
					onclick={() => { sampling.pause(); sampling.advance(); }}>
					<iconify-icon icon="tabler:player-skip-forward" width="17" height="17" aria-hidden="true"></iconify-icon>
				</button>
				{#if sampling.frame !== undefined}
					<button type="button" aria-label="Ocultar muestras" title="Ocultar muestras" onclick={() => sampling.hide()}>
						<iconify-icon icon="tabler:eye-off" width="17" height="17" aria-hidden="true"></iconify-icon>
					</button>
				{/if}
			</div>
			<p class="caption" id={samplingHintId}>
				{#if sampling.frame !== undefined}
					Muestra {sampling.frame + 1} · Posiciones posibles
				{:else if representation === 'density'}
					Mayor densidad indica mayor probabilidad
				{:else}
					Muestras de posiciones posibles
				{/if}
			</p>
		{/if}
		{#if ruler}
			<div class="ruler" role="img" aria-label={'Escala de referencia de ' + ruler.length + ' picómetros'} title="Escala de referencia covalente"
				style:--ruler-width={ruler.width + 'px'}>
				<span>{ruler.length} pm</span>
			</div>
		{/if}
	{:else}
		<p class="notice" role="status">Cargando orbitales 3D…</p>
	{/if}
</div>

<style>
	.viewport {
		container-type: inline-size;
		position: relative;
		isolation: isolate;
		min-inline-size: 0;
		min-block-size: 0;
		block-size: 100%;
		overflow: clip;
		background: radial-gradient(circle, #37556463 .9px, transparent 1.2px) center / 20px 20px,
			radial-gradient(ellipse at center, #162c37, #0e1721 78%);
	}
	.scene, canvas { position: absolute; inset: 0; inline-size: 100%; block-size: 100%; }
	.viewport[data-representation="density"] { background: radial-gradient(ellipse at center, #172632, #0e1620 79%); }
	canvas { display: block; cursor: grab; }
	canvas:active { cursor: grabbing; }
	.representation, .families, .camera, .caption, .notice, .sampling, .ruler { z-index: 300; }
	.representation, .families {
		position: absolute; inset: .6rem auto auto .65rem;
		display: flex; gap: .2rem; padding: .2rem;
		border: 1px solid var(--workbench-border); border-radius: .55rem; background: #15212cee;
	}
	.families { inset-block-start: 3.5rem; }
	.representation button, .families button {
		min-block-size: 2.15rem; padding-inline: .55rem; border-radius: .34rem;
		color: var(--workbench-muted); font-size: .77rem; font-weight: 650; cursor: pointer;
	}
	.representation button[aria-pressed="true"] { background: #29423f; color: var(--workbench-accent); }
	.families button { min-inline-size: 1.9rem; color: var(--family, #d0e0eb); font-family: var(--font-mono); }
	.families button[aria-pressed="true"] {
		background: #263644;
		box-shadow: inset 0 -2px var(--family, var(--workbench-accent));
	}
	.camera { position: absolute; inset: 0; pointer-events: none; }
	.camera :global(button) { pointer-events: auto; }
	.notice {
		position: absolute; inset: 50% 1rem auto; transform: translateY(-50%);
		color: var(--workbench-muted); text-align: center; pointer-events: none;
	}
	.sampling {
		position: absolute; inset: auto auto .5rem 50%; transform: translateX(-50%);
		display: flex; gap: .2rem; padding: .2rem; border: 1px solid var(--workbench-border);
		border-radius: .58rem; background: #15212cee; white-space: nowrap;
	}
	.sampling button {
		display: flex; align-items: center; justify-content: center; gap: .3rem;
		min-inline-size: 2.25rem; min-block-size: 2.2rem; padding-inline: .4rem;
		border-radius: .36rem; color: var(--workbench-accent); font-size: .75rem; font-weight: 650; cursor: pointer;
	}
	.sampling button:enabled:hover { background: #29423f; }
	.sampling button:disabled { opacity: .45; cursor: default; }
	.ruler {
		position: absolute; inset: auto .75rem .55rem auto; display: grid; justify-items: center; gap: .15rem;
		padding: .18rem .45rem .3rem; border-radius: .35rem; background: #15212cee;
		color: #d8e8f1; font: .68rem var(--font-mono);
	}
	.ruler::after {
		content: ''; inline-size: var(--ruler-width); block-size: .26rem;
		border: 1px solid currentColor; border-block-start: 0;
	}
	.caption {
		position: absolute; inset: auto auto .55rem .65rem; padding: .28rem .48rem;
		border: 1px solid var(--workbench-border); border-radius: .35rem; background: #15212cee;
		color: var(--workbench-muted); font-size: .69rem; pointer-events: none;
	}
	@container (max-width: 34rem) { .sampling { inset-block-end: 2.5rem; } }
	@container (max-width: 26rem) {
		.caption { max-inline-size: calc(100% - 6rem); }
		.representation, .families { inset-inline-start: .4rem; }
		.families button { min-inline-size: 1.65rem; padding-inline: .3rem; }
	}
</style>
