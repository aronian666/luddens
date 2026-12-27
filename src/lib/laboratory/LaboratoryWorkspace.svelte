<script lang="ts">
	import type { Snippet } from 'svelte';

	let { title, backHref, backLabel = 'Camino', icon = 'tabler:atom-2', pane = $bindable('canvas'), headerActions, layers, canvas, inspector, tools,
		layersLabel, inspectorLabel = 'Propiedades' }: {
		title: string;
		backHref: string;
		backLabel?: string;
		icon?: string;
		pane?: 'layers' | 'canvas' | 'inspector';
		headerActions?: Snippet;
		layersLabel?: string;
		inspectorLabel?: string;
		layers: Snippet;
		canvas: Snippet;
		inspector?: Snippet;
		tools?: Snippet;
	} = $props();

	const id = $props.id();
	const panes = $derived([
		{ id: 'layers', name: layersLabel ?? 'Capas', icon: 'tabler:stack-2' },
		{ id: 'canvas', name: 'Mesa', icon: 'tabler:layout-grid' },
		...(inspector ? [{ id: 'inspector', name: inspectorLabel, icon: 'tabler:adjustments-horizontal' } as const] : [])
	] as const);
</script>

<main class="laboratory" aria-labelledby={id + '-title'}>
	<header class="top">
		<a class="breadcrumb" href={backHref}>
			<iconify-icon icon="tabler:arrow-left" width="17" height="17" aria-hidden="true"></iconify-icon>
			{backLabel}
		</a>
		<span class="divider" aria-hidden="true"></span>
		<div class="identity">
			<span class="mark" aria-hidden="true"><iconify-icon icon={icon} width="20" height="20"></iconify-icon></span>
			<h1 id={id + '-title'}>{title}</h1>
		</div>
		{#if headerActions}<div class="header-actions">{@render headerActions()}</div>{/if}
	</header>

	<nav class="mobile-nav" aria-label="Paneles del laboratorio">
		{#each panes as item (item.id)}
			<button type="button" aria-controls={id + '-' + item.id} aria-pressed={item.id === pane} onclick={() => pane = item.id}>
				<iconify-icon icon={item.icon} width="16" height="16" aria-hidden="true"></iconify-icon>{item.name}
			</button>
		{/each}
	</nav>

	<div class="work-area" class:has-inspector={Boolean(inspector)} data-pane={pane}>
		<aside class="layers" id={id + '-layers'} aria-label={layersLabel ?? 'Elementos de la mesa'}>{@render layers()}</aside>
		<section class="canvas" id={id + '-canvas'} aria-label="Mesa de trabajo">{@render canvas()}</section>
		{#if inspector}
			<aside class="inspector" id={id + '-inspector'} aria-label={inspectorLabel}>{@render inspector()}</aside>
		{/if}
	</div>
	{#if tools}
		<footer class="footer">
			<div class="tools" role="group" aria-label="Herramientas de la mesa">{@render tools()}</div>
		</footer>
	{/if}
</main>

<style>
	.laboratory {
		--workbench-base: #0f151e;
		--workbench-panel: #151d27;
		--workbench-border: #2b3a49;
		--workbench-muted: #9eafbd;
		--workbench-accent: #9bf1d1;
		display: grid;
		grid-template-rows: auto minmax(0, 1fr) auto;
		block-size: 100dvh;
		min-block-size: 22rem;
		background: var(--workbench-base);
		color: #eef5fa;
	}
	.top {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: .5rem 1.05rem;
		min-block-size: 4.1rem;
		padding: max(.65rem, env(safe-area-inset-top)) clamp(.8rem, 2vw, 1.5rem) .65rem;
		border-block-end: 1px solid var(--workbench-border);
		background: #151d27;
		z-index: 1;
	}
	.breadcrumb, .identity { display: flex; align-items: center; gap: .55rem; }
	.breadcrumb { min-block-size: 2.5rem; color: var(--workbench-muted); font-size: .78rem; font-weight: 600; }
	.breadcrumb:hover { color: var(--workbench-accent); }
	.divider { block-size: 1.55rem; border-inline-start: 1px solid var(--workbench-border); }
	.mark {
		display: grid; place-items: center; inline-size: 2rem; block-size: 2rem; border: 1px solid #395a56;
		border-radius: .55rem; background: #203632; color: var(--workbench-accent);
	}
	h1 { font-size: 1.01rem; font-weight: 680; letter-spacing: -.018em; }
	.header-actions { margin-inline-start: auto; }
	.work-area {
		display: grid;
		grid-template-columns: minmax(10.5rem, min(17rem, 26%)) minmax(0, 1fr);
		grid-template-areas: "layers canvas";
		min-block-size: 0;
	}
	.work-area.has-inspector {
		grid-template-columns: minmax(10.5rem, .68fr) minmax(0, 3fr) minmax(17.5rem, 1.03fr);
		grid-template-areas: "layers canvas inspector";
	}
	.layers, .inspector, .canvas { min-inline-size: 0; min-block-size: 0; }
	.layers, .inspector { overflow: auto; overscroll-behavior: contain; background: var(--workbench-panel); }
	.layers { grid-area: layers; border-inline-end: 1px solid var(--workbench-border); }
	.canvas { grid-area: canvas; display: grid; grid-template-rows: minmax(0, 1fr); }
	.inspector { grid-area: inspector; border-inline-start: 1px solid var(--workbench-border); }
	.footer {
		display: flex; justify-content: safe center; align-items: center; min-inline-size: 0;
		padding: .65rem .65rem max(.65rem, env(safe-area-inset-bottom));
		border-block-start: 1px solid var(--workbench-border); background: #131b25;
	}
	.tools {
		display: flex; flex-wrap: wrap; justify-content: center; gap: .25rem; min-inline-size: 0;
		padding: .3rem; border: 1px solid var(--workbench-border); border-radius: .75rem; background: #1a2531;
	}
	.mobile-nav { display: none; }

	@media (max-width: 56rem) {
		.laboratory { grid-template-rows: auto auto minmax(0, 1fr) auto; }
		.work-area, .work-area.has-inspector { grid-template-columns: minmax(0, 1fr); grid-template-areas: "canvas"; }
		.work-area[data-pane="layers"] { grid-template-areas: "layers"; }
		.work-area[data-pane="inspector"] { grid-template-areas: "inspector"; }
		.work-area:not([data-pane="layers"]) .layers, .work-area:not([data-pane="canvas"]) .canvas,
		.work-area:not([data-pane="inspector"]) .inspector { display: none; }
		.layers, .inspector { border: 0; }
		.mobile-nav { display: flex; border-block-end: 1px solid var(--workbench-border); background: var(--workbench-panel); }
		.mobile-nav button {
			display: flex; flex: 1; justify-content: center; align-items: center; gap: .35rem;
			min-block-size: 2.7rem; padding-inline: .3rem; color: var(--workbench-muted); font-size: .76rem; cursor: pointer;
		}
		.mobile-nav [aria-pressed='true'] { color: var(--workbench-accent); box-shadow: inset 0 -2px var(--workbench-accent); }
	}
	@media (max-width: 33rem) {
		.top { gap: .4rem .6rem; }
		.identity { flex: 1; }
	}
</style>
