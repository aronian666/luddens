<script lang="ts">
    import { colors, type Specimen } from "./specimens.js";
    let {
        m,
        orders = m.orders,
        pairs = m.pairs,
        action,
        onpick,
        final = false,
    }: {
        m: Specimen;
        orders?: readonly number[];
        pairs?: readonly number[];
        action?: "singles" | "pairs" | "multiple";
        onpick?: (index: number) => void;
        final?: boolean;
    } = $props();

    // Put pairs on the open sides of a symbol, away from the bond directions.
    function directions(index: number, count: number) {
        const [x, y] = m.positions[index];
        const bonds = m.bonds
            .filter((b) => b.a === index + 1 || b.b === index + 1)
            .map((b) => {
                const [u, v] = m.positions[(b.a === index + 1 ? b.b : b.a) - 1];
                return Math.atan2(v - y, u - x);
            });
        const candidates = [-Math.PI / 2, Math.PI / 2, 0, Math.PI];
        return candidates
            .sort(
                (a, b) =>
                    Math.max(...bonds.map((t) => Math.cos(t - a))) - Math.max(...bonds.map((t) => Math.cos(t - b))),
            )
            .slice(0, count);
    }
</script>

<div class="drawing" aria-label={"Estructura de Lewis de " + m.name} role="group">
    <svg viewBox="-196 -146 392 292" aria-hidden="true">
        {#each m.bonds as bond, i}
            {@const [x, y] = m.positions[bond.a - 1]}
            {@const [u, v] = m.positions[bond.b - 1]}
            {@const length = Math.hypot(u - x, v - y)}
            <g transform="translate({x} {y}) rotate({(Math.atan2(v - y, u - x) * 180) / Math.PI})">
                {#if !orders[i]}<path
                        d="M26 0H{length - 26}"
                        stroke="#688794"
                        stroke-width="2"
                        stroke-dasharray="4 5"
                    />{/if}
                {#each Array(orders[i]) as _, j}
                    <path
                        d="M24 {(j - (orders[i] - 1) / 2) * 8}h{length - 48}"
                        stroke="#88f5d3"
                        stroke-width="4"
                        stroke-linecap="round"
                    />
                {/each}
            </g>
        {/each}
        {#each m.positions as [x, y], i}
            <g transform="translate({x} {y})">
                {#each directions(i, pairs[i]) as angle}
                    <g transform="rotate({(angle * 180) / Math.PI})" fill="#ffcf77">
                        <circle cx="31" cy="-5" r="3.6" /><circle cx="31" cy="5" r="3.6" />
                    </g>
                {/each}
                {#if final && m.atoms[i].specimen.charge}
                    <text x="18" y="-19" font-size="18" fill="#ffe59a">
                        {m.atoms[i].specimen.charge > 0 ? "+" : "−"}
                    </text>
                {/if}
            </g>
        {/each}
    </svg>
    {#each m.positions as [x, y], i}
        {@const enabled = !!onpick && (action === "pairs" || i > 0)}
        {@const symbol = m.symbols[i]}
        <button
            type="button"
            style:left={((x + 196) / 392) * 100 + "%"}
            style:top={((y + 146) / 292) * 100 + "%"}
            style:--atom={colors[symbol]}
            aria-label={symbol +
                " " +
                (i + 1) +
                ", " +
                pairs[i] +
                " pares libres" +
                (i && m.topic ? ", enlace de orden " + orders[i - 1] : "")}
            disabled={!enabled}
            onclick={() => onpick?.(i)}
        >
            {symbol}
        </button>
    {/each}
</div>

<style>
    .drawing {
        position: relative;
        width: 100%;
        aspect-ratio: 392/292;
        container-type: inline-size;
        margin: auto;
    }
    svg {
        width: 100%;
        height: 100%;
        position: absolute;
        inset: 0;
    }
    button {
        position: absolute;
        transform: translate(-50%, -50%);
        border-radius: 50%;
        width: 11.6%;
        aspect-ratio: 1;
        background: #12232f;
        border: 1px solid color-mix(in srgb, var(--atom) 52%, transparent);
        color: var(--atom);
        font: 800 6.7cqw/1 var(--font-mono);
        display: grid;
        place-items: center;
    }
    button:enabled {
        cursor: pointer;
        box-shadow: 0 0 0 3px #78fcd130;
        border-color: var(--color-mint);
        touch-action: manipulation;
    }
    button:enabled:hover,
    button:focus-visible {
        background: #245052;
        outline: 2px solid var(--color-mint);
    }
    button:enabled::before {
        content: "";
        position: absolute;
        inset: -12%;
    }
    @media (prefers-reduced-motion: no-preference) {
        path,
        circle {
            animation: draw 0.22s ease-out;
        }
        @keyframes draw {
            from {
                opacity: 0;
            }
        }
    }
</style>
