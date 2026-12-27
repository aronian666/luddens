<script lang="ts">
    import { getContext } from "svelte";
    import { resolve } from "$app/paths";
    import { goto } from "$app/navigation";
    import { NamingUnit } from "#lib/nomenclature/guided/unit.svelte.js";
    import { catalog } from "#lib/nomenclature/guided/catalog.js";
    import Diagram from "#lib/nomenclature/guided/Diagram.svelte";
    import WrittenLesson from "#lib/nomenclature/guided/WrittenLesson.svelte";
    import Practice from "#lib/nomenclature/guided/Practice.svelte";
    import type { PageProps } from "./$types";
    let { data }: PageProps = $props();
    const unit = getContext<NamingUnit>(NamingUnit);
    const lesson = $derived(data.lesson);
    let playing = $state(false);
    let index = $state(0);
    const example = $derived(lesson.guided ? lesson.examples[index] : undefined);
    const sample = $derived(catalog.find((c) => c.formula === example)!);
    const back = resolve("/quimica/nomenclatura");
</script>

<svelte:head><title>{lesson.title} · Nomenclatura · Luddens</title></svelte:head>
{#if !lesson.guided}
    {#key lesson.id}
        <WrittenLesson topic={lesson.id} title={lesson.title} {unit} {back} />
    {/key}
{:else if playing}
    <Practice
        {lesson}
        onscore={(n) => unit.score(lesson.id, n)}
        onexit={() => void goto(back + "#" + lesson.id, { replace: true })}
    />
{:else}
    <main lang="es">
        <header>
            <a href={back + "#" + lesson.id}>← Nomenclatura</a><button onclick={() => (playing = true)}>Ir a la práctica →</button>
        </header>
        <section>
            <div class="leading-relaxed">
                <div class="text-xs font-bold tracking-widest text-mint uppercase">Inorgánica · Ejemplo interactivo</div>
                <h1>{lesson.title}</h1>
                <p>{lesson.rule}</p>
                <h2>Cambia el ejemplo</h2>
                <div class="flex flex-wrap gap-2">
                    {#each lesson.examples as f, i}
                        <button aria-pressed={index === i} onclick={() => (index = i)}>{f}</button>
                    {/each}
                </div>
            </div>
            <div class="board"><Diagram {sample} topic={lesson.id} /></div>
            <div class="start">
                <button onclick={() => (playing = true)}>Practicar →</button><small>
                    3 min · Elige y entrega pedidos sin límite
                </small>
            </div>
        </section>
    </main>
{/if}

<style>
    main {
        min-height: 100dvh;
        background: radial-gradient(ellipse at 72% 43%, #153039, transparent 64%), #0b131b;
        padding: 1rem max(1rem, 5vw) 2rem;
        display: flex;
        flex-direction: column;
        color: var(--color-ink);
    }
    header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        width: min(100%, 68rem);
        margin: 0 auto;
        color: var(--color-muted);
        font-size: 0.9rem;
        font-weight: 600;
        gap: 0.4rem;
    }
    button,
    a {
        cursor: pointer;
        min-height: 2.8rem;
        display: inline-flex;
        align-items: center;
        justify-content: center;
    }
    header button {
        color: var(--color-mint);
    }
    section {
        margin: auto;
        display: grid;
        align-items: center;
        grid-template-columns: 1fr 1.12fr;
        gap: 2rem 5%;
        width: min(100%, 65rem);
        padding-top: 1rem;
    }
    h1 {
        font-size: clamp(2rem, 4vw, 3.2rem);
        font-weight: 730;
        letter-spacing: -0.035em;
        line-height: 1.1;
        margin: 0.8rem 0 1rem;
        text-wrap: balance;
    }
    p {
        color: #c0d1d6;
        font-size: 1.06rem;
    }
    h2 {
        margin: 1.4rem 0 0.6rem;
        font-weight: 650;
    }
    button[aria-pressed] {
        padding: 0.5rem 0.95rem;
        border-radius: 0.85rem;
        background: #152730;
        border: 1px solid #405660;
        font-weight: 650;
    }
    button[aria-pressed="true"] {
        color: var(--color-mint);
        background: #20423e;
        border-color: #8fe7cc;
    }
    .board {
        grid-column: 2;
        grid-row: 1/3;
        background:
            radial-gradient(#bce9ee14 1px, transparent 1px) 0 0/19px 19px,
            #0d1922;
        border: 1px solid #34525c;
        border-radius: 1.7rem;
        padding: clamp(1.1rem, 3vw, 2.7rem);
    }
    .start {
        display: grid;
        gap: 0.8rem;
        align-self: start;
        text-align: center;
        color: var(--color-muted);
    }
    .start button {
        background: #98efcc;
        color: #0c2b25;
        border-radius: 1rem;
        box-shadow: 0 4px #499777;
        font-weight: 750;
        min-height: 3.2rem;
    }
    button:hover,
    a:hover {
        filter: brightness(1.12);
    }
    @media (max-width: 50rem) {
        section {
            display: flex;
            flex-direction: column;
            align-items: stretch;
            gap: 1.1rem;
            max-width: 32rem;
        }
        p {
            font-size: 0.95rem;
        }
        h2 {
            margin-top: 1rem;
        }
        header {
            font-size: 0.82rem;
        }
        .board {
            padding: 1rem 0.75rem;
        }
        button[aria-pressed] {
            padding: 0.4rem 0.75rem;
        }
    }
</style>
