<script lang="ts">
    import { neutralCatalog } from "./atom.js";

    let { z, cue, progress = 0 }: { z: number; cue?: string; progress?: number } = $props();
    const rows = $derived(neutralCatalog[z - 1].iguanoConfiguration);
    const part = $derived(progress < 0.38 ? 0 : progress < 0.69 ? 1 : 2);
</script>

<div class="notation" class:lesson={!!cue}>
    {#if !cue}<p class="mode">Iguano</p>{/if}
    {#each rows as row}
        <div class="row">
            {#each row as sub}
                {@const reading = cue === "lectura" && sub.name === "1s"}
                <span class="term" class:reading>
                    <span class:lit={reading && part === 0}>{sub.name[0]}</span><span class:lit={reading && part === 1}>
                        {sub.name[1]}
                    </span><sup class:lit={(reading && part === 2) || cue === "suma"}>{sub.electrons}</sup>
                </span>
            {/each}
        </div>
    {/each}
    {#if cue === "lectura"}
        <p>{["1 · Nivel", "s · Tipo de subnivel", "² · Dos electrones"][part]}</p>
    {:else if cue === "suma"}
        <p>
            {#each rows.flat() as sub, i}<span class:shown={progress >= 0.32 + i * 0.12}>
                    {i ? " + " : ""}{sub.electrons}
                </span>{/each}<span class:shown={progress >= 0.75}> = {z} e⁻</span>
        </p>
    {:else if cue === "neutro"}
        <p>{z} e⁻ → Z = {z}</p>
    {/if}
</div>

<style>
    .notation {
        display: grid;
        justify-content: center;
        gap: 0.25rem;
        font: 700 clamp(1.25rem, 5vw, 1.6rem)/1.2 var(--font-mono);
        color: var(--color-ink);
    }
    .lesson {
        font-size: clamp(1.6rem, 5dvh, 3rem);
        gap: 0.5rem;
    }
    .row {
        display: flex;
        gap: 0.5rem;
        justify-content: center;
    }
    .term {
        background: #0d2536;
        border: 1px solid #41637b;
        border-radius: 0.5em;
        padding: 0.18em 0.5em;
    }
    sup {
        color: #7ad9ff;
    }
    .reading {
        border-color: var(--color-mint);
    }
    .lit {
        color: var(--color-mint);
        text-shadow: 0 0 0.4em #60ffd8;
    }
    p {
        text-align: center;
        font-size: clamp(1rem, 3dvh, 1.5rem);
        color: var(--color-mint);
        margin-top: 0.25rem;
    }
    p span:not(.shown) {
        opacity: 0;
    }
    @media (prefers-reduced-motion: no-preference) {
        span,
        sup {
            transition:
                color 0.3s,
                opacity 0.3s;
        }
    }
    .notation:not(.lesson) {
        align-content: center;
        gap: 0.16rem;
        font-size: clamp(1rem, 2.1dvh, 1.2rem);
    }
    .notation:not(.lesson) .row {
        justify-content: start;
        gap: 0.25rem;
    }
    .notation:not(.lesson) .term {
        min-width: 3.2em;
        padding: 0.08em 0.25em;
        white-space: nowrap;
    }
    .mode {
        margin: 0 0 0.2rem;
        font-size: 0.85rem;
        letter-spacing: 0.06em;
    }
</style>
