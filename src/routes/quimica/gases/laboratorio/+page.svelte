<script lang="ts">
	import IdealGasWorkbench from '#lib/chemistry/IdealGasWorkbench.svelte';
	import { IdealGasLaboratory } from '#lib/chemistry/ideal-gas.svelte.js';
	import '#lib/chemistry/laboratory.css';

	const lab = new IdealGasLaboratory();
</script>

<svelte:head>
	<title>Laboratorio de gases ideales · Luddens</title>
	<meta name="description" content="Explora PV = nRT y observa cómo cambian la presión, el volumen, la temperatura o los moles de un gas ideal." />
</svelte:head>

<div class="chemistry-lab"><IdealGasWorkbench {lab} /></div>
