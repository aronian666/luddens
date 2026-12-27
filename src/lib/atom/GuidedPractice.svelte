<script lang="ts">
    import DeliveryEffect from "#lib/campaign/DeliveryEffect.svelte";
    import OrderStrip from "#lib/campaign/OrderStrip.svelte";
    import { tick, untrack } from "svelte";
    import { QuestionDeck } from "#lib/campaign/deck.js";
    import { kernelCores } from "./rounds.js";
    import QuantumOrbitals from "./QuantumOrbitals.svelte";
    import { QuantumQuestion, quantumFields } from "./quantum-question.svelte.js";
    import ElectronNotation from "./ElectronNotation.svelte";
    import GuidedTable from "./GuidedTable.svelte";
    import GuidedAtom from "#lib/atom/GuidedAtom.svelte";
    import RoundScore from "#lib/campaign/RoundScore.svelte";
    import RoundCelebration from "#lib/campaign/RoundCelebration.svelte";
    import Nuclide from "./Nuclide.svelte";
    import { topics, type TopicId } from "./atomic-unit.svelte.js";
    import { GuidedPracticeRound } from "./guided-practice.svelte.js";
    import { atomMatchRules } from "./match-atoms.js";

    let {
        topic,
        onscore,
        onexit,
    }: {
        topic: TopicId;
        onscore: (points: number) => void;
        onexit: () => void;
    } = $props();

    const particles = [
        ["protons", "Protones", "protón"],
        ["neutrons", "Neutrones", "neutrón"],
        ["electrons", "Electrones", "electrón"],
    ] as const;
    const deltas = [-1, 1] as const;
    let round = $state<GuidedPracticeRound>();
    const finished = $derived(round?.finished);
    let board = $state<HTMLDivElement>();
    let heading = $state<HTMLHeadingElement>();

    $effect(() => {
        const id = topic;
        let storage: Storage | undefined;
        try {
            storage = window.sessionStorage;
        } catch {
            /* Storage is optional. */
        }
        const draws = new QuestionDeck(storage, `luddens.atomic.practice.v1.${id}.`);
        round = untrack(() => new GuidedPracticeRound(id, draws));
    });

    $effect(() => {
        const session = round;
        if (!session || finished) return;
        const timer = window.setInterval(() => session.update(), 100);
        return () => window.clearInterval(timer);
    });

    $effect.pre(() => {
        if (finished || !round?.question) return;
        if (board?.contains(document.activeElement) || document.activeElement === document.body) {
            void tick().then(() => heading?.focus({ preventScroll: true }));
        }
    });

    function submit(question: GuidedPracticeRound["question"], index?: number) {
        const score = round?.answer(question, index);
        if (score !== undefined) onscore(score);
    }
</script>

{#if round?.finished}
    <RoundCelebration score={round.score} stars={round.stars} {onexit} />
{:else}
    <section
        class={[
            "mx-auto grid w-full grid-cols-1 gap-2 bg-page p-2 text-ink sm:gap-3 sm:p-4",
            topic === "tabla" || topic === "configuracion" ? "max-w-5xl" : "max-w-xl",
        ]}
    >
        <header class="flex items-center justify-between gap-2">
            <button type="button" class="atom-control text-sm text-mint" onclick={() => onexit()}>← Mapa</button>
            <h1 class="text-center text-lg leading-tight font-bold sm:text-xl">
                {topic === "construir" ? "Construir" : topics[topic].title}
            </h1>
            {#if round}
                <time
                    role="timer"
                    aria-label={round.seconds + " segundos restantes"}
                    class={["font-mono text-xl font-bold", round.seconds <= 15 ? "text-warning" : "text-mint"]}
                >
                    {Math.floor(round.seconds / 60)}:{String(round.seconds % 60).padStart(2, "0")}
                </time>
            {/if}
        </header>
        {#if round}
            {@const session = round}
            {@const question = session.question}
            {@const feedback = session.feedback}
            {#if feedback}<DeliveryEffect correct={feedback.points > 0} points={feedback.points} multiplier={session.multiplier} />{/if}
            <RoundScore {session} />
            <OrderStrip tickets={session.line.tickets} active={session.line.active.id} locked={!!session.feedback}
                select={id => session.line.select(id)} />
            <div bind:this={board} class="grid min-w-0 grid-cols-1 gap-2 text-center sm:gap-3">
                <h2 bind:this={heading} tabindex="-1" class="text-lg leading-tight font-bold text-balance sm:text-xl">
                    {#if question instanceof QuantumQuestion}
                        ¿Qué números tiene el último electrón de {question.electron.subshell}<sup>
                            {question.count}
                        </sup>?
                    {:else if "target" in question}
                        {@const target = question.target}
                        Forma {target.name.toLowerCase()}-{target.mass} neutro
                        <span class="block font-mono text-base text-mint">
                            Z = {target.protons} · A = {target.mass}
                        </span>
                    {:else if "cell" in question}
                        {#if question.prompt === "kernel"}
                            Escribe el kernel de {question.cell.atom.name.toLowerCase()}
                            <span class="block font-mono text-mint">
                                {question.cell.atom.symbol} · Z = {question.cell.atom.protons}
                            </span>
                        {:else if question.prompt === "configuration"}
                            ¿Qué átomo neutro tiene esta configuración?
                        {:else if question.prompt === "position"}
                            ¿Qué elemento corresponde a esta posición? <span class="block text-mint">
                                {question.cell.location}
                            </span>
                        {:else}
                            ¿Qué elemento tiene Z = {question.cell.atom.protons}?
                        {/if}
                    {:else}
                        {atomMatchRules[question.kind].prompt}
                    {/if}
                </h2>
                {#if question instanceof QuantumQuestion}
                    <div class="grid gap-2 rounded-2xl border border-selection bg-selected p-2">
                        <p class="font-bold">
                            {question.atom.name} · Z = {question.atom.protons} ·
                            <span class="font-mono text-xl text-mint">
                                {question.electron.subshell}<sup>{question.count}</sup>
                            </span>
                        </p>
                        {#if feedback}
                            <QuantumOrbitals {question} />
                        {:else}
                            <details>
                                <summary class="cursor-pointer text-sm text-mint">Ver configuración en Iguano</summary>
                                <ElectronNotation z={question.atom.protons} />
                            </details>
                        {/if}
                    </div>
                    {#each quantumFields as field}
                        <fieldset class="min-w-0" disabled={!!feedback}>
                            <legend class="mb-1 text-sm font-semibold">{field.label}</legend>
                            <div class="grid grid-flow-col auto-cols-fr gap-1">
                                {#each field.values as value}
                                    {@const picked = question.choices[field.key] === value}
                                    <button
                                        class="quantum"
                                        type="button"
                                        aria-pressed={picked}
                                        class:right={!!feedback && question.electron[field.key] === value}
                                        class:wrong={!!feedback && picked && question.electron[field.key] !== value}
                                        onclick={() => question.choose(field.key, value)}
                                    >
                                        {field.key === "ms"
                                            ? value > 0
                                                ? "↑ +½"
                                                : "↓ −½"
                                            : value > 0 && field.key === "ml"
                                              ? "+" + value
                                              : value}
                                    </button>
                                {/each}
                            </div>
                        </fieldset>
                    {/each}
                {:else if "target" in question}
                    {@const atom = session.atom!}
                    <div class="viewer">
                        <div class="readout" aria-live="polite" aria-atomic="true">
                            <strong class="text-mint">{atom.symbol}-{atom.mass}</strong>
                            <span>Z = {atom.protons}</span>
                            <span>A = {atom.mass}</span>
                            <span>Carga {atom.chargeLabel}</span>
                        </div>
                        <GuidedAtom
                            {atom}
                            focus="electrons"
                            mode="surface"
                            family="all"
                            playing={false}
                            cue={question.target.symbol + question.target.mass}
                            exploring={true}
                        />
                        <div class="controls">
                            {#each particles as [kind, label, singular]}
                                <fieldset class="min-w-0">
                                    <legend class="w-full text-xs font-semibold sm:text-sm">
                                        {label} <b class="font-mono text-base" data-kind={kind}>{atom[kind]}</b>
                                    </legend>
                                    <div class="grid grid-cols-2 gap-1">
                                        {#each deltas as delta}
                                            <button
                                                type="button"
                                                class="raised text-2xl"
                                                aria-label={`${delta < 0 ? "Quitar" : "Añadir"} un ${singular}`}
                                                aria-disabled={!session.canChange(kind, delta)}
                                                onclick={() => session.change(question, kind, delta)}
                                            >
                                                {delta < 0 ? "−" : "+"}
                                            </button>
                                        {/each}
                                    </div>
                                </fieldset>
                            {/each}
                        </div>
                    </div>
                {:else if "cell" in question && question.prompt === "kernel"}
                    {@const entry = session.entry}
                    {#key question}
                        <div class="grid gap-3">
                            <div
                                class="flex min-h-20 flex-wrap items-center justify-center gap-2 rounded-2xl border border-selection bg-selected p-3 font-mono text-2xl font-bold"
                                aria-live="polite"
                            >
                                {#if entry.core === undefined}
                                    <span class="text-base text-muted">Elige el punto de partida</span>
                                {:else if entry.core}
                                    <span class="text-mint">[{entry.core.symbol}]</span>
                                {:else if !entry.terms.length && !entry.level}
                                    <span class="text-base text-muted">Configuración completa</span>
                                {/if}
                                {#each entry.terms as term}
                                    <span>{term.name}<sup class="text-sky-300">{term.count}</sup></span>
                                {/each}
                                {#if entry.level}<span class="text-mint">
                                        {entry.level}{entry.letter || "…"}{#if entry.letter}<sup>?</sup>{/if}
                                    </span>{/if}
                            </div>
                            <fieldset disabled={!!feedback}>
                                <legend class="mb-2 w-full font-semibold">
                                    {entry.core === undefined ? "Gas noble o configuración completa" : entry.prompt}
                                </legend>
                                {#if entry.core === undefined}
                                    <div class="grid grid-cols-4 gap-2">
                                        {#each kernelCores as gas}
                                            <button
                                                class="raised"
                                                onclick={() => session.editKernel(question, gas.protons)}
                                            >
                                                [{gas.symbol}] <small class="block">{gas.protons} e⁻</small>
                                            </button>
                                        {/each}
                                        <button
                                            class="raised col-span-2"
                                            onclick={() => session.editKernel(question, 0)}
                                        >
                                            Desde 1s
                                        </button>
                                    </div>
                                {:else}
                                    <div class="grid grid-cols-4 gap-2">
                                        {#each entry.options as value}
                                            <button class="raised" onclick={() => session.editKernel(question, value)}>
                                                {value}
                                            </button>
                                        {/each}
                                    </div>
                                {/if}
                            </fieldset>
                            <button
                                class="atom-control justify-self-center text-mint"
                                disabled={!session.canUndo || !!feedback}
                                onclick={() => session.editKernel(question, "undo")}
                            >
                                ↶ Deshacer
                            </button>
                            <details>
                                <summary class="cursor-pointer text-sm text-mint">
                                    Ver configuración completa en Iguano
                                </summary>
                                <ElectronNotation z={question.cell.atom.protons} />
                            </details>
                        </div>
                    {/key}
                {:else if "cell" in question}
                    <div class:iguano={question.prompt === "configuration"}>
                        {#if question.prompt === "configuration"}
                            <ElectronNotation z={question.cell.atom.protons} />
                        {/if}
                        <GuidedTable
                            target={question.cell.atom.protons}
                            selected={feedback?.index}
                            answer={(z) => submit(question, z)}
                        />
                    </div>
                {:else}
                    {#key question}
                        <div
                            class="grid justify-items-center gap-2 rounded-2xl border border-selection bg-selected p-4 [--nuclide-size:3rem]"
                        >
                            <Nuclide atom={question.reference} showAtomicNumber />
                            <p class="font-mono text-sm">
                                Z = {question.reference.protons} · A = {question.reference.mass}
                            </p>
                        </div>
                        <fieldset class="grid min-w-0 grid-cols-3 gap-2 sm:gap-3">
                            <legend class="sr-only">Elige una respuesta</legend>
                            {#each question.options as option, index}
                                {@const right = feedback && index === question.correctIndex}
                                {@const wrong = !right && feedback?.index === index}
                                <button
                                    type="button"
                                    aria-disabled={!!feedback}
                                    class={[
                                        "relative grid min-h-20 place-items-center rounded-xl border-2 font-mono font-bold [--element-color:currentColor] [--nuclide-size:clamp(1.5rem,7vw,2.25rem)]",
                                        right
                                            ? "border-mint bg-selected text-mint"
                                            : wrong
                                              ? "border-rose-300 bg-panel text-rose-300"
                                              : "border-line bg-panel",
                                        !feedback && "cursor-pointer hover:border-mint",
                                    ]}
                                    onclick={() => submit(question, index)}
                                >
                                    <Nuclide atom={option} showAtomicNumber />
                                    {#if right || wrong}
                                        <span class="absolute top-0 right-1 text-sm" aria-hidden="true">
                                            {right ? "✓" : "×"}
                                        </span>
                                    {/if}
                                </button>
                            {/each}
                        </fieldset>
                    {/key}
                {/if}
                <div class="grid min-h-10 content-center text-sm text-muted">
                    <p role="status" aria-atomic="true">
                        {#if feedback}
                            <strong class={feedback.points ? "text-mint" : "text-rose-300"}>
                                {feedback.points
                                    ? `¡Correcto! +${feedback.points} puntos.`
                                    : "Incorrecto. Racha reiniciada."}
                            </strong>
                            {feedback.explanation}
                        {/if}
                    </p>
                    {#if !feedback && question instanceof QuantumQuestion}
                        <p>s = 0 · p = 1 · d = 2 · f = 3<br />De −ℓ a +ℓ, primero ↑ y luego ↓.</p>
                    {/if}
                    {#if !feedback && "cell" in question}
                        <p>
                            {question.prompt === "kernel"
                                ? "Usa el gas noble de mayor Z que no supere al elemento. Antes del neón, empieza desde 1s."
                                : question.prompt === "configuration"
                                  ? "Lee cada fila de izquierda a derecha. Suma los superíndices para obtener Z."
                                  : question.prompt === "position"
                                    ? "Busca la fila y cuenta las posiciones desde la izquierda."
                                    : "Después de Ba y Ra, sigue por las filas Ln y An."}
                        </p>
                    {/if}
                    {#if !feedback && "target" in question}
                        <p>Z cuenta los protones. A suma protones y neutrones. Iguala electrones y protones.</p>
                    {/if}
                </div>
                {#if question instanceof QuantumQuestion || "target" in question || ("cell" in question && question.prompt === "kernel")}
                    <button
                        type="button"
                        class="raised primary"
                        aria-disabled={!!feedback ||
                            (question instanceof QuantumQuestion && !question.complete) ||
                            ("cell" in question && !session.entry.complete)}
                        onclick={() => submit(question)}
                    >
                        Comprobar
                    </button>
                {/if}
            </div>
        {/if}
    </section>
{/if}

<style>
    .quantum {
        min-height: 2.65rem;
        background: var(--color-panel);
        border: 1px solid var(--color-line);
        border-radius: 0.65rem;
        font: 700 1.1rem var(--font-mono);
        cursor: pointer;
    }
    .quantum:enabled:hover {
        border-color: var(--color-mint);
    }
    .quantum[aria-pressed="true"],
    .quantum.right {
        background: var(--color-mint);
        color: var(--color-page);
    }
    .quantum.wrong {
        background: #782943;
        color: white;
    }

    .iguano {
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        gap: 0.5rem;
    }
    @media (min-width: 64rem) {
        .iguano {
            grid-template-columns: 15rem minmax(0, 1fr);
            align-items: center;
        }
    }
    .viewer {
        position: relative;
        isolation: isolate;
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        grid-template-rows: auto minmax(6rem, 1fr) auto;
        height: clamp(13.5rem, 100svh - 23.5rem, 27rem);
        border: 1px solid var(--color-line);
        border-radius: 1.25rem;
        background: radial-gradient(ellipse, var(--color-selected), var(--color-panel) 70%);
    }
    .readout,
    .controls {
        z-index: 1;
        display: grid;
        align-items: center;
    }
    .readout {
        grid-row: 1;
        grid-template-columns: repeat(4, auto);
        justify-content: space-evenly;
        padding-block: 0.5rem;
        font: 600 0.875rem/1.25rem var(--font-mono);
    }
    .controls {
        grid-row: 3;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: clamp(0.375rem, 2vw, 1rem);
        padding: 0 0.375rem 0.75rem;
    }
    [data-kind="protons"] {
        color: #ffaa66;
    }
    [data-kind="neutrons"] {
        color: #73bcdf;
    }
    [data-kind="electrons"] {
        color: var(--color-mint);
    }
    .raised {
        min-height: 2.75rem;
        border: 1px solid var(--color-selection);
        border-radius: 0.8rem;
        background: var(--color-selected);
        color: var(--color-mint);
        box-shadow:
            0 4px #102b25,
            inset 0 2px #ffffff12;
        font-weight: 800;
        cursor: pointer;
        touch-action: manipulation;
    }
    .primary {
        background: var(--color-mint);
        color: var(--color-page);
        box-shadow: 0 4px var(--color-selection);
        padding-inline: 1rem;
    }
    .raised[aria-disabled="true"] {
        opacity: 0.5;
        cursor: default;
    }
    @media (hover: hover) {
        .raised:not([aria-disabled="true"]):hover {
            border-color: var(--color-mint);
            filter: brightness(1.1);
        }
    }
    .raised:not([aria-disabled="true"]):active {
        transform: translateY(3px);
        box-shadow: none;
    }
    :is(button, h2):focus-visible {
        outline: 2px solid var(--color-focus);
        outline-offset: 3px;
    }
</style>
