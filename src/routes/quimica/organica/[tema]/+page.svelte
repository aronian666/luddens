<script lang="ts">
    import { resolve } from "$app/paths";
    import { getContext } from "svelte";
    import OrganicLesson from "#lib/organic/OrganicLesson.svelte";
    import { OrganicUnit } from "#lib/organic/unit.svelte.js";
    import type { PageProps } from "./$types";
    let { data }: PageProps = $props();
    const unit = getContext<OrganicUnit>(OrganicUnit);
</script>

<svelte:head><title>{data.lesson.title} · Orgánica · Luddens</title></svelte:head>
{#key data.lesson.id}
    <OrganicLesson lesson={data.lesson} {unit} backHref={resolve("/quimica/organica") + "#" + data.lesson.id} />
{/key}
