<script lang="ts">
    import { getContext } from "svelte";
    import { resolve } from "$app/paths";
    import { AcidBaseRound, AcidBaseUnit, transfers } from "#lib/chemistry/acid-base.svelte.js";
    import EquationTrial from "#lib/chemistry/EquationTrial.svelte";
    const unit = getContext<AcidBaseUnit>(AcidBaseUnit);
    let example = $state.raw(transfers[0]);
    let game = $state.raw<AcidBaseRound>();
    const back = resolve("/quimica/acidos-bases");
</script>

<svelte:head><title>Ácidos y bases · Química · Luddens</title></svelte:head>

<main lang="es" class="mx-auto grid min-h-dvh max-w-2xl content-start gap-5 p-4 text-ink sm:p-7">
    <header class="flex items-center justify-between font-bold">
        <a class="py-2 text-mint" href={back}>← Ácidos y bases</a>
        {#if game}<time role="timer">{game.line.timeLabel}</time>{:else}<span>Ácidos y bases · ★ {unit.stars}/3</span>{/if}
    </header>
    {#if game}
        {@const round = game}
        <EquationTrial game={round} {back} onScore={() => unit.restore(round.score)} />
    {:else}
        <h1>Transferencia de protones</h1>
        <p>Un ácido dona un protón (H⁺) y una base lo acepta. El agua puede hacer ambas cosas. Sigue la reacción de izquierda a derecha y busca qué especie pierde un H y cuál lo gana.</p>
        <div class="flex flex-wrap gap-2" role="group" aria-label="Reacciones en agua">
            {#each transfers as item}
                <button aria-pressed={example === item} onclick={() => example = item}>{item.solute}</button>
            {/each}
        </div>
        <section aria-live="polite" class="grid gap-4 rounded-3xl border border-line bg-panel p-4">
            <p class="equation">{example.equation}</p>
            <p>{example.explanation}</p>
            <p class="text-sm text-muted">Un par conjugado se diferencia en un H⁺. Compara cada reactivo con el producto que forma.</p>
            <div class="grid grid-cols-2 gap-2 text-center">
                {#each [example.donates, !example.donates] as donor, i}
                    <div class="rounded-xl bg-page p-3">
                        <span class="text-sm" class:text-mint={donor} class:text-warning={!donor}>{donor ? "Ácido · −H⁺" : "Base · +H⁺"}</span>
                        <p class="my-2 font-bold">{i ? "H₂O" : example.solute} → {i ? example.waterProduct : example.conjugate}</p>
                        <small>{donor ? "Base conjugada" : "Ácido conjugado"}</small>
                    </div>
                {/each}
            </div>
        </section>
        <button class="primary" onclick={() => game = new AcidBaseRound()}>Practicar · 2 min 30 s →</button>
    {/if}
</main>

<style>
    h1 { font-size: clamp(1.5rem, 5vw, 2rem); font-weight: 800; line-height: 1.15; }
    .equation { text-align: center; font-size: clamp(1.08rem, 4.6vw, 1.7rem); font-weight: 750; color: var(--color-mint); }
    button { padding: .7rem .9rem; border: 1px solid #49626c; border-radius: 1rem; font-weight: 700; background: #152631; cursor: pointer; }
    button:hover, button[aria-pressed="true"] { background: #214c44; border-color: var(--color-mint); }
    button.primary { background: var(--color-mint); color: #102b28; box-shadow: 0 4px #437f72; }
    .primary:disabled { opacity: .45; }
</style>
