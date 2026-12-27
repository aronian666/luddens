<script lang="ts">
    import { getContext } from "svelte";
    import { goto } from "$app/navigation";
    import { resolve } from "$app/paths";
    import { MoleculeUnit } from "#lib/molecule/guided/unit.svelte.js";
    import ConceptLesson from "#lib/molecule/guided/ConceptLesson.svelte";
    import LewisIntro from "#lib/molecule/guided/LewisIntro.svelte";
    import LewisPractice from "#lib/molecule/guided/LewisPractice.svelte";
    import type { PageProps } from "./$types";
    let { data }: PageProps = $props();
    const unit = getContext<MoleculeUnit>(MoleculeUnit);
    let practicing = $state(false);
    function map() {
        void goto(resolve("/quimica/molecula"), { replace: true });
    }
</script>

<svelte:head><title>{data.lesson.title} · Moléculas · Luddens</title></svelte:head>
{#if data.lesson.id === "resonancia" || data.lesson.id === "geometria" || data.lesson.id === "polaridad" || data.lesson.id === "interacciones"}
    {#key data.lesson.id}
        <ConceptLesson topic={data.lesson.id} title={data.lesson.title} onexit={map}
            onscore={(score) => unit.score(data.lesson.id, score)} />
    {/key}
{:else if practicing}
    <LewisPractice
        topic={data.lesson.id}
        title={data.lesson.title}
        onexit={map}
        onscore={(score) => unit.score(data.lesson.id, score)}
    />
{:else}
    <LewisIntro topic={data.lesson.id} onplay={() => (practicing = true)} onexit={map} />
{/if}
