<script lang="ts">
	import { resolve } from '$app/paths';
	import AtomDetailDialog from '#lib/atom/AtomDetailDialog.svelte';
	import { type PeriodicAtom } from '#lib/atom/elements.js';
	import PeriodicGrid from '#lib/laboratory/PeriodicGrid.svelte';
	import PeriodicTable from '#lib/laboratory/PeriodicTable.svelte';

	let detail: AtomDetailDialog;
	function inspect(atom: PeriodicAtom) {
		void detail.inspect(atom);
	}
</script>

<svelte:head>
	<title>Tabla periódica · Laboratorio de Átomo · Luddens</title>
	<meta name="description" content="Consulta la tabla periódica y examina la composición, las capas y los orbitales de cada elemento." />
</svelte:head>

<main class="catalog">
	<header class="top">
		<a class="back" href={resolve('/quimica/atomo')}>
			<iconify-icon icon="tabler:arrow-left" width="17" height="17" aria-hidden="true"></iconify-icon>
			Átomo
		</a>
		<span class="identity">
			<span class="mark" aria-hidden="true"><iconify-icon icon="tabler:atom-2" width="21" height="21"></iconify-icon></span>
			Laboratorio de Átomo
		</span>
	</header>
	<div class="catalog-body">
		<div class="catalog-heading">
			<div>
				<h1>Tabla periódica</h1>
				<p>Elige un elemento para ver su composición y sus electrones.</p>
			</div>
			<PeriodicTable label="Buscar elemento" onSelect={inspect} />
		</div>

		<PeriodicGrid onSelect={inspect} showNames opensDialog />
	</div>
</main>

<AtomDetailDialog bind:this={detail} />

<style>
	.catalog {
		min-block-size: 100dvh; color: #e7f0f5;
		background: radial-gradient(ellipse at 55% 0%, #1b3040 0, #101a25 34rem, #0d151f 66rem);
	}
	.top {
		display: flex; flex-wrap: wrap; align-items: center; gap: .55rem 1rem;
		min-block-size: 3.8rem; padding: .55rem clamp(.8rem, 2.5vw, 2.5rem);
		border-block-end: 1px solid #2c3e4b; background: #121d27;
	}
	.back, .identity { display: inline-flex; align-items: center; gap: .55rem; }
	.back { min-block-size: 2.75rem; padding-inline-end: .75rem; color: #b2c4ce; font-size: .8rem; font-weight: 630; }
	.back:hover { color: var(--color-mint); }
	.identity { color: #e6f0f4; font-size: .95rem; font-weight: 670; }
	.mark {
		display: grid; place-items: center; inline-size: 2.1rem; block-size: 2.1rem; border: 1px solid #365956;
		border-radius: .55rem; background: #203936; color: var(--color-mint);
	}
	.catalog-body { inline-size: min(100%, 106rem); margin-inline: auto; padding: clamp(.8rem, 2vw, 1.9rem); }
	.catalog-heading { display: flex; align-items: end; justify-content: space-between; flex-wrap: wrap; gap: .7rem 1rem; margin-block-end: .85rem; }
	h1 { color: #f0f7fa; font-size: clamp(1.5rem, 3.3vw, 2.35rem); font-weight: 690; letter-spacing: -.045em; line-height: 1.07; }
	.catalog-heading p { margin-block-start: .35rem; color: #b7c7d0; font-size: .84rem; }
	@media (max-width: 44rem) {
		.top { gap: .35rem .6rem; }
		.catalog-heading p { max-inline-size: 34ch; }
		.catalog-heading :global(.atom-control) { min-block-size: 2.75rem; }
	}
</style>
