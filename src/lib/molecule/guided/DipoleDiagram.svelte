<script lang="ts">
    import { colors } from "./specimens.js";
    let { formula, showSum }: { formula: string; showSum: boolean } = $props();
    const layouts: Record<string, { center: string; ends: string[]; angles: number[]; inward?: boolean[] }> = {
        "H₂O": { center: "O", ends: ["H", "H"], angles: [142.25, 37.75], inward: [true, true] },
        "CO₂": { center: "C", ends: ["O", "O"], angles: [180, 0] },
        "BF₃": { center: "B", ends: ["F", "F", "F"], angles: [-90, 30, 150] },
        "HF": { center: "H", ends: ["F"], angles: [0] },
        "HCN": { center: "C", ends: ["H", "N"], angles: [180, 0], inward: [true, false] },
    };
    const layout = $derived(layouts[formula]);
    const net = $derived(formula === "H₂O" ? -90 : formula === "HF" || formula === "HCN" ? 0 : undefined);
</script>

{#snippet atom(symbol: string)}
    <circle r="19" fill={colors[symbol] ?? "#fdb6aa"} />
    <text dominant-baseline="central" text-anchor="middle" fill="#10212c" font-size="19" font-weight="700">{symbol}</text>
{/snippet}
{#snippet arrow()}
    <path d="M-26 0H26M16 -8 26 0 16 8M-21 -6V6" fill="none" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" />
{/snippet}

<svg viewBox="-164 -131 328 246" role="img" aria-label={"Dipolos de enlace de " + formula}>
    <g transform="translate({formula === 'HF' ? -53 : 0} {formula === 'H₂O' ? -15 : 0})">
        {@render atom(layout.center)}
        {#each layout.ends as symbol, i}
            {@const angle = layout.angles[i]}
            <g transform="rotate({angle})">
                <g transform="translate(53 0) rotate({layout.inward?.[i] ? 180 : 0})" stroke="#88efd5">
                    {@render arrow()}
                </g>
                <g transform="translate(106 0) rotate({-angle})">{@render atom(symbol)}</g>
            </g>
        {/each}
    </g>
    {#if showSum}
        {#if net === undefined}
            <text x="0" y="103" text-anchor="middle" fill="#ffcf77" font-size="18">Suma = 0</text>
        {:else}
            <g transform="translate(0 -76) rotate({net}) scale(1.35)" stroke="#ffcf77">{@render arrow()}</g>
        {/if}
    {/if}
</svg>

<style>svg { width: 100%; height: 100%; }</style>
