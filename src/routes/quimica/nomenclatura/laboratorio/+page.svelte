<script lang="ts">
    import { displayFormula } from "#lib/chemistry/format.js";
    import { resolve } from "$app/paths";
    import LaboratoryWorkspace from "#lib/laboratory/LaboratoryWorkspace.svelte";
    import { Explorer } from "#lib/nomenclature/guided/explorer.svelte.js";
    import { type Compound } from "#lib/nomenclature/guided/catalog.js";
    import Diagram from "#lib/nomenclature/guided/Diagram.svelte";
    const lab = new Explorer();
    const sample = $derived(lab.sample);
    const matches = $derived(lab.matches);
    let pane = $state<"layers" | "canvas" | "inspector">("canvas");
    function open(c: Compound) {
        lab.select(c);
        pane = "canvas";
    }
</script>

<svelte:head><title>Laboratorio de nomenclatura · Luddens</title></svelte:head>
<LaboratoryWorkspace
    title="Nomenclatura"
    backLabel="Inorgánica"
    backHref={resolve("/quimica/nomenclatura")}
    icon="tabler:tags"
    layersLabel="Catálogo"
    inspectorLabel="Nombres"
    bind:pane
>
    {#snippet layers()}
        <div class="panel">
            <div class="search">
                <input
                    type="search"
                    placeholder="Fe2O3, sulfato…"
                    aria-label="Buscar por fórmula o nombre"
                    bind:value={lab.query}
                />
                <select aria-label="Familia" bind:value={lab.filter}>
                    <option value="">Todas las familias</option>
                    {#each lab.families as f}<option>{f}</option>{/each}
                </select>
                <h2>{matches.length} {matches.length === 1 ? "compuesto" : "compuestos"}</h2>
            </div>
            {#each matches as c (c.formula)}
                <button class="sample" aria-pressed={c === sample} onclick={() => open(c)}>
                    <b>{c.formula}</b>
                    <small>{c.stock ?? c.classic ?? c.systematic}</small>
                </button>
            {:else}
                <p>Sin coincidencias.</p>
                <button
                    onclick={() => {
                        lab.query = "";
                        lab.filter = "";
                    }}
                >
                    Limpiar filtros
                </button>
            {/each}
        </div>
    {/snippet}
    {#snippet canvas()}
        <div class="canvas">
            <div class="center">
                <h2>{sample.family} · {lab.modes.find((m) => m.id === lab.mode)?.label}</h2>
                <Diagram {sample} topic={lab.mode} />
                {#if lab.related.length}
                    <div class="related">
                        Compara con
                        {#each lab.related as c}<button onclick={() => open(c)}>{c.formula}</button>{/each}
                    </div>
                {/if}
            </div>
        </div>
    {/snippet}
    {#snippet inspector()}
        <div class="panel info">
            <h2>Nombres de {sample.formula}</h2>
            {#each lab.modes as m}
                {#if m.name}
                    <button
                        aria-pressed={lab.mode === m.id}
                        onclick={() => {
                            lab.view(m.id);
                            pane = "canvas";
                        }}
                    >
                        <small>{m.label}</small>
                        {m.name}
                    </button>
                {/if}
            {/each}
            <h2>Cómo leer la fórmula</h2>
            <p>Por cada {sample.left} de {sample.symbol} hay {sample.right} de {displayFormula(sample.group)}.</p>
            {#if sample.acidName}
                <p>{sample.acidHint}</p>
                <p>
                    Las cargas sirven para formular el ácido. El dibujo no representa su grado de disociación en agua.
                </p>
            {:else if sample.nonmetalOxide}
                <p>En este óxido molecular, los subíndices indican los átomos de cada elemento en una molécula.</p>
            {:else}
                <p>
                    La parte positiva suma +{sample.state * sample.left} y la negativa suma −{sample.charge *
                        sample.right}. El compuesto es neutro.
                </p>
                {#if sample.complex && sample.right > 1}<p>
                        El {sample.right} después del paréntesis multiplica a todo el grupo {sample.anion}.
                    </p>{/if}
                {#if sample.classic}<p>{sample.traditionalHint}.</p>{/if}
            {/if}
            <a href={resolve("/quimica/nomenclatura/[tema]", { tema: lab.mode })}>Practicar este sistema →</a>
        </div>
    {/snippet}
    {#snippet tools()}
        {#each lab.modes as mode}
            {#if mode.name}<button
                    class="tool"
                    aria-pressed={lab.mode === mode.id}
                    onclick={() => {
                        lab.view(mode.id);
                        pane = "canvas";
                    }}
                >
                    {mode.label}
                </button>{/if}
        {/each}
        <button
            class="tool"
            disabled={!matches.some((c) => c !== sample)}
            onclick={() => {
                lab.random();
                pane = "canvas";
            }}
        >
            Al azar
        </button>
    {/snippet}
</LaboratoryWorkspace>

<style>
    .panel {
        display: grid;
        gap: 0.4rem;
        padding: 0 0.75rem 1rem;
    }
    .search {
        display: grid;
        gap: 0.5rem;
        position: sticky;
        top: 0;
        padding-top: 1rem;
        background: var(--workbench-panel);
    }
    select,
    input,
    button {
        display: block;
        min-width: 0;
        min-height: 2.75rem;
        border: 1px solid #354651;
        border-radius: 0.75rem;
        background: #1b2733;
        padding: 0.55rem 0.7rem;
        font-size: 0.87rem;
        text-align: left;
    }
    select,
    input {
        width: 100%;
    }
    button,
    select {
        cursor: pointer;
    }
    button {
        font-weight: 600;
        border-color: transparent;
    }
    button:hover:enabled,
    button[aria-pressed="true"] {
        border-color: #538b7a;
        background: #203c38;
        color: #aff9da;
    }
    button:disabled {
        color: #93a5af;
        cursor: default;
    }
    .sample b {
        font-size: 1.06rem;
    }
    small {
        display: block;
        color: #adbfcc;
        font-size: 0.81rem;
        font-weight: 500;
    }
    h2 {
        text-transform: uppercase;
        font-size: 0.76rem;
        letter-spacing: 0.09em;
        font-weight: 700;
        color: var(--workbench-muted);
        margin: 0.6rem 0 0.4rem;
    }
    .info h2 {
        margin-top: 1.35rem;
    }
    .info button {
        padding: 0.8rem;
        font-size: 0.97rem;
    }
    p {
        color: #c0d0dc;
        font-size: 0.92rem;
        margin-bottom: 0.5rem;
    }
    a {
        color: var(--workbench-accent);
        font-size: 0.9rem;
        padding: 0.7rem 0;
        font-weight: 600;
    }
    .canvas {
        overflow: auto;
        background:
            radial-gradient(#92c5cc1c 1px, transparent 1px) 0 0/22px 22px,
            radial-gradient(ellipse at 50% 40%, #19313b, #0b131c 78%);
        display: flex;
        padding: 1.2rem;
    }
    .center {
        margin: auto;
        text-align: center;
        width: 100%;
    }
    .center h2 {
        margin: 0 auto 1.25rem;
        color: #acd5e3;
    }
    .related {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 0.45rem;
        flex-wrap: wrap;
        color: var(--color-muted);
        font-size: 0.86rem;
        margin: 1.3rem auto 0;
    }
    .related button {
        color: var(--color-ink);
        border-color: #425363;
    }
    .tool {
        text-align: center;
        padding-inline: 0.9rem;
    }
    @media (max-width: 32rem) {
        .tool {
            font-size: 0.76rem;
            padding-inline: 0.35rem;
        }
        .canvas {
            padding: 1rem 0.8rem;
        }
        .related {
            margin-top: 0.85rem;
        }
    }
</style>
