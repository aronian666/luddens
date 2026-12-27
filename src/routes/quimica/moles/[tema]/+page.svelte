<script lang="ts">
	import { resolve } from '$app/paths';
	import MolePractice from '#lib/moles/MolePractice.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

{#key data.level.id}
	<MolePractice level={data.level} examples={data.examples} backHref={resolve('/quimica/moles')}
		next={data.next && { title: data.next.title, href: resolve('/quimica/moles/[tema]', { tema: data.next.id }) }} />
{/key}
