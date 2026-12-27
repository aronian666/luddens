<script lang="ts">
    import { samples, changes, EquationPractice, Production, type Lesson } from "./reaction-course.svelte.js";
    import { formatDecimal as fmt } from "./format.js";

    let { id }: { id: Lesson["id"] } = $props();
    let index = $state(0);
    const sample = $derived(samples[index]);
    const change = $derived(changes[index]);
    const balance = $derived(new EquationPractice(index));
    const production = new Production();
    let moles = $state(2);
</script>

<section class="grid gap-4 rounded-3xl border border-line bg-panel p-4 sm:p-6">
    {#if id === "lectura" || id === "tipos" || id === "balance"}
        <div class="flex flex-wrap gap-2" role="group" aria-label="Ejemplos">
            {#each samples as entry, i}
                <button aria-pressed={i === index} onclick={() => index = i}>
                    {entry.reaction.reactants.map(r => r.display).join(" + ")}
                </button>
            {/each}
        </div>
        {#if id === "balance"}
            <p>Cambia solo los números de delante. El 1 normalmente se omite.</p>
            <div class="flex flex-wrap items-center justify-center gap-2 text-lg font-bold">
                {#each balance.species as item, i}
                    {#if i > 0}<span>{i === balance.reaction.reactants.length ? "→" : "+"}</span>{/if}
                    <div class="grid justify-items-center gap-2 rounded-xl bg-page p-2">
                        <button aria-label={"Añadir una unidad de " + item.display}
                            disabled={balance.counts[i] === 9} onclick={() => balance.adjust(i, 1)}>+</button>
                        <span><b class="text-mint">{balance.counts[i]}</b> {item.display}</span>
                        <button aria-label={"Quitar una unidad de " + item.display}
                            disabled={balance.counts[i] === 1} onclick={() => balance.adjust(i, -1)}>−</button>
                    </div>
                {/each}
            </div>
            <table class="text-center">
                <thead><tr><th>Elemento</th><th>Reactivos</th><th>Productos</th></tr></thead>
                <tbody>
                    {#each balance.totals as row}
                        <tr class:text-mint={row.left === row.right} class:text-warning={row.left !== row.right}>
                            <th>{row.label}</th><td>{row.left}</td><td>{row.right} {row.left === row.right ? "✓" : "≠"}</td>
                        </tr>
                    {/each}
                </tbody>
            </table>
            <p aria-live="polite">{balance.status}</p>
            <button onclick={() => balance.solve()}>Mostrar proporción mínima</button>
        {:else}
            <p class="formula">{sample.equation}</p>
            {#if id === "tipos"}
                <div aria-live="polite"><h2>{sample.label}</h2><p>{sample.explanation}</p></div>
            {:else}
                <div class="grid grid-cols-2 gap-3 text-center">
                    {#each [sample.reaction.reactants, sample.reaction.products] as side, i}
                        <div class="rounded-xl bg-page p-3">
                            <h2>{i ? "Productos" : "Reactivos"}</h2>
                            {#each side as item}<p>{item.coefficient} mol de {item.display}</p>{/each}
                        </div>
                    {/each}
                </div>
                <p>La ecuación está balanceada. Comprueba el total de átomos de cada elemento en ambos lados.</p>
                <div class="flex flex-wrap gap-3">
                    {#each sample.reaction.counts as row}
                        <strong>{row.label} · {row.balanced?.join(" = ")}</strong>
                    {/each}
                </div>
            {/if}
        {/if}
    {:else if id === "agentes" || id === "redox"}
        <div class="flex flex-wrap gap-2" role="group" aria-label="Semirreacciones">
            {#each changes as item, i}
                <button aria-pressed={i === index} onclick={() => index = i}>{item.symbol} · {item.before} → {item.after}</button>
            {/each}
        </div>
        <p class="formula">{change.equation}</p>
        <div aria-live="polite"><h2>{change.label}</h2><p>{change.explanation}</p></div>
        {#if id === "redox"}
            <label>Átomos de {change.symbol} · {fmt(moles)} mol
                <input type="range" min=".5" max="5" step=".5" bind:value={moles} />
            </label>
            {@const delta = Math.abs(change.after - change.before)}
            <p>{fmt(moles)} × {delta} = <strong>{fmt(moles * delta)} mol de e⁻ {change.loss ? "cedidos" : "aceptados"}</strong></p>
        {/if}
    {:else}
        <p class="formula">{production.equation}</p>
        {#if id !== "reactivo-limitante"}
            <div class="flex flex-wrap gap-2" role="group" aria-label="Reactivo disponible">
                {#each production.reaction.reactants as item, i}
                    <button aria-pressed={production.source === item} onclick={() => production.selectSource(i)}>Calcular desde {item.display}</button>
                {/each}
            </div>
        {/if}
        {#if id === "reactivo-limitante" || production.source.display === "H₂"}
            <label>Hidrógeno · {production.hydrogen} mol
                <input type="range" min="1" max="12" bind:value={production.hydrogen} />
            </label>
        {/if}
        {#if id === "reactivo-limitante" || production.source.display === "O₂"}
            <label>Oxígeno · {production.oxygen} mol
                <input type="range" min="1" max="6" bind:value={production.oxygen} />
            </label>
        {/if}
        {#if id === "reactivo-limitante"}
            {#each production.result.reactants as row}
                <p>{row.species.display} · {row.input} ÷ {row.species.coefficient} = {fmt(row.input / row.species.coefficient)}
                    <strong>{row.limiting ? " · Se agota" : " · Sobran " + fmt(row.remaining) + " mol"}</strong>
                </p>
            {/each}
            <p>Máximo de agua · {fmt(production.result.maximum)} × 2 = <strong>{fmt(production.theoretical)} mol</strong></p>
        {:else}
            <p>Con el otro reactivo en exceso, {production.source.coefficient} mol de {production.source.display} dan 2 mol de agua.</p>
            <p>Máximo de agua · {production.amount} × 2 ÷ {production.source.coefficient} = <strong>{production.proportional.moles} mol</strong></p>
            {#if id === "rendimiento"}
                <label>Rendimiento · {production.percent} %
                    <input type="range" min="0" max="100" bind:value={production.percent} />
                </label>
                <p>Agua obtenida · {production.proportional.moles} × {production.percent} ÷ 100 =
                    <strong>{fmt(production.actual)} mol</strong></p>
            {/if}
        {/if}
    {/if}
</section>

<style>
    h2, strong { font-weight: 750; color: var(--color-mint); }
    .formula { font-size: clamp(1.2rem, 4vw, 1.8rem); font-weight: 750; text-align: center; padding: 1rem .3rem; background: var(--color-page); border-radius: 1rem; }
    button { border-radius: .85rem; border: 1px solid #49626c; background: #152631; min-height: 2.7rem; padding: .45rem .75rem; font-weight: 650; cursor: pointer; }
    button:hover, button[aria-pressed="true"] { border-color: var(--color-mint); background: #214c44; }
    button:disabled { opacity: .4; }
    input { display: block; width: 100%; margin-block: .65rem; accent-color: var(--color-mint); }
</style>
