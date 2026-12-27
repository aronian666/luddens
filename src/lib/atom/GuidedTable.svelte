<script lang="ts">
    import { periodicGroups, periodicRows } from "./elements.js";
    import { tableCells } from "./guided-practice.svelte.js";

    let {
        cue,
        target,
        selected,
        answer,
    }: {
        cue?: string;
        target: number;
        selected?: number;
        answer?: (z: number) => void;
    } = $props();

    let viewport: HTMLDivElement;
    $effect(() => {
        if (!cue && selected === undefined) return;
        const tile = viewport.querySelector<HTMLElement>(`[data-z="${target}"]`);
        if (tile) viewport.scrollLeft = tile.offsetLeft - (viewport.clientWidth - tile.offsetWidth) / 2;
    });
</script>

<div class="wrap">
    <p>Grupos → <span class="hint">· Desliza para ver más</span></p>
    <div class="viewport" bind:this={viewport}>
        <div class="chart">
            <span class="label" style="grid-area:1 / 1">↓</span>
            {#each periodicGroups as group}
                <span style:grid-column={group + 1} style:grid-row={1}>{group}</span>
            {/each}
            {#each periodicRows as period, i}
                <span class="label" style:grid-column={1} style:grid-row={i + 2}>{period.label}</span>
            {/each}
            <span style:grid-column={4} style:grid-row={7}>Ln</span>
            <span style:grid-column={4} style:grid-row={8}>An</span>
            {#each tableCells as { atom, row, column }}
                {@const z = atom.protons}
                {@const reveal = !!cue || selected !== undefined}
                {@const right = reveal && target === z}
                {@const wrong = selected === z && !right}
                <button
                    type="button"
                    disabled={!answer}
                    aria-disabled={selected !== undefined}
                    aria-label={atom.name + ", " + atom.symbol}
                    data-z={z}
                    style:grid-column={column + 2}
                    style:grid-row={row + 2}
                    class:inner={row >= 7}
                    class:band={(cue === "periodo" && row === 1) || (cue === "grupo" && column === 15 && row < 7)}
                    class:right
                    class:wrong
                    onclick={() => answer?.(z)}
                >
                    <small>{wrong ? "×" : right && !cue ? "✓" : reveal ? z : ""}</small>
                    {atom.symbol}
                </button>
            {/each}
        </div>
    </div>
    <p>118 elementos · Ln Lantánidos · An Actínidos</p>
</div>

<style>
    .wrap {
        width: min(100%, 62rem);
        min-width: 0;
        margin: auto;
        color: var(--color-muted);
        text-align: center;
        font: 600 0.75rem var(--font-mono);
        container-type: inline-size;
    }
    .viewport {
        position: relative;
        overflow-x: auto;
        scrollbar-color: #58728a var(--color-page);
        scroll-padding-inline: 2rem;
    }
    .chart {
        display: grid;
        min-width: 46rem;
        grid-template-columns: 1.6rem repeat(18, minmax(0, 1fr));
        gap: 3px;
        align-items: center;
        padding: 2px;
    }
    .label {
        position: sticky;
        left: 0;
        z-index: 1;
        background: var(--color-page);
        align-self: stretch;
        align-content: center;
        border-radius: 4px;
    }
    .inner {
        border-color: #8066a3;
    }
    .hint {
        color: var(--color-mint);
    }
    @container (min-width:46rem) {
        .hint {
            display: none;
        }
    }
    p {
        padding: 0.25rem 0;
        font-size: clamp(0.64rem, 2.9vw, 0.8rem);
    }
    button {
        position: relative;
        border-radius: 0.55rem;
        border: 1px solid #53768b;
        background: #102638;
        color: var(--color-ink);
        font-size: clamp(0.93rem, 1.7vw, 1.2rem);
        height: clamp(2.35rem, 5dvh, 3rem);
        padding-top: 0.6rem;
    }
    small {
        position: absolute;
        top: 2px;
        left: 4px;
        font-size: 0.59rem;
    }
    button:enabled[aria-disabled="false"]:hover,
    .band {
        background: #40376a;
        border-color: #c5acff;
        cursor: pointer;
    }
    button:focus-visible {
        outline: 2px solid white;
    }
    button.right {
        background: var(--color-mint);
        color: var(--color-page);
    }
    button.wrong {
        background: #782943;
        border-color: #ffaaba;
    }
    @media (prefers-reduced-motion: no-preference) {
        button:disabled.right {
            transition: background 0.4s;
            animation: glow 1.6s ease-in-out infinite alternate;
        }
        @keyframes glow {
            to {
                box-shadow: 0 0 20px #76ffd799;
            }
        }
    }
</style>
