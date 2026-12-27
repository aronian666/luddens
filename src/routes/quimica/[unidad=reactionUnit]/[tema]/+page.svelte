<script lang="ts">
    import { getContext } from "svelte";
    import { resolve } from "$app/paths";
    import { ReactionCourse, ReactionRound, courses } from "#lib/chemistry/reaction-course.svelte.js";
    import EquationTrial from "#lib/chemistry/EquationTrial.svelte";
    import ReactionExample from "#lib/chemistry/ReactionExample.svelte";
    import NumericTrial from "#lib/campaign/NumericTrial.svelte";
    import type { PageProps } from "./$types";

    let { data }: PageProps = $props();
    const unit = getContext<ReactionCourse>(ReactionCourse);
    const trials = unit.trials;
    const course = $derived(courses[data.course]);
    const level = $derived(data.lesson);
    const back = $derived(resolve("/quimica/[unidad=reactionUnit]", { unidad: data.course }) + "#" + level.id);
    let game = $state.raw<ReactionRound>();
    let calculating = $state(false);
</script>

<svelte:head><title>{level.title} · {course.title} · Luddens</title></svelte:head>

{#if calculating && "prompt" in level}
    {@const numeric = level}
    <NumericTrial level={numeric} round={trials.round(numeric.id)} backHref={back}
        bestStars={trials.bestStars(numeric.id)} onReplay={() => trials.start(numeric.id)}>
        {#snippet sample(question)}
            <p class="text-xl font-bold text-mint">{question.formula}</p>
            {#each question.measurements ?? [] as [label, value]}
                <p>{label} · <strong>{value}</strong></p>
            {/each}
        {/snippet}
        {#snippet solution(question)}<span>{question.solution}</span>{/snippet}
        {#snippet hint()}<p>{numeric.hint}</p>{/snippet}
    </NumericTrial>
{:else}
    <main lang="es" class="mx-auto grid min-h-dvh max-w-3xl content-start gap-5 p-4 text-ink sm:p-7">
        <header class="flex items-center justify-between font-bold">
            <a class="py-2 text-mint" href={back}>← {course.title}</a>
            {#if game}<time role="timer">{game.line.timeLabel}</time>{:else}<span>{course.title}</span>{/if}
        </header>
        {#if game && !("prompt" in level)}
            {@const round = game}
            {@const id = level.id}
            <EquationTrial game={round} {back} onScore={() => unit.record(id, round.stars)} />
        {:else}
            <h1 class="text-3xl font-extrabold">{level.title}</h1>
            <p class="leading-relaxed">{level.hint}</p>
            {#key level.id}<ReactionExample id={level.id} />{/key}
            <button class="rounded-2xl bg-mint p-4 font-bold text-page shadow-[0_4px_#437f72]"
                disabled={!trials.ready}
                onclick={() => {
                    if ("prompt" in level) {
                        trials.start(level.id);
                        calculating = true;
                    } else game = new ReactionRound(level.id);
                }}>
                {#if "prompt" in level && trials.round(level.id)?.running}Retomar turno
                {:else}Practicar · {"prompt" in level ? "4 min" : "2 min 30 s"}{/if} →
            </button>
        {/if}
    </main>
{/if}
