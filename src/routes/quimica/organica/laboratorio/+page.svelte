<script lang="ts">
    import { resolve } from "$app/paths";
    import LaboratoryWorkspace from "#lib/laboratory/LaboratoryWorkspace.svelte";
    import { lessons, type Compound } from "#lib/organic/catalog.js";
    import { OrganicLab } from "#lib/organic/unit.svelte.js";
    import Structure from "#lib/organic/Structure.svelte";

    const lab = new OrganicLab();
    let pane = $state<"layers" | "canvas" | "inspector">("canvas");
    function show(compound: Compound) {
        lab.select(compound);
        pane = "canvas";
    }
</script>

<svelte:head><title>Laboratorio de nomenclatura orgánica · Luddens</title></svelte:head>
<LaboratoryWorkspace title="Nomenclatura orgánica" icon="tabler:hexagon" backHref={resolve("/quimica/organica")}
    backLabel="Orgánica" layersLabel="Catálogo" inspectorLabel="Nombre" bind:pane>
    {#snippet layers()}
        <div class="panel">
            <input type="search" aria-label="Buscar por fórmula o nombre" placeholder="C2H6O, etanol…" bind:value={lab.query} />
            <select aria-label="Familia" bind:value={lab.family}>
                <option value="">Todas las familias</option>
                {#each lessons as l}{#if l.id !== "repaso"}<option value={l.id}>{l.title}</option>{/if}{/each}
            </select>
            <small>{lab.matches.length} resultados</small>
            {#each lab.matches as c}
                <button aria-pressed={c === lab.sample} onclick={() => show(c)}>{c.name} <small>{c.formula}</small></button>
            {:else}
                <button onclick={() => { lab.query = ""; lab.family = ""; }}>Limpiar filtros</button>
            {/each}
        </div>
    {/snippet}
    {#snippet canvas()}
        <div class="stage">
            <section class="grid gap-6 text-center" aria-live="polite">
                <div><p class="text-mint">{lab.sample.formula}</p><h2 class="text-2xl font-bold">{lab.sample.name}</h2></div>
                <Structure sample={lab.sample} numbered={lab.numbered} reverse={lab.reverse} />
                <p>{lab.sample.why}</p>
                {#if lab.isomers.length}
                    <div>
                        <p class="mb-2 text-sm text-muted">Misma fórmula, otra estructura</p>
                        <div class="flex flex-wrap justify-center gap-2">
                            {#each lab.isomers as other}<button onclick={() => show(other)}>{other.name}</button>{/each}
                        </div>
                    </div>
                {/if}
            </section>
        </div>
    {/snippet}
    {#snippet inspector()}
        <div class="panel">
            <h2 class="font-bold text-mint">{lab.lesson.title}</h2>
            <p>{lab.lesson.rule}</p>
            <p>{lab.sample.ring ? "Anillo" : "Cadena principal"} · {lab.sample.length} C</p>
            <label><input type="checkbox" checked={lab.numbered} onchange={() => lab.toggleNumbers()} /> Numerar carbonos</label>
            <a class="text-mint underline" href={resolve("/quimica/organica/[tema]", { tema: lab.sample.family })}>Practicar esta familia →</a>
        </div>
    {/snippet}
    {#snippet tools()}
        <button aria-pressed={lab.numbered} onclick={() => lab.toggleNumbers()}>Numeración</button>
        <button disabled={lab.sample.length === 1 || !!lab.sample.ring} onclick={() => lab.flip()}>Invertir dibujo ↔</button>
    {/snippet}
</LaboratoryWorkspace>

<style>
    .panel, .stage { height:100%; overflow:auto; padding:1rem; display:flex; flex-direction:column; gap:.7rem; }
    .panel { font-size:.9rem; }
    .stage { background:radial-gradient(#27404b 1px,transparent 1px) center / 24px 24px; }
    .stage section { width:min(100%,48rem); margin:auto; }
    button, input[type="search"], select { background:#12202a; border:1px solid #405869; border-radius:.65rem; padding:.6rem; text-align:left; min-height:2.7rem; max-width:100%; flex:none; }
    button { cursor:pointer; }
    button:disabled { opacity:.45; }
    button:hover, button[aria-pressed="true"] { border-color:var(--color-mint); background:#214641; }
    small { color:var(--color-muted); }
    button small { float:right; }
</style>
