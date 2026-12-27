<script lang="ts">
    import type { Compound } from "./catalog.js";
    let { sample, numbered = false, reverse = false, small = false }: {
        sample: Compound; numbered?: boolean; reverse?: boolean; small?: boolean;
    } = $props();

    const width = $derived(sample.ring ? 235 : Math.max(175, 114 + (sample.length - 1) * 76));
    const top = $derived(sample.chain.some(c => c.branches.length) || sample.ring ? -98 : -38);
    const bottom = $derived(sample.ring ? 95 : sample.chain.some(c => c.branches.length > 1) ? 98 : numbered ? 63 : 38);
    const vertices = $derived(sample.chain.map(({ position }) => {
        const angle = (position - 1) * 2 * Math.PI / sample.length;
        return { x: 59 * Math.sin(angle) * (reverse ? -1 : 1), y: 12 - 59 * Math.cos(angle) };
    }));
</script>

<svg class:small role="img" aria-label={sample.description} viewBox="{-width / 2} {top} {width} {bottom - top}"
    style:max-width={width * (small ? .83 : 1.4) + "px"} fill="none" stroke="currentColor" stroke-width="3"
    stroke-linejoin="round" stroke-linecap="round" text-anchor="middle">
    {#if sample.ring}
        <polygon points={vertices.map(v => v.x + "," + v.y).join(" ")} />
        {#if sample.ring === "aromatic"}<circle cx="0" cy="12" r="34" class="accent" />{/if}
        {#if sample.chain[0].branches.length}
            <path d="M0 -47V-68" />
            <text y="-77" class="accent">{sample.chain[0].branches[0].group}</text>
        {/if}
        {#if numbered}
            {#each vertices as v, i}
                <text class="index" x={i === 0 ? 17 : v.x * 1.28} y={12 + (v.y - 12) * 1.28 + 6}>{i + 1}</text>
            {/each}
        {/if}
    {:else}
        {#each sample.chain as carbon, i}
            {@const dir = reverse ? -1 : 1}
            {@const x = dir * (i - (sample.length - 1) / 2) * 76}
            <g transform="translate({x} 0)">
                {#each Array(carbon.order) as _, j}
                    {@const y = (j - (carbon.order - 1) / 2) * 6}
                    <line x1={dir * 25} y1={y} x2={dir * 51} y2={y} class:accent={carbon.order > 1} />
                {/each}
                {#each carbon.branches as branch, k}
                    {@const sign = k ? 1 : -1}
                    {#each Array(branch.order) as _, j}
                        {@const offset = (j - (branch.order - 1) / 2) * 6}
                        <line x1={offset} x2={offset} y1={sign * 20} y2={sign * 52} />
                    {/each}
                    <text class="accent" y={sign * 73 + 8}>{branch.group}</text>
                {/each}
                <text y="8">{carbon.label}</text>
                {#if numbered}
                    <text x={carbon.branches.length > 1 ? 23 : 0} y="45" class="index">{carbon.position}</text>
                {/if}
            </g>
        {/each}
    {/if}
</svg>

<style>
    svg { display:block; margin:auto; width:100%; max-height:15rem; color:#e0f5ff; }
    .small { max-height:5rem; }
    text { stroke:none; fill:currentColor; font:650 23px system-ui; }
    .accent { color:#79f1ca; }
    .index { color:#ffcf79; font:700 16px system-ui; }
</style>
