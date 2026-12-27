<script lang="ts">
	let { views }: { views: readonly { label: string; href: string; active: boolean }[] } = $props();
</script>

<nav aria-label="Vistas del laboratorio">
	{#each views as view (view.href)}
		<a href={view.href} aria-current={view.active ? 'page' : undefined}>{view.label}</a>
	{/each}
</nav>

<style>
	nav { display: flex; flex-wrap: wrap; gap: .3rem; }
	a {
		display: inline-flex; align-items: center; min-block-size: 2.75rem; padding: .35rem .65rem;
		border: 1px solid var(--workbench-border); border-radius: .5rem; color: var(--workbench-muted);
		font-size: .83rem; font-weight: 600;
	}
	a:hover, a[aria-current='page'] { border-color: var(--color-selection); color: var(--workbench-accent); }
	a[aria-current='page'] { background: var(--color-selected); text-decoration: underline; text-underline-offset: .24em; }
	@media (max-width: 32rem) {
		a { padding-inline: .43rem; font-size: .77rem; }
	}
</style>
