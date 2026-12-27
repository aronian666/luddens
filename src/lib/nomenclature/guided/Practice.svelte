<script lang="ts">
    import DeliveryEffect from "#lib/campaign/DeliveryEffect.svelte";
    import OrderStrip from "#lib/campaign/OrderStrip.svelte";
    import { onMount, tick } from "svelte";
    import { QuestionDeck } from "#lib/campaign/deck.js";
    import RoundScore from "#lib/campaign/RoundScore.svelte";
    import RoundCelebration from "#lib/campaign/RoundCelebration.svelte";
    import { NamingRound } from "./practice.svelte.js";
    import type { Lesson } from "./unit.svelte.js";
    let { lesson, onscore, onexit }: { lesson: Lesson; onscore: (n: number) => void; onexit: () => void } = $props();
    let game = $state.raw<NamingRound>();
    let heading = $state<HTMLHeadingElement>();
    onMount(() => {
        let storage: Storage | undefined;
        try {
            storage = localStorage;
        } catch {
            /* Play without a saved deck. */
        }
        game = new NamingRound(lesson.id, new QuestionDeck(storage, "luddens.naming.deck.v1."));
    });
    $effect(() => {
        const round = game;
        if (!round || round.finished) return;
        const timer = window.setInterval(() => round.tick(), 100);
        return () => window.clearInterval(timer);
    });
    $effect(() => {
        if (!game?.current || game.finished) return;
        void tick().then(() => heading?.focus({ preventScroll: true }));
    });
</script>

<main lang="es">
    {#if game?.finished}
        <RoundCelebration score={game.score} stars={game.stars} {onexit} />
    {:else if game}
        {@const round = game}
        {@const q = round.current}
        {@const locked = round.correct !== undefined}
        <section>
            <header>
                <button onclick={onexit}>← Mapa</button>
                <h1>{lesson.title}</h1>
                <time role="timer" class:text-warning={round.line.seconds <= 15}>{round.line.timeLabel}</time>
            </header>
            {#if locked}<DeliveryEffect correct={!!round.correct} points={round.points} multiplier={round.multiplier} />{/if}
            <RoundScore session={round} />
            <OrderStrip tickets={round.line.tickets} active={round.line.active.id} {locked}
                select={id => round.line.select(id)} notice={round.line.notice} />
            {#key q}
                <form
                    class="motion-safe:animate-spin-entry"
                    onsubmit={(e) => {
                        e.preventDefault();
                        if (round.submit()) onscore(round.score);
                    }}
                >
                    <h2 tabindex="-1" bind:this={heading}>{q.prompt}</h2>
                    <div class="source">{q.source}</div>
                    <p class="hint">{q.hint}</p>
                    {#each q.fields as field, i}
                        <fieldset disabled={locked}>
                            <legend>{field.label}</legend>
                            <div
                                class="choices"
                                class:wide={lesson.id === "acidos" ||
                                    lesson.id === "tradicional" ||
                                    lesson.id === "prefijos" ||
                                    (lesson.id === "stock" && !i)}
                            >
                                {#each field.options as choice}
                                    <button
                                        type="button"
                                        aria-pressed={choice === round.value(i)}
                                        class:good={locked && choice === field.correct}
                                        class:bad={locked && choice === round.value(i) && choice !== field.correct}
                                        onclick={() => round.choose(i, choice)}
                                    >
                                        {choice}
                                    </button>
                                {/each}
                            </div>
                        </fieldset>
                    {/each}
                    <div aria-live="polite" class="action">
                        {#if locked}
                            <div class="feedback" class:miss={!round.correct}>
                                <strong>{round.correct ? "¡Correcto!" : "La respuesta es"} {q.solution}</strong>
                                <p>{q.why}</p>
                            </div>
                        {:else}
                            {#if round.preview}<output>{round.preview}</output>{/if}
                            <button class="submit" disabled={!round.ready}>Entregar</button>
                        {/if}
                    </div>
                </form>
            {/key}
        </section>
    {/if}
</main>

<style>
    main {
        background: radial-gradient(ellipse at 50% 40%, #162e37, transparent 68%), #0b131b;
        min-height: 100dvh;
        color: var(--color-ink);
    }
    section {
        width: min(100%, 40rem);
        margin: auto;
        padding: 0.6rem 1rem 1.4rem;
    }
    header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.6rem;
        font-size: 0.95rem;
        text-align: center;
        font-weight: 650;
        margin-bottom: 0.5rem;
    }
    header button {
        color: var(--color-muted);
    }
    header time {
        color: #8be9d2;
    }
    form {
        text-align: center;
        margin-top: clamp(0.8rem, 3dvh, 2.2rem);
    }
    h2 {
        font-size: clamp(1.18rem, 3.8vw, 1.6rem);
        font-weight: 650;
        line-height: 1.2;
        outline: none;
        text-wrap: balance;
    }
    .source {
        font-size: clamp(1.65rem, 5.8vw, 2.6rem);
        line-height: 1.1;
        font-weight: 740;
        letter-spacing: -0.02em;
        color: #ffd09a;
        margin: 0.8rem auto;
        text-wrap: balance;
    }
    .hint {
        color: #b2c6cf;
        font-size: 0.92rem;
        text-wrap: balance;
    }
    fieldset {
        min-width: 0;
        margin-top: 0.85rem;
    }
    legend {
        font-weight: 600;
        margin: auto;
        padding: 0 0.5rem 0.35rem;
        color: #cedee6;
    }
    .choices {
        display: flex;
        gap: 0.52rem;
        align-items: stretch;
    }
    .choices.wide {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    button {
        min-height: 2.75rem;
        cursor: pointer;
    }
    button:disabled {
        cursor: default;
    }
    .choices button {
        flex: 1;
        min-width: 0;
        padding: 0.4rem 0.3rem;
        border: 1px solid #425661;
        box-shadow: 0 3px #263944;
        border-radius: 0.85rem;
        background: #1a2b36;
        font-weight: 600;
        line-height: 1.2;
        overflow-wrap: anywhere;
    }
    .choices:has(> :nth-child(5)) button:first-child {
        flex: 0 0 6rem;
    }
    .choices button:enabled:hover {
        border-color: #8fcdbc;
    }
    .choices button[aria-pressed="true"],
    .choices button.good {
        color: #a2f7d4;
        border-color: #7bdfbc;
        box-shadow: 0 3px #409c7e;
        background: #1d423c;
    }
    .choices button.bad,
    .feedback.miss {
        color: #ffbfbb;
        background: #43252b;
        border-color: #f2a299;
        box-shadow: none;
    }
    .action {
        margin-top: 1rem;
    }
    output {
        display: block;
        font-size: 1.18rem;
        font-weight: 600;
        margin-bottom: 0.8rem;
    }
    .submit,
    .feedback {
        width: 100%;
        border-radius: 1rem;
        background: #a2f7d4;
        box-shadow: 0 4px #409c7e;
        color: #0c2b25;
        font-weight: 750;
        padding: 0.7rem;
    }
    .submit:disabled {
        background: #2a414c;
        box-shadow: 0 4px #172833;
        color: #9bafb8;
    }
    .feedback {
        background: #1d423c;
        color: #b3f9d9;
        box-shadow: none;
    }
    .feedback p {
        font-weight: 500;
        font-size: 0.91rem;
    }
    @media (max-width: 31rem) {
        .choices button {
            font-size: 0.9rem;
        }
        .choices {
            gap: 0.4rem;
        }
        section {
            padding-inline: 0.75rem;
        }
        header {
            font-size: 0.85rem;
        }
        .hint {
            font-size: 0.84rem;
        }
        legend {
            font-size: 0.9rem;
        }
        .source {
            margin: 0.5rem auto;
        }
    }
</style>
