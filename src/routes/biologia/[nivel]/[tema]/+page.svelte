<script lang="ts">
	import type { PageProps } from './$types';
	import Lab from '#lib/biology/biochemistry/Lab.svelte';
	import { topics } from '#lib/biology/biochemistry/catalog.js';
	let { data }: PageProps = $props();
</script>

<svelte:head><title>{topics[data.topic].title} · Biología · Luddens</title></svelte:head>
{#key data.topic}
	<Lab topic={data.topic} />
{/key}
