<script lang="ts">
    import DeliveryEffect from "#lib/campaign/DeliveryEffect.svelte";
    import OrderStrip from "#lib/campaign/OrderStrip.svelte";
    import { onMount, tick } from "svelte";
    import { QuestionDeck } from "#lib/campaign/deck.js";
    import RoundScore from "#lib/campaign/RoundScore.svelte";
    import RoundCelebration from "#lib/campaign/RoundCelebration.svelte";
    import { LewisRound } from "./lewis-round.svelte.js";
    import { colors, type Topic } from "./specimens.js";
    import LewisDrawing from "./LewisDrawing.svelte";
    import MoleculeStage from "./MoleculeStage.svelte";

    let {
        topic,
        title,
        onexit,
        onscore,
    }: { topic: Topic; title: string; onexit: () => void; onscore: (score: number) => void } = $props();
    let session = $state.raw<LewisRound>();
    let heading = $state<HTMLHeadingElement>();
    let input = $state<HTMLInputElement>();
    onMount(() => {
        let storage: Storage | undefined;
        try {
            storage = window.sessionStorage;
        } catch {
            /* The round also works in memory. */
        }
        const round = new LewisRound(topic, new QuestionDeck(storage, "luddens.molecules.v1." + topic + "."));
        session = round;
        const id = window.setInterval(() => round.update(), 100);
        return () => window.clearInterval(id);
    });
    $effect(() => {
        if (session?.finished || !session?.exercise) return;
        const q = session.exercise;
        void tick().then(() => {
            if (q.step === "count") input?.focus({ preventScroll: true });
            else heading?.focus({ preventScroll: true });
        });
    });
</script>

<main lang="es">
    {#if session?.finished}
        <RoundCelebration score={session.score} stars={session.stars} {onexit} />
    {:else if session}
        {@const round = session}
        {@const q = round.exercise}
        {@const m = q.m}
        {@const result = round.feedback}
        <div class="shell">
            <header>
                <button onclick={onexit}>← Mapa</button>
                <h1>{title}</h1>
                <time role="timer" class:urgent={round.seconds <= 15}>
                    {Math.floor(round.seconds / 60)}:{String(round.seconds % 60).padStart(2, "0")}
                </time>
            </header>
            {#if result}<DeliveryEffect correct={result.correct} points={result.points} multiplier={round.multiplier} />{/if}
            <RoundScore session={round} />
            <OrderStrip tickets={round.line.tickets} active={round.line.active.id} locked={!!round.feedback}
                select={id => round.line.select(id)} />
            {#key q}
                <form
                    onsubmit={(e) => {
                        e.preventDefault();
                        const score = round.submit(q);
                        if (score !== undefined) onscore(score);
                    }}
                >
                    <div class="summary">
                        <strong>{m.formula} <small>{m.name}</small></strong>
                        <span>Paso {q.index + 1} de {q.steps.length}</span>
                    </div>
                    <div class="steps" aria-hidden="true">
                        {#each q.steps as _, i}<i class:done={i <= q.index}></i>{/each}
                    </div>
                    <h2 bind:this={heading} tabindex="-1">{q.prompt}</h2>
                    {#if q.step === "count" || q.step === "center"}
                        <div class="pieces">
                            {#each [...new Set(m.symbols)].sort() as symbol}
                                {@const element = m.atoms.find((a) => a.specimen.element.symbol === symbol)!.specimen
                                    .element}
                                <div style:--color={colors[symbol]}>
                                    <b>{symbol} <small>× {m.symbols.filter((s) => s === symbol).length}</small></b>
                                    <p>
                                        {q.step === "count"
                                            ? element.valenceElectrons + " e⁻ por átomo"
                                            : "χ = " + element.electronegativity?.toLocaleString("es")}
                                    </p>
                                </div>
                            {/each}
                        </div>
                    {:else if q.final && result}
                        <div class="model"><MoleculeStage {m} site={0} /></div>
                    {:else}
                        <div class="drawing">
                            <LewisDrawing
                                {m}
                                orders={q.drawing.orders}
                                pairs={q.drawing.pairs}
                                action={q.action}
                                final={q.final || (q.step === "charge" && !!result)}
                                onpick={!result && q.action ? (i) => q.pick(i) : undefined}
                            />
                        </div>
                    {/if}
                    {#if q.action}
                        <div class="tools">
                            <strong>{q.remaining} e⁻ por repartir</strong>
                            <span>{m.center} · {q.centerElectrons}/8 e⁻</span>
                            <button type="button" disabled={!!result || !q.canUndo} onclick={() => q.undo()}>
                                ↶ Deshacer
                            </button>
                        </div>
                    {:else if q.step === "count"}
                        <label>
                            <input
                                aria-label="Total de electrones de valencia"
                                bind:this={input}
                                type="text"
                                inputmode="numeric"
                                pattern="[0-9]+"
                                maxlength="3"
                                value={q.choice}
                                disabled={!!result}
                                oninput={(e) => {
                                    e.currentTarget.value = e.currentTarget.value.replace(/\D/g, "");
                                    q.choice = e.currentTarget.value;
                                }}
                            /> e⁻
                        </label>
                    {:else if !q.final || !result}
                        <div class="choices">
                            {#each q.options as value}
                                <button
                                    type="button"
                                    aria-pressed={q.choice === value}
                                    disabled={!!result}
                                    class:right={!!result && q.answer === value}
                                    class:wrong={!!result && q.choice === value && !result.correct}
                                    onclick={() => (q.choice = value)}
                                >
                                    {value}
                                </button>
                            {/each}
                        </div>
                    {/if}
                    <div class="hint" role="status" aria-atomic="true">
                        {#if result}
                            <strong class:error={!result.correct}>
                                {result.correct
                                    ? "¡Correcto! +" + result.points + " puntos."
                                    : "Revisa la solución. Racha reiniciada."}
                            </strong>
                            <p>{result.text}</p>
                        {:else}
                            <p>{q.notice || q.hint}</p>
                        {/if}
                    </div>
                    <button class="submit" disabled={!q.ready || !!result}>Comprobar</button>
                </form>
            {/key}
        </div>
    {/if}
</main>

<style>
    main {
        min-height: 100dvh;
        color: var(--color-ink);
        background: var(--color-page);
    }
    .shell {
        width: min(100%, 36rem);
        margin: auto;
        padding: 0.8rem;
        display: grid;
        gap: 0.8rem;
    }
    header,
    .summary,
    .pieces,
    .choices,
    .tools,
    .steps {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        justify-content: space-between;
    }
    h1,
    h2 {
        font-size: 1.15rem;
        line-height: 1.25;
        font-weight: 750;
        text-wrap: balance;
        text-align: center;
    }
    time {
        color: var(--color-mint);
        font: 700 1.15rem var(--font-mono);
    }
    form {
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        gap: 0.7rem;
        text-align: center;
    }
    .summary strong {
        font-size: 1.25rem;
        text-align: left;
    }
    .summary span,
    small {
        font-size: 0.8rem;
        color: var(--color-muted);
        font-weight: 500;
    }
    .summary span {
        flex: none;
    }
    .steps i {
        background: var(--color-control);
        height: 0.3rem;
        border-radius: 0.3rem;
        flex: 1;
    }
    .steps .done {
        background: var(--color-mint);
    }
    .pieces {
        justify-content: center;
        margin-block: 0.7rem;
    }
    .pieces div {
        display: grid;
        gap: 0.35rem;
        flex: 1;
        background: #132431;
        padding: 1rem 0.25rem;
        border: 1px solid var(--color-line);
        border-radius: 1rem;
    }
    .pieces b {
        font-size: 1.7rem;
        color: var(--color);
    }
    .pieces p {
        font-size: 0.82rem;
        color: var(--color-muted);
    }
    button,
    input {
        min-height: 2.6rem;
        padding: 0.4rem 0.7rem;
        border: 1px solid var(--color-line);
        border-radius: 0.7rem;
        background: #152534;
        font-weight: 700;
        cursor: pointer;
        font-size: 0.86rem;
    }
    button:enabled:hover,
    input:focus {
        border-color: var(--color-mint);
    }
    button:disabled {
        cursor: default;
    }
    input {
        font: 700 1.5rem var(--font-mono);
        width: 6rem;
        cursor: text;
        text-align: center;
    }
    label {
        font-weight: 700;
        color: var(--color-mint);
    }
    .choices button {
        font-size: 1.2rem;
        flex: 1;
    }
    button[aria-pressed="true"],
    button.right,
    .submit {
        background: var(--color-mint);
        color: var(--color-page);
    }
    button.wrong {
        color: #ffc3cd;
        background: #712e44;
    }
    .submit {
        font-size: 1rem;
        min-height: 2.85rem;
        box-shadow: 0 4px #357461;
    }
    .submit:disabled,
    .tools button:disabled {
        opacity: 0.45;
    }
    .hint {
        min-height: 3rem;
        align-content: center;
        color: var(--color-muted);
        font-size: 0.92rem;
        line-height: 1.4;
    }
    .hint strong,
    .tools strong {
        color: var(--color-mint);
    }
    .hint .error,
    .urgent {
        color: #ff9ba8;
    }
    .tools {
        font-size: 0.85rem;
    }
    .drawing,
    .model {
        width: min(100%, clamp(19rem, 100dvh - 29rem, 26rem));
        margin: auto;
    }
    .model {
        height: clamp(12rem, 32dvh, 20rem);
    }
    @media (max-height: 780px), (max-width: 28rem) {
        .shell,
        form {
            gap: 0.45rem;
        }
        .shell {
            padding: 0.5rem;
        }
        .summary small {
            display: block;
        }
        .hint {
            font-size: 0.84rem;
        }
        h1,
        h2 {
            font-size: 1.05rem;
        }
        .tools button {
            padding: 0.25rem 0.45rem;
        }
    }
</style>
