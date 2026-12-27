<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import LaboratoryViews from '#lib/laboratory/LaboratoryViews.svelte';
	import MolarityWorkbench from '#lib/chemistry/MolarityWorkbench.svelte';
	import { MolarityLaboratory } from '#lib/chemistry/molarity.svelte.js';
	import PhWorkbench from '#lib/chemistry/PhWorkbench.svelte';
	import { PhLaboratory } from '#lib/chemistry/ph-laboratory.svelte.js';
	import '#lib/chemistry/laboratory.css';

	const ph = new PhLaboratory();
	const molarity = new MolarityLaboratory();
	const href = resolve('/quimica/soluciones/laboratorio');
	const origin = $derived(page.url.searchParams.get('desde'));
	const backHref = $derived(origin === 'neutralizacion' ? resolve('/quimica/neutralizacion')
		: origin === 'acidos' ? resolve('/quimica/acidos-bases') : resolve('/quimica/soluciones'));
	const suffix = $derived(origin === 'acidos' || origin === 'neutralizacion' ? '&desde=' + origin : '');
	const measuringMolarity = $derived(page.url.searchParams.get('vista') === 'molaridad');
</script>

<svelte:head>
	<title>{measuringMolarity ? 'Laboratorio de Molaridad' : 'Laboratorio de Disoluciones y pH'} · Luddens</title>
	<meta name="description" content={measuringMolarity
		? 'Prepara una solución y explora cómo cambian los moles por litro al diluirla.'
		: 'Usa agua como solvente y explora el pH al disolver, diluir o neutralizar ácidos y bases.'} />
</svelte:head>

{#snippet headerActions()}
	<LaboratoryViews views={[
		{ label: 'pH', href: href + '?vista=ph' + suffix, active: !measuringMolarity },
		{ label: 'Molaridad', href: href + '?vista=molaridad' + suffix, active: measuringMolarity }
	]} />
{/snippet}

{#if measuringMolarity}
	<MolarityWorkbench lab={molarity} {headerActions} {backHref} />
{:else}
	<div class="chemistry-lab"><PhWorkbench lab={ph} {headerActions} {backHref} /></div>
{/if}
