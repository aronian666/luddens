<script lang="ts">
    import { colors } from "./specimens.js";
    import type { ForcePair } from "./forces.js";

    let { pair, distance = 0, reveal = true }: {
        pair: ForcePair; distance?: number; reveal?: boolean;
    } = $props();
    const id = $props.id();
    const gap = $derived(43 + distance * .47);
    const accent = $derived(reveal ? pair.style.color : "#cce1eb");
</script>

{#snippet atom(symbol: string, x: number, y: number)}
    {@const r = symbol === "H" ? 15 : symbol.includes("⁺") || symbol.includes("⁻") ? 26 : 21}
    <g transform="translate({x} {y})">
        <circle {r} fill={colors[symbol] ?? (symbol === "Br" ? "#f49966" : symbol === "Cl⁻" ? "#85e690" : "#c49bff")} />
        <circle {r} fill={"url(#"+id+"-shine)"} />
        <text y="1" fill="#0c1921">{symbol}</text>
    </g>
{/snippet}

{#snippet charge(x: number, y: number, positive: boolean)}
    <text {x} {y} fill={positive ? "#ffcb8c" : "#a1dbff"}>{positive ? "δ+" : "δ−"}</text>
{/snippet}

<svg viewBox="-205 -106 410 212" role="img"
    aria-label={pair.formula + (reveal ? " · " + pair.contact : "")}>
    <defs>
        <radialGradient id={id+"-shine"} cx=".33" cy=".22" r=".84">
            <stop stop-color="white" stop-opacity=".62" />
            <stop offset=".55" stop-color="white" stop-opacity="0" />
            <stop offset="1" stop-color="#001524" stop-opacity=".35" />
        </radialGradient>
    </defs>
    <g opacity={1 - distance * .009}>
        <path d="M{-gap} 0H{gap}" stroke={accent} stroke-width="4" stroke-dasharray="2 9" stroke-linecap="round" />
    </g>
    {#each [pair.left,pair.right] as particle, i}
        {@const side = i === 0 ? -1 : 1}
        {@const positive = i === 0 ? !pair.negativeIon : pair.negativeIon}
        <g transform="translate({side * gap} 0)">
            {#if particle === "Na⁺" || particle === "Cl⁻"}
                {@render atom(particle,0,0)}
            {:else if particle === "H₂O"}
                {@const ox = positive ? side * 50 : 0}
                {@const hx = positive ? 0 : side * 31}
                {@const hy = positive ? 0 : 39}
                {@const otherX = positive ? side * 63 : hx}
                {@const otherY = positive ? -48 : -hy}
                <path class="bond" d="M{hx} {hy}L{ox} 0L{otherX} {otherY}" />
                {@render atom("O",ox,0)}
                {@render atom("H",hx,hy)}
                {@render atom("H",otherX,otherY)}
                {@render charge(ox,37,false)}
                {@render charge(hx,hy+32,true)}
                {@render charge(otherX,otherY-29,true)}
            {:else if particle === "O₂" || particle === "N₂"}
                {@const element = particle[0]}
                {@const outer = side * 50}
                <g opacity={i ? 1 - distance * .009 : 1}>
                    <ellipse cx={outer/2} rx="56" ry="32" fill="#89b6ff" fill-opacity=".12" stroke="#9ed6ff" stroke-dasharray="4 4"/>
                    <ellipse cx={positive ? outer : 0} rx="32" ry="30" fill="#91c4ff" fill-opacity=".24"/>
                    {@render charge(0,49,positive)}
                    {@render charge(outer,49,!positive)}
                </g>
                <path d="M0 -5H{outer}M0 5H{outer}" stroke="#bdd1dc" stroke-width="3" />
                {#if element === "N"}<path d="M0 0H{outer}" stroke="#bdd1dc" stroke-width="3" />{/if}
                {@render atom(element,0,0)}
                {@render atom(element,outer,0)}
            {:else}
                {@const outer = side * 50}
                <path class="bond" d="M0 0H{outer}" />
                {@render atom("H",positive ? 0 : outer,0)}
                {@render atom(particle.slice(1),positive ? outer : 0,0)}
                {@render charge(0,39,positive)}
                {@render charge(outer,39,!positive)}
            {/if}
        </g>
    {/each}
</svg>

<style>
    svg { width:100%; height:100%; }
    text { font:700 18px var(--font-mono); dominant-baseline:central; text-anchor:middle; }
    .bond { stroke:#b3c9d7; stroke-width:7; fill:none; }
</style>
