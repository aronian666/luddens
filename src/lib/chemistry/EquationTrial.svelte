<script lang="ts">
    import { tick } from "svelte";
    import { goto } from "$app/navigation";
    import type { AcidBaseRound } from "./acid-base.svelte.js";
    import type { ReactionRound } from "./reaction-course.svelte.js";
    import DeliveryEffect from "#lib/campaign/DeliveryEffect.svelte";
    import OrderStrip from "#lib/campaign/OrderStrip.svelte";
    import RoundScore from "#lib/campaign/RoundScore.svelte";
    import RoundCelebration from "#lib/campaign/RoundCelebration.svelte";

    let { game, back, onScore }: {
        game: AcidBaseRound | ReactionRound; back: string; onScore: () => void;
    } = $props();
    let heading = $state<HTMLHeadingElement>();

    $effect(() => {
        const round = game;
        if (!round || round.finished) return;
        const timer = setInterval(() => round.tick(), 100);
        return () => clearInterval(timer);
    });
    $effect(() => {
        if (game?.current && !game.finished) void tick().then(() => heading?.focus());
    });
</script>

    {#if game.finished}
        <RoundCelebration score={game.score} stars={game.stars} onexit={() => void goto(back)} />
    {:else}
        {@const round = game}
        {@const q = round.current}
        {@const locked = round.correct !== undefined}
        {#if locked}<DeliveryEffect correct={!!round.correct} points={round.points} multiplier={round.multiplier} />{/if}
        <RoundScore session={round} />
        <OrderStrip tickets={round.line.tickets} active={round.line.active.id} {locked}
            select={id => round.line.select(id)} notice={round.line.notice} />
        {#key q}
            <form class="grid gap-4 text-center" onsubmit={e => { e.preventDefault(); if (round.submit()) onScore(); }}>
                <h1 tabindex="-1" bind:this={heading}>{q.prompt}</h1>
                <p class="equation">{q.equation}</p>
                <p class="text-sm text-muted">Lee la reacción de izquierda a derecha.</p>
                <div class="grid grid-cols-2 gap-2">
                    {#each q.choices as choice}
                        <button type="button" disabled={locked} aria-pressed={round.choice === choice}
                            class:correct={locked && choice === q.expected}
                            class:wrong={locked && choice === round.choice && !round.correct}
                            onclick={() => round.choose(choice)}>{choice}</button>
                    {/each}
                </div>
                {#if locked}
                    <div role="status"><strong>{round.correct ? "¡Correcto!" : "Respuesta correcta"} · {q.expected}</strong>
                        <p>{q.explanation}</p></div>
                {:else}
                    <button class="primary" disabled={!round.choice}>Entregar</button>
                {/if}
            </form>
        {/key}
    {/if}

<style>
    h1 { font-size: clamp(1.5rem, 5vw, 2rem); font-weight: 800; line-height: 1.15; }
    .equation { text-align: center; font-size: clamp(1.08rem, 4.6vw, 1.7rem); font-weight: 750; color: var(--color-mint); }
    button { overflow-wrap:anywhere; padding: .7rem .9rem; border: 1px solid #49626c; border-radius: 1rem; font-weight: 700; background: #152631; cursor: pointer; }
    button:hover, button[aria-pressed="true"], .correct { background: #214c44; border-color: var(--color-mint); }
    button.wrong { background: #632c40; border-color: #ff919b; }
    button.primary { background: var(--color-mint); color: #102b28; box-shadow: 0 4px #437f72; }
    .primary:disabled { opacity: .45; }
</style>
