<script lang="ts">
    import { onMount, tick } from "svelte";
    import { asset } from "$app/paths";
    import type { AssetPath } from "$app/types";
    import LessonVoice from "#lib/campaign/LessonVoice.svelte";
    import { narration } from "./narration.js";
    import { gallery, colors, type Topic } from "./specimens.js";
    import MoleculeStage from "./MoleculeStage.svelte";
    import LewisDrawing from "./LewisDrawing.svelte";
    let { topic, onplay, onexit }: { topic: Topic; onplay: () => void; onexit: () => void } = $props();
    const m = $derived(gallery.find((item) => item.topic === topic)!);
    const shots = $derived(narration[topic]);
    let index = $state(0);
    let player: LessonVoice;
    let error = $state("");
    let muted = $state(false);
    let progress = $state(0);
    let playing = $state(false);
    let end = $state(false);
    let startButton = $state<HTMLButtonElement>();
    const shot = $derived(shots[index]);
    const phase = $derived(error || end ? 1 : progress);
    const orders = $derived(
        m.orders.map((order, i) => {
            if (shot.id === "centro") return phase > ((i + 1) * 0.8) / m.orders.length ? 1 : 0;
            if (shot.id === "enlaces") return phase > ((i + 1) * 0.65) / m.orders.length ? order : 1;
            return 1;
        }),
    );
    const pairs = $derived.by(() => {
        if (shot.id === "centro") return m.pairs.map(() => 0);
        if (shot.id === "enlaces") return m.outerPairs.map((n, i) => (i ? n - orders[i - 1] + 1 : n));
        let left = Math.ceil(phase * 1.6 * m.outerPairs.reduce((a, b) => a + b, 0));
        return m.outerPairs.map((n) => {
            const take = Math.min(n, left);
            left -= take;
            return take;
        });
    });
    function play(i: number) {
        index = i;
        end = false;
        player.play(asset(`audio/molecula/${topic}-${shot.id}.mp3` as AssetPath));
    }
    function next() {
        if (index + 1 < shots.length) play(index + 1);
        else {
            end = true;
            void tick().then(() => startButton?.focus({ preventScroll: true }));
        }
    }
    function practice() {
        player.stop();
        onplay();
    }
    onMount(() => play(0));
</script>

<svelte:document
    onvisibilitychange={() => {
        if (document.hidden && playing) player.pause();
    }}
/>
<LessonVoice bind:this={player} bind:playing bind:progress bind:error {muted} onfinish={next} />
<main lang="es">
    <header>
        <div class="line">
            <button onclick={onexit}>← Mapa</button>
            <strong>Método de Lewis</strong>
            <button onclick={practice}>Saltar intro »</button>
        </div>
        <div class="bars" aria-label={"Paso " + (index + 1) + " de " + shots.length}>
            {#each shots as _, i}<span>
                    <i style:transform={`scaleX(${i < index || end ? 1 : i === index ? progress : 0})`}></i>
                </span>{/each}
        </div>
        <h1>{m.name} · <b>{m.formula}</b></h1>
    </header>
    <div class="visual">
        {#if shot.id === "cuenta"}
            <div class="count">
                <div class="pieces">
                    {#each m.atoms as a}
                        {@const piece = a.specimen.element}
                        <div style:color={colors[piece.symbol]}>
                            <strong>{piece.symbol}</strong>
                            <small>{piece.valenceElectrons} e⁻</small>
                        </div>
                    {/each}
                </div>
                <p class:result={phase > 0.42}>{m.sum} e⁻</p>
            </div>
        {:else if shot.id === "hibridos"}
            <MoleculeStage {m} site={phase > 0.34 || end ? 0 : undefined} />
        {:else}
            <div class="drawing"><LewisDrawing {m} {orders} {pairs} final={shot.id === "pares" && phase > 0.65} /></div>
        {/if}
    </div>
    <section>
        {#if shot.id === "hibridos"}<b>{m.type} · {m.geometry.shape}</b>{/if}
        <div aria-live="polite">
            <h2>{shot.title}</h2>
            <p>{shot.text}</p>
            {#if error}<p role="status">{error}</p>{/if}
        </div>
        <div class="controls">
            {#if end}
                <button onclick={() => play(0)}>Repetir</button>
                <button class="primary" bind:this={startButton} onclick={practice}>Empezar ejercicios →</button>
            {:else}
                <button aria-pressed={!muted} aria-label="Narración" onclick={() => (muted = !muted)}>
                    {muted ? "Sin voz" : "Con voz"}
                </button>
                <button disabled={!index} aria-label="Anterior" onclick={() => play(index - 1)}>‹</button>
                <button
                    class="primary"
                    onclick={() => (playing ? player.pause() : error ? play(index) : player.play())}
                >
                    {playing ? "Pausar" : "Reproducir"}
                </button>
                <button
                    aria-label="Siguiente"
                    onclick={() => {
                        player.pause();
                        next();
                    }}
                >
                    ›
                </button>
            {/if}
        </div>
    </section>
</main>

<style>
    main {
        display: grid;
        grid-template-rows: auto minmax(13rem, 1fr) auto;
        min-height: 100dvh;
        color: var(--color-ink);
        background:
            radial-gradient(#81f5cb13 1px, transparent 1px) center / 22px 22px,
            radial-gradient(ellipse at 50% 40%, #1d4350, var(--color-page) 73%);
        text-align: center;
    }
    header,
    section {
        width: min(100%, 54rem);
        margin-inline: auto;
        padding: 1rem;
    }
    .line,
    .controls,
    .bars,
    .pieces {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 0.6rem;
    }
    .line {
        justify-content: space-between;
        font-size: clamp(0.85rem, 3vw, 1.2rem);
    }
    button {
        border-radius: 0.85rem;
        padding: 0.5rem 0.85rem;
        font-size: 0.9rem;
        font-weight: 700;
        background: #132432;
        border: 1px solid #43636c;
        cursor: pointer;
        min-height: 2.65rem;
        min-width: 2.65rem;
    }
    button:hover {
        border-color: var(--color-mint);
    }
    button:disabled {
        opacity: 0.4;
    }
    .primary {
        background: var(--color-mint);
        color: var(--color-page);
    }
    .bars {
        margin-block: 1rem;
    }
    .bars span {
        flex: 1;
        height: 0.3rem;
        background: #23414a;
        border-radius: 1rem;
        overflow: hidden;
    }
    i {
        display: block;
        height: 100%;
        background: var(--color-mint);
        transform-origin: left;
    }
    h1,
    h2 {
        font-size: clamp(1.4rem, 4vw, 2rem);
        font-weight: 750;
        letter-spacing: -0.025em;
    }
    b {
        color: var(--color-mint);
    }
    .visual {
        position: relative;
        container-type: size;
        display: grid;
        grid-template-rows: minmax(0, 1fr);
        min-width: 0;
    }
    .drawing {
        width: min(98cqw, 132cqh, 40rem);
        margin: auto;
    }
    .count {
        margin: auto;
        display: grid;
        gap: 1.5rem;
    }
    .pieces div {
        font: 700 clamp(1.5rem, 7vw, 3rem) var(--font-mono);
        display: grid;
        gap: 0.5rem;
        padding: 0.7rem;
        background: #101d2c;
        border: 1px solid;
        border-radius: 1rem;
    }
    .pieces div {
        min-width: clamp(4rem, 18vw, 7rem);
    }
    small {
        font-size: 0.9rem;
    }
    .count p {
        font: 700 clamp(1.1rem, 5vw, 2rem) var(--font-mono);
        opacity: 0;
    }
    .count .result {
        color: var(--color-mint);
        opacity: 1;
    }
    section {
        max-width: 42rem;
        display: grid;
        gap: 0.7rem;
        padding-bottom: max(1.5rem, env(safe-area-inset-bottom));
    }
    section p {
        font-size: clamp(0.95rem, 2.6vw, 1.15rem);
        line-height: 1.45;
        text-wrap: pretty;
    }
    @media (max-width: 29rem) {
        button {
            padding: 0.35rem 0.55rem;
            font-size: 0.8rem;
        }
        header {
            padding: 0.75rem 0.5rem;
        }
    }
    @media (prefers-reduced-motion: no-preference) {
        i {
            transition: transform 0.22s linear;
        }
        .count p {
            transition: opacity 0.4s;
        }
    }
</style>
