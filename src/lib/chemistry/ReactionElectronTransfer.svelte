<script lang="ts">
	import type { ReactionExperiment } from './reaction-experiments.js';

	type Transfer = NonNullable<ReactionExperiment['transfer']>;
	let { transfer, progress }: { transfer: Transfer; progress: number } = $props();
	const signed = (value: number) => value > 0 ? '+' + value : String(value).replace('-', '−');
</script>

<section class="transfer" aria-label="Transferencia de electrones">
	<div class="rail">
		<div class="rail-label">
			<span>Cede electrones</span>
			<strong class="chem-mono">{transfer.electrons} e⁻ por reacción</strong>
			<span>Recibe electrones</span>
		</div>
		<div class="track" style:--advance={progress / 100} aria-hidden="true">
			<div class="trail"></div>
			<div class="marker chem-mono">{transfer.electrons} e⁻</div>
		</div>
	</div>
	<div class="halves">
		{@render half('Oxidación', transfer.oxidation, '#f7c29f')}
		{@render half('Reducción', transfer.reduction, '#9aead4')}
	</div>
	{#if transfer.note}<p class="chem-hint">{transfer.note}</p>{/if}
</section>

{#snippet half(title: string, half: Transfer['oxidation'], accent: string)}
	<div class="half" style:--half-accent={accent}>
		<div class="half-heading">
			<span class="atom chem-mono" aria-hidden="true">{half.symbol}</span>
			<div>
				<h3>{title}</h3>
				<p>{half.name}</p>
			</div>
		</div>
		<dl>
			<div>
				<dt>Número de oxidación</dt>
				<dd class="chem-mono">{signed(half.before)} → {signed(half.after)}</dd>
			</div>
			<div>
				<dt>Semirreacción</dt>
				<dd class="chem-formula">{half.equation}</dd>
			</div>
		</dl>
	</div>
{/snippet}

<style>
	.transfer {
		display: grid; gap: clamp(.7rem, 2vw, 1.2rem); min-inline-size: 0; padding: clamp(.65rem, 2vw, 1.4rem);
		border: 1px solid var(--lab-edge); border-radius: .75rem;
		background: radial-gradient(ellipse at 44% 0%, #24344a, #121c2b 74%);
	}
	.rail { display: grid; gap: .5rem; }
	.rail-label {
		display: grid; grid-template-columns: 1fr auto 1fr; align-items: baseline; gap: .2rem .5rem;
		color: var(--lab-dim); font-size: .77rem;
	}
	.rail-label span:last-child { text-align: end; }
	.rail-label strong { color: var(--lab-accent); font-size: .82rem; }
	.track { --marker: 3rem; position: relative; block-size: 2rem; }
	.track::before, .trail {
		content: ''; position: absolute; inset: 50% calc(var(--marker) / 2) auto; block-size: 2px;
		background: #657996;
	}
	.trail { background: var(--lab-accent); transform: scaleX(var(--advance)); transform-origin: left; }
	.marker {
		display: grid; place-items: center; position: absolute; inset-block: 0;
		inset-inline-start: calc((100% - var(--marker)) * var(--advance));
		inline-size: var(--marker); border: 1px solid var(--lab-accent);
		border-radius: 1rem; background: #263e50; color: var(--lab-accent); font-size: .84rem; font-weight: 700;
	}
	.halves { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr)); gap: .65rem; }
	.half {
		display: grid; align-content: start; gap: .75rem; min-inline-size: 0;
		padding: .8rem; border: 1px solid var(--lab-edge); border-radius: .65rem; background: var(--lab-recess);
	}
	.half-heading { display: flex; align-items: center; gap: .6rem; }
	.atom {
		flex: none; display: grid; place-items: center; inline-size: 2.55rem; block-size: 2.55rem;
		border: 1px solid var(--half-accent); border-radius: 50%; color: var(--half-accent);
		background: color-mix(in srgb, var(--half-accent) 9%, var(--lab-recess)); font-weight: 700;
	}
	.half-heading h3 { color: var(--half-accent); font-size: 1.02rem; }
	.half-heading p, dt { color: var(--lab-dim); font-size: .77rem; }
	dl { display: grid; gap: .55rem; }
	dd { overflow-wrap: anywhere; font-size: .88rem; }
	@media (max-width: 36rem) {
		.rail-label { grid-template-columns: 1fr 1fr; }
		.rail-label strong { grid-column: 1 / -1; grid-row: 1; justify-self: center; }
	}
</style>
