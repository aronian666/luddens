<script lang="ts">
    import { resolve } from "$app/paths";
    import LaboratoryWorkspace from "#lib/laboratory/LaboratoryWorkspace.svelte";
    import { MoleculeGallery } from "#lib/molecule/guided/unit.svelte.js";
    import { gallery, colors } from "#lib/molecule/guided/specimens.js";
    import { molecularShape } from "#lib/molecule/vsepr.js";
    import LewisDrawing from "#lib/molecule/guided/LewisDrawing.svelte";
    import MoleculeStage from "#lib/molecule/guided/MoleculeStage.svelte";

    const lab = new MoleculeGallery();
    const m = $derived(lab.sample);
    const site = $derived(m.hybrids[lab.site]);
    const pairs = $derived(site.orbitals.filter((o) => !o.neighbor).length);
    const neighbors = $derived(site.orbitals.length - pairs);
    const orbitalLabels = $derived([
        ...site.orbitals.map((o, i) =>
            o.neighbor ? "Enlace σ con " + o.neighbor.symbol + " " + o.neighbor.id : "Par libre " + (i - neighbors + 1),
        ),
        ...Array.from({ length: 4 - site.orbitals.length }, (_, i) => "Orbital p sin hibridar " + (i + 1)),
    ]);
    const modes = [
        ["lewis", "Lewis 2D"],
        ["learn", "Aprender 3D"],
        ["real", "Realista 3D"],
    ] as const;
    let pane = $state<"layers" | "canvas" | "inspector">("canvas");
    let search = $state("");
    const clean = (s: string) => s.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().trim();
    const results = $derived(gallery.filter((item) => clean(item.name + " " + item.formula).includes(clean(search))));
</script>

<svelte:head><title>Laboratorio de moléculas · Luddens</title></svelte:head>
<LaboratoryWorkspace
    title="Laboratorio de moléculas"
    backLabel="Mapa"
    backHref={resolve("/quimica/molecula")}
    bind:pane
    layersLabel="Moléculas"
    inspectorLabel="Hibridación"
    icon="tabler:circles-relation"
>
    {#snippet layers()}
        <div class="search">
            <h2>Catálogo <small>{results.length}</small></h2>
            <input type="search" aria-label="Buscar molécula" placeholder="Nombre o fórmula" bind:value={search} />
        </div>
        <div class="items">
            {#each results as item}
                <button
                    class="choice"
                    aria-pressed={item === m}
                    onclick={() => {
                        lab.select(item);
                        pane = "canvas";
                    }}
                >
                    <strong>{item.formula}</strong>
                    <small>{item.name}</small>
                </button>
            {:else}
                <p>Sin coincidencias.</p>
            {/each}
        </div>
    {/snippet}
    {#snippet canvas()}
        <div class="stage">
            <div class="heading">
                <span>
                    {lab.hybrid
                        ? "Hibridación · " + site.type
                        : lab.mode === "lewis"
                          ? "Estructura de Lewis"
                          : lab.mode === "real"
                            ? "Modelo compacto"
                            : "Geometría molecular"}
                </span>
                <h2>{m.name} <b>{m.formula}</b></h2>
                {#if lab.hybrid}
                    <p>
                        {site.symbol}
                        {site.id} · {lab.orbital === undefined ? "Todos los híbridos" : orbitalLabels[lab.orbital]}
                    </p>
                {:else}
                    <p>{m.geometry.shape}{m.angle ? " · " + m.angle + "°" : ""}</p>{/if}
            </div>
            <div class="model">
                {#if lab.mode === "lewis"}
                    <div class="diagram"><LewisDrawing {m} final /></div>
                {:else}
                    <MoleculeStage
                        {m}
                        real={lab.mode === "real"}
                        site={lab.hybrid ? lab.site : undefined}
                        orbital={lab.orbital}
                    />
                {/if}
            </div>
            <div class="legend">
                {#if lab.hybrid}
                    <div><span style="--dot:#61dfbb">Fase +</span><span style="--dot:#bd97f2">Fase −</span></div>
                    <p>Los colores indican las fases del orbital. Los puntos grises sitúan los núcleos.</p>
                {:else}
                    <div>
                        {#each [...new Set(m.symbols)] as symbol}
                            <span style:--dot={colors[symbol]}>{symbol}</span>
                        {/each}
                        {#if (lab.mode === "lewis" && m.pairs.some(Boolean)) || (lab.mode === "learn" && m.geometry.lonePairs.length)}
                            <span style="--dot:#ffcf77">Pares libres</span>
                        {/if}
                    </div>
                    <p>
                        {lab.mode === "lewis"
                            ? "Cada línea representa un par de electrones compartido."
                            : lab.mode === "real"
                              ? "Esferas de van der Waals · Tamaños relativos aproximados"
                              : "Arrastra para girar · Usa dos dedos o la rueda para acercar"}
                    </p>
                {/if}
            </div>
        </div>
    {/snippet}
    {#snippet inspector()}
        <div class="inspector">
            <section>
                <h2>Hibridación <b>{site.type}</b></h2>
                <div class="tabs">
                    {#each m.hybrids as s, i}
                        <button
                            aria-pressed={i === lab.site}
                            onclick={() => {
                                lab.selectSite(i);
                                if (!lab.hybrid) lab.toggleHybrid();
                            }}
                        >
                            {s.symbol}
                            {s.id}
                        </button>
                    {/each}
                </div>
                <p>
                    {neighbors}
                    {neighbors === 1 ? "enlace" : "enlaces"} σ + {pairs}
                    {pairs === 1 ? "par libre" : "pares libres"}
                </p>
                <strong>{site.orbitals.length} regiones · {site.type}</strong>
                <p>Un enlace doble o triple ocupa una sola región. Cada par libre ocupa otra.</p>
                <p>1 orbital s + {site.orbitals.length - 1} p → {site.orbitals.length} híbridos {site.type}</p>
                {#if site.type !== "sp³"}<p>
                        {site.type === "sp"
                            ? "Quedan dos orbitales p perpendiculares entre sí."
                            : "Queda un orbital p perpendicular al plano de los híbridos."}
                    </p>{/if}
                {#if neighbors > 1}<p>Forma local · {molecularShape(neighbors, pairs)}</p>{/if}
                <button
                    class="primary"
                    onclick={() => {
                        lab.toggleHybrid();
                        pane = "canvas";
                    }}
                >
                    {lab.hybrid ? "Volver a la molécula" : "Ver orbitales híbridos"}
                </button>
                {#if lab.hybrid}
                    <button
                        aria-pressed={lab.orbital === undefined}
                        onclick={() => {
                            lab.isolate();
                            pane = "canvas";
                        }}
                    >
                        Todos los híbridos
                    </button>
                    {#each orbitalLabels as label, i}
                        <button
                            aria-pressed={lab.orbital === i}
                            onclick={() => {
                                lab.isolate(i);
                                pane = "canvas";
                            }}
                        >
                            {label}
                        </button>
                    {/each}
                {/if}
            </section>
            <section>
                <h2>Lewis <b>{m.total} e⁻</b></h2>
                <p>Electrones de valencia {m.charge ? "con ajuste de carga" : ""}</p>
                <strong>{m.sum}</strong>
                <p>Enlaces · {m.bonds.length} σ y {m.pi} π</p>
                <p>
                    {m.pi
                        ? "Los enlaces π se forman con orbitales p sin hibridar."
                        : "Cada enlace simple comparte dos electrones."}
                </p>
                {#if m.charge}<p>Carga formal del {m.center} · {m.charge > 0 ? "+1" : "−1"}</p>{/if}
                {#if m.topic}<a href={resolve("/quimica/molecula/[tema]", { tema: m.topic })}>
                        Practicar este tipo de enlace →
                    </a>{/if}
            </section>
        </div>
    {/snippet}
    {#snippet tools()}
        {#each modes as [id, title]}
            <button
                aria-pressed={lab.mode === id && !lab.hybrid}
                onclick={() => {
                    lab.view(id);
                    pane = "canvas";
                }}
            >
                {title}
            </button>
        {/each}
        <button
            aria-pressed={lab.hybrid}
            onclick={() => {
                lab.toggleHybrid();
                pane = "canvas";
            }}
        >
            Híbridos
        </button>
    {/snippet}
</LaboratoryWorkspace>

<style>
    button,
    input {
        border: 1px solid var(--color-line);
        background: #101b26;
        color: var(--color-ink);
        padding: 0.55rem 0.8rem;
        border-radius: 0.65rem;
        cursor: pointer;
        font-size: 0.84rem;
        font-weight: 650;
        min-width: 0;
    }
    button:hover,
    input:focus {
        border-color: var(--color-mint);
    }
    button[aria-pressed="true"] {
        color: var(--color-mint);
        background: #1a3936;
        border-color: #47867b;
    }
    button.primary {
        background: var(--color-mint);
        color: var(--color-page);
    }
    .search {
        position: sticky;
        top: 0;
        background: var(--workbench-panel);
        padding: 0.95rem 0.75rem;
        display: grid;
        gap: 0.7rem;
        border-bottom: 1px solid var(--color-line);
    }
    input {
        width: 100%;
        cursor: text;
    }
    h2 {
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-weight: 740;
        line-height: 1.25;
    }
    p,
    small {
        color: var(--color-muted);
        font-size: 0.82rem;
        line-height: 1.5;
        font-weight: 450;
    }
    .items {
        display: grid;
        padding: 0.5rem;
        gap: 0.2rem;
    }
    .choice {
        background: transparent;
        border-color: transparent;
        text-align: left;
        display: grid;
        gap: 0.1rem;
    }
    .choice strong {
        font-size: 1.04rem;
    }
    .choice small {
        font-size: 0.74rem;
    }
    .stage {
        display: grid;
        grid-template-rows: auto minmax(0, 1fr) auto;
        min-height: 0;
        text-align: center;
        background:
            radial-gradient(#81f5cb14 1px, transparent 1px) center / 22px 22px,
            radial-gradient(ellipse at center, #1a3d4b, #08111b 78%);
    }
    .heading,
    .legend {
        padding: clamp(0.6rem, 2.5vh, 1.6rem) 0.5rem;
    }
    .heading span {
        font-size: 0.7rem;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.12em;
        color: var(--color-mint);
    }
    .heading h2 {
        justify-content: center;
        flex-wrap: wrap;
        gap: 0.6rem;
        margin-block: 0.35rem;
        font-size: clamp(1.1rem, 2.5vw, 1.8rem);
    }
    b,
    a {
        color: var(--color-mint);
    }
    .model {
        min-height: 0;
        container-type: size;
        display: grid;
        grid-template-rows: minmax(0, 1fr);
        grid-template-columns: minmax(0, 1fr);
    }
    .diagram {
        width: min(100cqw, 130cqh, 38rem);
        margin: auto;
    }
    .legend div {
        display: flex;
        gap: 1rem;
        flex-wrap: wrap;
        justify-content: center;
        margin-bottom: 0.4rem;
    }
    .legend span {
        display: flex;
        gap: 0.32rem;
        align-items: center;
        font: 600 0.88rem var(--font-mono);
    }
    .legend span::before {
        content: "";
        background: var(--dot);
        width: 0.65rem;
        height: 0.65rem;
        border-radius: 50%;
    }
    .inspector section {
        display: grid;
        gap: 0.7rem;
        padding: 1rem;
        border-bottom: 1px solid var(--color-line);
    }
    .inspector strong,
    a {
        font-size: 0.9rem;
        font-weight: 650;
    }
    .tabs {
        display: flex;
        gap: 0.3rem;
        flex-wrap: wrap;
    }
    @media (max-width: 35rem) {
        button {
            padding: 0.6rem 0.38rem;
            font-size: 0.74rem;
        }
    }
</style>
