<script lang="ts">
    import type { Resonance } from "./concepts.svelte.js";
    let { ion, double }: { ion: Resonance; double: number | null } = $props();
    const ends = $derived(ion.form(double));
</script>

<svg viewBox="-164 -148 328 264" role="img"
    aria-label={ion.formula + (double === null ? ", enlaces equivalentes" : ", doble enlace hacia " + ion.positions[double])}>
    <g transform="translate(0 {ion.count === 2 ? -36 : 0})">
        {#each ends as end, i}
            {@const angle = ion.count === 3 && i === 0 ? -90 : i === ion.count - 1 ? 30 : 150}
            <g transform="rotate({angle})">
                <path d="M22 0H83" stroke="#82efd5" stroke-width="4" />
                {#if end.double || double === null}
                    <path d="M24 -9H81" stroke="#ffce76" stroke-width="4" stroke-dasharray={double === null ? "6 5" : "none"} />
                {/if}
                <g transform="translate(106 0)">
                    {#each [-90, 90, 0].slice(0, end.pairs) as side}
                        <g transform="rotate({side})" fill="#ffce76">
                            <circle cx="26" cy="-4" r="3" /><circle cx="26" cy="4" r="3" />
                        </g>
                    {/each}
                    <g transform="rotate({-angle})">
                        <text fill="#ff8889">O</text>
                        {#if end.negative}<text x={angle === 150 ? -34 : 34} y="-19" fill="#ffdb97">−</text>{/if}
                    </g>
                </g>
            </g>
        {/each}
        <text fill="#d8eeff">{ion.center}</text>
        {#if ion.positive && double !== null}<text x="20" y="-17" fill="#ffdb97">+</text>{/if}
        {#if ion.centerPairs}
            <circle cx="-5" cy="-25" r="3" fill="#ffce76" /><circle cx="5" cy="-25" r="3" fill="#ffce76" />
        {/if}
    </g>
</svg>

<style>
    svg { width: 100%; height: 100%; }
    text { font: bold 27px var(--font-mono); dominant-baseline: central; text-anchor: middle; }
</style>
