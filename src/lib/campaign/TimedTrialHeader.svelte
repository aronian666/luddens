<script lang="ts">
	import type { Snippet } from 'svelte';

	let { title, backHref, timer, progress, actions }: {
		title: string;
		backHref: string;
		timer?: { seconds: number; label: string };
		progress?: { value: number; max: number; label: string };
		actions?: Snippet;
	} = $props();
</script>

<header>
	<a href={backHref}>← Camino de aprendizaje</a>
	<div class="round-heading">
		<h1>{title}</h1>
		{#if actions || timer}
			<div class="round-actions">
				{@render actions?.()}
				{#if timer}
					<time role="timer" class:urgent={timer.seconds <= 15} aria-label={timer.seconds + ' segundos restantes'}>{timer.label}</time>
				{/if}
			</div>
		{/if}
	</div>
	{#if progress}<progress aria-label={progress.label} value={progress.value} max={progress.max}></progress>{/if}
</header>

<style>
	header { display:grid; gap:.5rem; }
	a { justify-self:start; min-block-size:2rem; display:inline-flex; align-items:center; color:var(--color-mint); font-size:.86rem; text-decoration:underline; }
	a:focus-visible { outline:2px solid var(--color-focus); outline-offset:3px; }
	.round-heading,.round-actions { display:flex; align-items:center; flex-wrap:wrap; gap:.35rem .75rem; }
	.round-heading { justify-content:space-between; }
	h1 { flex:1 1 12rem; min-inline-size:0; font-size:clamp(1.25rem,4vw,1.85rem); font-weight:650; line-height:1.15; }
	time { color:var(--color-mint); font:650 1.25rem var(--font-mono); }
	time.urgent { color:var(--color-warning); }
	progress { display:block; inline-size:100%; block-size:.36rem; appearance:none; border:0;
		border-radius:1rem; background:var(--color-control); accent-color:var(--color-mint); }
	progress::-webkit-progress-bar { border-radius:inherit; background:var(--color-control); }
	progress::-webkit-progress-value { border-radius:inherit; background:var(--color-mint); }
	progress::-moz-progress-bar { border-radius:inherit; background:var(--color-mint); }
</style>
