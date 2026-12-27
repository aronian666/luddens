<script lang="ts">
    import { getContext } from "svelte";
    import { goto } from "$app/navigation";
    import { resolve } from "$app/paths";
    import { AtomicUnit, topics } from "#lib/atom/atomic-unit.svelte.js";
    import AtomicStage from "#lib/atom/AtomicStage.svelte";
    import GuidedPractice from "#lib/atom/GuidedPractice.svelte";
    import type { PageProps } from "./$types";

    let { data }: PageProps = $props();
    const unit = getContext<AtomicUnit>(AtomicUnit);
    let practicing = $state(false);

    function map() {
        void goto(resolve("/quimica/atomo"), { replaceState: true });
    }
</script>

<svelte:head><title>{topics[data.topic].title} · Dentro del átomo · Luddens</title></svelte:head>

{#if !practicing}
    <AtomicStage topic={data.topic} onexit={map} onplay={() => (practicing = true)} />
{:else}
    <main class="min-h-dvh bg-page text-ink">
        <GuidedPractice topic={data.topic} onexit={map} onscore={(points) => unit.score(data.topic, points)} />
    </main>
{/if}
