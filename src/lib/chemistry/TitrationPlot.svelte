<script lang="ts">
	import { formatDecimal, formatQuantity } from './format.js';

	let { curve, end, current, equivalence }: {
		curve: readonly { volume: number; pH: number }[];
		end: number;
		current?: { volume: number; pH: number };
		equivalence?: number;
	} = $props();

	const left = 6;
	const right = 444;
	const top = 8;
	const bottom = 174;
	const x = (volume: number) => left + volume / end * (right - left);
	const y = (pH: number) => bottom - Math.max(0, Math.min(14, pH)) / 14 * (bottom - top);
	const points = $derived(curve.map(point => x(point.volume).toFixed(2) + ',' + y(point.pH).toFixed(2)).join(' '));
	const markedEquivalence = $derived(equivalence !== undefined && equivalence <= end ? x(equivalence) : undefined);
</script>

<div class="titration-plot">
	<div class="plot-body">
		<div class="plot-y chem-mono" aria-hidden="true"><span>14</span><span>7</span><span>0</span></div>
		<svg viewBox="0 0 450 182" preserveAspectRatio="none" role="img"
			aria-label={current ? `Curva de titulación. pH ${formatQuantity(current.pH)} con ${formatDecimal(current.volume)} mililitros de base.`
				: 'Curva de titulación. pH en función del volumen de base añadida.'}>
			{#each [0, 7, 14] as tick (tick)}
				<line class:neutral={tick === 7} x1={left} x2={right} y1={y(tick)} y2={y(tick)} />
			{/each}
			<line x1={left} x2={left} y1={top} y2={bottom} />
			{#if markedEquivalence !== undefined}
				<line class="equivalence" x1={markedEquivalence} x2={markedEquivalence} y1={top} y2={bottom} />
			{/if}
			<polyline {points} />
			{#if current}
				<circle cx={x(current.volume)} cy={y(current.pH)} r="5.4" />
			{/if}
		</svg>
	</div>
	<div class="plot-x chem-mono" aria-hidden="true"><span>0</span><span>{formatDecimal(end / 2)}</span><span>{formatDecimal(end)}</span></div>
	<p class="chem-hint axis-name">Base añadida (mL)</p>
	{#if markedEquivalence !== undefined}
		<p class="chem-hint plot-key"><span aria-hidden="true"></span>Equivalencia a {formatDecimal(equivalence!)} mL</p>
	{/if}
</div>

<style>
	.titration-plot {
		margin-block-start: .55rem;
		padding: .55rem .64rem .5rem;
		border: 1px solid var(--lab-edge);
		border-radius: .6rem;
		background: var(--lab-recess);
	}
	.plot-body { display: grid; grid-template-columns: 1.6rem minmax(0, 1fr); align-items: stretch; }
	.plot-y { display: flex; flex-direction: column; justify-content: space-between; align-items: end; padding-block: .04rem; }
	.plot-x { display: flex; justify-content: space-between; gap: .4rem; margin-inline-start: 1.8rem; }
	.plot-x, .plot-y { color: var(--lab-dim); font-size: .75rem; }
	svg { inline-size: 100%; block-size: clamp(9rem, 18vw, 12rem); }
	line { stroke: #476062; stroke-width: 1; vector-effect: non-scaling-stroke; }
	.neutral { stroke: #658d83; stroke-dasharray: 3 4; }
	.equivalence { stroke: #eccfa0; stroke-width: 1.35; stroke-dasharray: 4 4; }
	polyline { fill: none; stroke: #a8f5ce; stroke-width: 2.3; stroke-linejoin: round; vector-effect: non-scaling-stroke; }
	circle { fill: #e3fff0; stroke: #2e735f; stroke-width: 2.2; vector-effect: non-scaling-stroke; }
	.axis-name { text-align: center; font-size: .76rem; }
	.plot-key { display: flex; gap: .48rem; align-items: center; margin-block-start: .32rem; font-size: .77rem; }
	.plot-key span { inline-size: .9rem; border-block-start: 2px dashed #eccfa0; }
</style>
