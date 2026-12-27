<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import LaboratoryViews from '#lib/laboratory/LaboratoryViews.svelte';
	import { ChemistryLaboratory } from '#lib/chemistry/laboratory.svelte.js';
	import { ReactionLaboratory } from '#lib/chemistry/reaction-laboratory.svelte.js';
	import PhasePanel from '#lib/chemistry/PhasePanel.svelte';
	import ReactionWorkbench from '#lib/chemistry/ReactionWorkbench.svelte';
	import '#lib/chemistry/laboratory.css';

	const lab = new ChemistryLaboratory();
	const experiments = new ReactionLaboratory();
	const href = resolve('/quimica/reacciones/laboratorio');

	const views = [
		{ id: 'reactions', label: 'Reacciones', href },
		{ id: 'redox', label: 'Redox', href: href + '?vista=redox' },
		{ id: 'reaction', label: 'Ecuación', href: href + '?vista=ecuacion' },
		{ id: 'solution', label: 'Disoluciones', href: href + '?vista=disoluciones' }
	] as const;

	const view = $derived.by(() => {
		if (page.url.hash === '#ecuacion') return 'reaction';
		if (page.url.hash === '#disoluciones') return 'solution';
		switch (page.url.searchParams.get('vista')) {
			case 'redox': return 'redox';
			case 'ecuacion': return 'reaction';
			case 'disoluciones': return 'solution';
			default: return 'reactions';
		}
	});
</script>

<svelte:head>
	<title>Laboratorio de Reacciones · Luddens</title>
	<meta name="description" content="Explora reacciones en 3D y la transferencia de electrones. Ajusta cantidades, balancea ecuaciones y estudia disoluciones." />
</svelte:head>

{#snippet headerActions()}
	<LaboratoryViews views={views.map(item => ({ ...item, active: item.id === view }))} />
{/snippet}

<div class="chemistry-lab">
	{#key view}
		{#if view === 'reaction' || view === 'solution'}
			<PhasePanel {lab} preparation={view} {headerActions} />
		{:else}
			<ReactionWorkbench lab={experiments} collection={view} {headerActions} />
		{/if}
	{/key}
</div>
