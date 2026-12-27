<script lang="ts">
    import { displayFormula } from "#lib/chemistry/format.js";
    import type { Compound } from "./catalog.js";
    import type { Topic } from "./unit.svelte.js";
    let { sample: c, topic }: { sample: Compound; topic: Topic } = $props();
    const counting = $derived(topic === "prefijos");
    const name = $derived(
        counting ? c.systematic! : topic === "tradicional" || topic === "acidos" ? c.classic! : c.stock!,
    );
    const parts = $derived(name.split(" de "));
</script>

<div class="diagram" aria-live="polite">
    {#key [c, topic]}
        <div class="motion-safe:animate-spin-entry">
            <div class="formula" aria-label={c.formula}>
                <span>{c.first}</span><span>{c.second}</span><small>{c.phase}</small>
            </div>
            <div class="split">
                {#each [true, false] as left}
                    {@const count = left ? c.left : c.right}
                    {@const symbol = left ? c.symbol : c.group}
                    <div class:positive={left} class="tile">
                        <div class="ion">
                            {count} × {displayFormula(symbol, counting ? 0 : left ? c.state : -c.charge)}
                        </div>
                        <div class="balls" aria-hidden="true">
                            {#each Array(count) as _, i}
                                <b style:animation-delay={i * 75 + "ms"}>{displayFormula(symbol)}</b>
                            {/each}
                        </div>
                        <span>{left ? c.element : c.anion}</span>
                    </div>
                {/each}
            </div>
            <div class="calc">
                {#if counting}
                    {c.right} de {c.group} · {c.left} de {c.symbol}
                {:else}
                    {c.equation}
                {/if}
            </div>
            <h2>
                {#if parts.length === 2}<span>{parts[0]}</span> de <span>{parts[1]}</span>{:else}{name}{/if}
            </h2>
            <p>
                {#if topic === "acidos"}{c.acidHint}
                {:else if topic === "tradicional"}{c.traditionalHint}
                {:else if counting}Lee {c.group} primero. Si no hay subíndice, cuenta 1.
                {:else if topic === "formular"}{c.complex && c.right > 1
                        ? "Agrupa " +
                          displayFormula(c.group) +
                          " entre paréntesis porque se repite " +
                          c.right +
                          " veces."
                        : "La proporción mínima es " + c.left + " a " + c.right + ". El 1 no se escribe."}
                {:else if topic === "oxidacion"}{c.charge * c.right} ÷ {c.left} = {c.state}. Cada {c.symbol} aporta +{c.state}.
                {:else if c.roman}{c.roman} indica +{c.state} por átomo de {c.element}.
                {:else}El {c.element} usa +{c.state} en estos ejemplos. Omite el romano.{/if}
            </p>
        </div>
    {/key}
</div>

<style>
    .diagram {
        --a: #91ecd3;
        --b: #ffc182;
        text-align: center;
        width: min(100%, 32rem);
        margin: auto;
        container-type: inline-size;
    }
    .formula {
        font-size: clamp(2.5rem, 13cqi, 4.3rem);
        line-height: 1.15;
        font-weight: 720;
        letter-spacing: -0.035em;
        display: flex;
        align-items: baseline;
        justify-content: center;
    }
    .formula span:first-child,
    h2 span:last-child {
        color: var(--a);
    }
    .formula span:nth-child(2),
    h2 span:first-child {
        color: var(--b);
    }
    small {
        font-size: 0.46em;
        color: var(--color-muted);
    }
    .split {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 3cqi;
        margin-top: 1.45rem;
    }
    .tile {
        --tone: var(--b);
        position: relative;
        border: 1px solid color-mix(in srgb, var(--tone) 44%, transparent);
        border-radius: 1.05rem;
        color: var(--tone);
        background: linear-gradient(150deg, color-mix(in srgb, var(--tone) 12%, #0f1a22), #0d1a23);
        padding: 0.8rem 0.25rem;
    }
    .positive {
        --tone: var(--a);
    }
    .tile:before {
        content: "";
        position: absolute;
        bottom: 100%;
        right: 42%;
        border-top: 2px solid currentColor;
        border-left: 2px solid currentColor;
        width: 44%;
        height: 1rem;
        border-radius: 0.55rem 0 0;
        opacity: 0.55;
    }
    .tile:not(.positive):before {
        right: auto;
        left: 42%;
        transform: scaleX(-1);
    }
    .ion {
        font-weight: 650;
        font-size: clamp(1rem, 5.5cqi, 1.6rem);
    }
    .tile span {
        font-size: 0.86rem;
        font-weight: 600;
    }
    .balls {
        display: flex;
        align-items: center;
        justify-content: center;
        min-height: clamp(2rem, 11cqi, 3rem);
        margin: 0.45rem auto;
        gap: 0.4cqi;
    }
    b {
        display: grid;
        place-items: center;
        aspect-ratio: 1;
        width: min(10cqi, 2.8rem);
        font-size: clamp(0.68rem, 3.4cqi, 1rem);
        color: #0a1c20;
        border-radius: 100%;
        background: radial-gradient(
            circle at 34% 23%,
            white -20%,
            var(--tone) 44%,
            color-mix(in srgb, var(--tone) 45%, #19323e)
        );
        box-shadow:
            inset 0 -3px 4px #0617203d,
            0 4px 6px #0004;
    }
    @media (prefers-reduced-motion: no-preference) {
        b {
            animation: appear 0.28s backwards;
        }
    }
    @keyframes appear {
        from {
            opacity: 0;
            transform: translateY(-8px) scale(0.7);
        }
    }
    .calc {
        margin: 0.9rem auto;
        color: #cee0e6;
        font-size: clamp(0.88rem, 4.3cqi, 1.1rem);
        font-weight: 550;
        font-variant-numeric: tabular-nums;
    }
    h2 {
        font-size: clamp(1.25rem, 6cqi, 1.8rem);
        font-weight: 680;
        line-height: 1.2;
        text-wrap: balance;
        overflow-wrap: anywhere;
    }
    p {
        font-size: 0.92rem;
        color: var(--color-muted);
        margin: 0.5rem auto 0;
        max-width: 45ch;
        text-wrap: pretty;
    }
</style>
