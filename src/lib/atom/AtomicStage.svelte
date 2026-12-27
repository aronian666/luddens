<script lang="ts">
    import { onMount } from "svelte";
    import { asset, resolve } from "$app/paths";
    import type { AssetPath } from "$app/types";
    import LessonVoice from "#lib/campaign/LessonVoice.svelte";
    import QuantumOrbitals from "./QuantumOrbitals.svelte";
    import { QuantumQuestion } from "./quantum-question.svelte.js";
    import ElectronNotation from "./ElectronNotation.svelte";
    import GuidedTable from "./GuidedTable.svelte";
    import GuidedAtom from "./GuidedAtom.svelte";
    import { AtomSandbox, topics, type TopicId } from "./atomic-unit.svelte.js";
    import type { OrbitalRepresentation } from "./model-visual.js";

    let {
        topic,
        onexit,
        onplay,
    }: {
        topic?: TopicId;
        onexit: () => void;
        onplay?: () => void;
    } = $props();

    const controls = [
        ["protons", "Protones", "protón"],
        ["neutrons", "Neutrones", "neutrón"],
        ["electrons", "Electrones", "electrón"],
    ] as const;
    const modes = [
        ["surface", "Aprender"],
        ["density", "Realista"],
    ] as const;
    const families = [
        ["all", "Todos"],
        ["s", "s · esferas"],
        ["p", "p · lóbulos"],
    ] as const;
    const lab = new AtomSandbox();
    const lesson = $derived(topic ? topics[topic] : undefined);
    let index = $state(0);
    let finished = $state(false);
    let player: LessonVoice;
    let muted = $state(false);
    let playing = $state(false);
    let progress = $state(0);
    let error = $state("");
    let fallback = $state(false);
    let mode = $state<OrbitalRepresentation>("surface");
    let family = $state<"all" | "s" | "p">("all");
    let nucleus = $state(false);
    let heading: HTMLHeadingElement;
    const shot = $derived(finished ? undefined : lesson?.shots[index]);
    const atom = $derived(shot ? shot.atom : lab.atom);
    const quantum = $derived(topic === "cuanticos" && shot ? new QuantumQuestion(atom) : undefined);
    const reference = $derived(shot ? shot.reference : lab.reference);
    const focus = $derived(shot?.focus ?? (nucleus ? "nucleus" : family === "all" ? "electrons" : "atom"));
    const exitLabel = "Volver al mapa";

    function play(position: number) {
        index = position;
        finished = false;
        player.play(asset(`audio/atomo/${topic}-${shot!.id}.mp3` as AssetPath));
    }
    function advance() {
        if (!lesson || !shot) return;
        if (index + 1 < lesson.shots.length) play(index + 1);
        else {
            lab.start(shot.atom, shot.reference);
            finished = true;
            heading.focus({ preventScroll: true });
        }
    }
    function practice() {
        player.stop();
        onplay?.();
    }
    onMount(() => {
        heading.focus({ preventScroll: true });
        if (lesson) play(0);
    });
</script>

<svelte:window
    onkeydown={(event) => {
        if (event.key === "Escape") onexit();
    }}
/>
<svelte:document
    onvisibilitychange={() => {
        if (document.hidden && playing) player.pause();
    }}
/>
<LessonVoice bind:this={player} bind:playing bind:progress bind:error {muted} onfinish={advance} />

<main class="scene" class:illustrated={mode === "surface"} lang="es">
    {#if quantum && shot}
        <div class="col-start-1 row-start-2 grid content-center justify-items-center gap-5 text-center">
            <p class="text-xl font-bold">{atom.name} · Z = {atom.protons}</p>
            <p class="font-mono text-5xl font-bold text-mint">
                {quantum.electron.subshell}<sup class="text-amber-200">{quantum.count}</sup>
            </p>
            <QuantumOrbitals question={quantum} cue={shot.id} {progress} />
            <p class="font-mono text-base font-bold">
                {#if shot.id === "nivel"}n = 2 · ℓ = 1
                {:else if shot.id === "orbital"}mℓ = −1, 0, +1
                {:else}mℓ = −1 · mₛ = −½{/if}
            </p>
        </div>
    {:else if topic === "kernel" && shot}
        <div class="col-start-1 row-start-2 grid content-center justify-items-center gap-4 text-center">
            <p class="text-xl font-bold">{atom.name} · Z = {atom.protons}</p>
            <ElectronNotation z={atom.protons} cue={shot.id} {progress} />
            <p
                class="font-mono text-2xl font-bold text-mint motion-safe:transition-opacity"
                class:opacity-0={progress < 0.35}
            >
                {#if shot.id === "inicio"}Desde 1s{:else}[Ne]{#if shot.id === "resto" && progress > 0.6}
                        3s<sup>1</sup>{/if}{/if}
            </p>
        </div>
    {:else if topic === "configuracion" && shot}
        <div class="col-start-1 row-start-2 grid content-center gap-3 px-2">
            <ElectronNotation z={atom.protons} cue={shot.id} {progress} />
            {#if shot.id === "neutro"}
                <GuidedTable cue={shot.id} target={progress > 0.55 ? atom.protons : 0} />
            {/if}
        </div>
    {:else if topic === "tabla" && shot}
        <div class="col-start-1 row-start-2 grid px-2">
            <GuidedTable cue={shot.id} target={shot.id === "grupo" && progress > 0.45 ? 16 : atom.protons} />
        </div>
    {:else}
        <GuidedAtom
            {atom}
            {reference}
            {focus}
            {mode}
            {playing}
            cue={shot?.id ?? "sandbox"}
            exploring={!shot}
            family={shot ? "all" : family}
            bind:fallback
        />
    {/if}
    <header>
        <div class="row">
            <button class="icon" aria-label={exitLabel} title={exitLabel} onclick={onexit}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5m7-7-7 7 7 7" /></svg>
            </button>
            <h1 tabindex="-1" bind:this={heading}>{shot ? lesson?.title : "Laboratorio libre"}</h1>
            {#if shot}
                <button class="skip" onclick={practice}>
                    Saltar animación <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="m6 5 9 7-9 7zM18 5v14" />
                    </svg>
                </button>
            {:else}
                <button
                    class="icon"
                    title="Reiniciar laboratorio"
                    aria-label="Reiniciar laboratorio"
                    onclick={() => {
                        lab.start();
                        family = "all";
                        nucleus = false;
                    }}
                >
                    <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 4v6h6M4 10a8 8 0 1 1 1 7" /></svg>
                </button>
            {/if}
        </div>
        {#if shot && lesson}
            <div
                class="segments"
                role="progressbar"
                aria-label="Introducción"
                aria-valuemin="0"
                aria-valuemax={lesson.shots.length}
                aria-valuenow={index + progress}
            >
                {#each lesson.shots as _, i}
                    <span><i style:transform={`scaleX(${i < index ? 1 : i === index ? progress : 0})`}></i></span>
                {/each}
            </div>
        {:else}
            <div class="row tools">
                {#if fallback}
                    <small>Esquema 2D</small>
                {:else}
                    <div class="group" role="group" aria-label="Representación del átomo">
                        {#each modes as [id, name]}
                            <button
                                aria-pressed={mode === id}
                                onclick={() => {
                                    mode = id;
                                    nucleus = false;
                                }}
                            >
                                {name}
                            </button>
                        {/each}
                    </div>
                {/if}
                <div class="group">
                    <button aria-pressed={nucleus} onclick={() => (nucleus = !nucleus)}>Núcleo</button>
                    <button aria-pressed={!!reference} onclick={() => lab.compare()}>Comparar</button>
                </div>
            </div>
        {/if}
    </header>
    <section aria-label={shot ? "Introducción" : "Mesa de experimentación"}>
        {#if (topic !== "tabla" && topic !== "configuracion" && topic !== "kernel" && topic !== "cuanticos") || !shot}
            <div class="samples" aria-live="polite">
                {#each reference ? [reference, atom] : [atom] as sample}
                    <div>
                        <strong>
                            {#if shot && !sample.electrons}Núcleo en construcción{:else}{sample.name}-{sample.mass}
                                {sample.charge ? `(${sample.symbol}${sample.nuclideCharge})` : ""}{/if}
                        </strong>
                        {#if !shot || reference}<p>
                                Z = {sample.protons} · A = {sample.mass}{!shot ? ` · Carga ${sample.chargeLabel}` : ""}
                            </p>{/if}
                        <p class="counts">
                            <span class="protons" class:highlight={focus === "protons"}>{sample.protons} p⁺</span>
                            <span class="neutrons" class:highlight={focus === "neutrons"}>{sample.neutrons} n⁰</span>
                            <span class="electrons" class:highlight={focus === "electrons"}>{sample.electrons} e⁻</span>
                        </p>
                    </div>
                {/each}
            </div>
        {/if}
        {#if shot}
            <div class="caption" aria-live="polite">
                <h2>{shot.title}</h2>
                <p>{shot.text}</p>
                {#if error}<p class="text-warning" role="status">{error}</p>{/if}
            </div>
            <div class="group playback" role="group" aria-label="Controles de animación">
                <button
                    class="icon"
                    aria-label="Narración"
                    aria-pressed={!muted}
                    title={muted ? "Activar sonido" : "Silenciar"}
                    onclick={() => (muted = !muted)}
                >
                    <svg aria-hidden="true" viewBox="0 0 24 24">
                        <path d="M3 9h4l5-5v16l-5-5H3z" /><path
                            d={muted ? "M16 10l5 5m0-5-5 5" : "M16 8q4 4 0 8M19 5q7 7 0 14"}
                        />
                    </svg>
                </button>
                <button
                    class="icon"
                    aria-label="Anterior"
                    title="Anterior"
                    disabled={!index}
                    onclick={() => play(index - 1)}
                >
                    <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m16 5-8 7 8 7" /></svg>
                </button>
                <button
                    class="icon primary"
                    aria-label={playing ? "Pausar" : "Reproducir"}
                    title={playing ? "Pausar" : "Reproducir"}
                    onclick={() => (playing ? player.pause() : error ? play(index) : player.play())}
                >
                    <svg aria-hidden="true" viewBox="0 0 24 24">
                        <path d={playing ? "M8 5v14m8-14v14" : "M6 4l13 8-13 8z"} />
                    </svg>
                </button>
                <button
                    class="icon"
                    aria-label="Siguiente"
                    title="Siguiente"
                    onclick={() => {
                        player.stop();
                        advance();
                    }}
                >
                    <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m8 5 8 7-8 7" /></svg>
                </button>
            </div>
        {:else}
            {#if !fallback && !nucleus}
                <div class="group" role="group" aria-label="Orbitales visibles">
                    {#each families as [id, name]}
                        <button aria-pressed={family === id} onclick={() => (family = id)}>{name}</button>
                    {/each}
                </div>
            {/if}
            <p class="note">
                {reference
                    ? "La muestra izquierda queda fija. Modifica la derecha."
                    : "Experimenta sin puntos. No todas las composiciones son estables."}
            </p>
            <div class="controls">
                {#each controls as [kind, name, singular]}
                    <fieldset>
                        <legend class={kind}>{name} · {atom[kind]}</legend>
                        <div class="group">
                            {#each [-1, 1] as delta}
                                {@const direction = delta < 0 ? -1 : 1}
                                <button
                                    class="icon"
                                    aria-label={`${delta < 0 ? "Quitar" : "Añadir"} un ${singular}`}
                                    disabled={!lab.canChange(kind, direction)}
                                    onclick={() => lab.change(kind, direction)}
                                >
                                    {delta < 0 ? "−" : "+"}
                                </button>
                            {/each}
                        </div>
                    </fieldset>
                {/each}
            </div>
            <div class="actions">
                {#if topic}
                    <button
                        onclick={() => {
                            family = "all";
                            nucleus = false;
                            play(0);
                        }}
                    >
                        Repetir intro
                    </button>
                    <button class="primary" onclick={practice}>Empezar ejercicios →</button>
                {:else}
                    <a href={resolve("/quimica/atomo/tabla-periodica")}>Tabla periódica</a>
                    <button class="primary" onclick={onexit}>Volver al mapa</button>
                {/if}
            </div>
        {/if}
    </section>
</main>

<style>
    .scene {
        position: relative;
        display: grid;
        min-height: 100dvh;
        grid-template-rows: auto minmax(10rem, 1fr) auto;
        grid-template-columns: minmax(0, 1fr);
        color: var(--color-ink);
        background: radial-gradient(ellipse at 50% 42%, #162639, #060d14 75%);
    }
    .illustrated {
        background:
            radial-gradient(#81f5cb13 1px, transparent 1px) center / 22px 22px,
            radial-gradient(ellipse at 50% 40%, #1d4350, var(--color-page) 73%);
    }
    header,
    section {
        position: relative;
        display: flex;
        align-items: center;
        flex-direction: column;
        gap: 0.8rem;
        padding: 0.75rem;
        pointer-events: none;
    }
    header {
        grid-area: 1 / 1;
        padding-top: max(0.7rem, env(safe-area-inset-top));
    }
    section {
        grid-area: 3 / 1;
        padding-bottom: max(1.3rem, env(safe-area-inset-bottom));
    }
    .row,
    .group,
    .controls,
    .actions {
        display: flex;
        align-items: center;
        gap: 0.4rem;
    }
    .row {
        width: 100%;
        max-width: 60rem;
        justify-content: space-between;
    }
    .tools,
    .actions,
    .controls {
        flex-wrap: wrap;
        justify-content: center;
    }
    h1 {
        font-size: clamp(0.96rem, 2.4vw, 1.25rem);
        font-weight: 750;
        line-height: 1.15;
    }
    .segments {
        width: 100%;
        display: flex;
        gap: 6px;
        max-width: 60rem;
    }
    .segments span {
        flex: 1;
        background: var(--color-line);
        border-radius: 4px;
        overflow: hidden;
    }
    .segments i {
        display: block;
        transform-origin: left;
        background: var(--color-mint);
        height: 5px;
    }
    .group {
        background: #0b161eee;
        border: 1px solid var(--color-line);
        border-radius: 1rem;
        gap: 0;
    }
    button,
    a {
        display: flex;
        align-items: center;
        justify-content: center;
        min-width: 44px;
        min-height: 44px;
        padding-inline: 0.8rem;
        border-radius: 0.9rem;
        cursor: pointer;
        font-size: 0.9rem;
        font-weight: 700;
        pointer-events: auto;
    }
    .skip {
        flex: none;
        gap: 0.25rem;
        color: var(--color-mint);
        border: 1px solid var(--color-selection);
        background: var(--color-panel);
    }
    .skip svg {
        width: 16px;
    }
    button:disabled {
        opacity: 0.35;
        cursor: default;
    }
    button:where(:enabled:hover),
    a:hover {
        background: var(--color-selected);
        color: var(--color-mint);
    }
    :is(button, a):focus-visible {
        outline: 2px solid var(--color-focus);
        outline-offset: 2px;
    }
    button[aria-pressed="true"]:not(.icon),
    .primary {
        background: var(--color-mint);
        color: var(--color-page);
    }
    .primary {
        box-shadow: 0 4px #459d81;
    }
    .primary:active {
        transform: translateY(3px);
        box-shadow: none;
    }
    .icon {
        padding: 0;
        font-size: 1.3rem;
    }
    svg {
        width: 21px;
        fill: none;
        stroke: currentColor;
        stroke-width: 1.9;
        stroke-linecap: round;
        stroke-linejoin: round;
    }
    .samples {
        width: 100%;
        display: flex;
        text-align: center;
        font-size: 0.9rem;
        color: var(--color-muted);
    }
    .samples > div {
        flex: 1;
    }
    .samples strong {
        color: var(--color-ink);
        font-size: 1.08rem;
    }
    .counts {
        display: flex;
        justify-content: center;
        gap: 0.85rem;
        font-weight: 700;
    }
    .highlight {
        border-bottom: 2px solid currentColor;
    }
    .protons {
        color: #ffaa66;
    }
    .neutrons {
        color: #73bcdf;
    }
    .electrons {
        color: var(--color-mint);
    }
    .caption {
        max-width: 42rem;
        text-align: center;
        color: #d7e5eb;
        font-size: clamp(1rem, 1.8vw, 1.22rem);
    }
    h2 {
        font-weight: 800;
        color: var(--color-ink);
        font-size: 1.24em;
    }
    .playback {
        gap: clamp(0.4rem, 2vw, 1rem);
        padding: 0.35rem 0.7rem 0.55rem;
    }
    .note,
    legend {
        color: var(--color-muted);
        font-size: 0.85rem;
        text-align: center;
    }
    legend {
        font-weight: 700;
        margin: auto;
    }
    fieldset .icon {
        flex: 1;
    }
    @media (max-width: 500px), (max-height: 700px) {
        header,
        section {
            gap: 0.45rem;
            padding-inline: 0.42rem;
        }
        button,
        a {
            font-size: 0.82rem;
            padding-inline: 0.5rem;
        }
        .samples,
        .note,
        legend {
            font-size: 0.78rem;
        }
        .samples strong {
            font-size: 0.94rem;
        }
        .controls,
        .tools {
            gap: 0.25rem;
        }
        .scene {
            grid-template-rows: auto minmax(8rem, 1fr) auto;
        }
    }
    @media (max-height: 530px) and (orientation: landscape) {
        .scene {
            grid-template-columns: 48% 52%;
        }
        section {
            grid-area: 1 / 2 / 4 / 3;
            justify-content: center;
        }
        .caption {
            font-size: 0.88rem;
        }
    }
</style>
