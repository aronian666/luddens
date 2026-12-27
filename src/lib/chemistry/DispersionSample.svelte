<script lang="ts">
    let { kind }: { kind: 0 | 1 | 2 } = $props();
    const uid = $props.id();
</script>

<svg viewBox="0 0 300 106" aria-hidden="true">
    <defs>
        <linearGradient id={uid} x2="0" y2="1">
            <stop stop-color="#53cce3" stop-opacity=".26" />
            <stop offset="1" stop-color="#2b86ba" stop-opacity=".35" />
        </linearGradient>
    </defs>
    <path d="M75 25Q150 32 225 25V87Q225 98 214 98H86Q75 98 75 87Z" fill={"url(#" + uid + ")"} />
    <g fill="none" stroke="#bcdef4" stroke-width="2" stroke-linecap="round">
        <path d="M69 7H75V87Q75 98 86 98H214Q225 98 225 87V7H231" />
        <path d="M75 25Q150 32 225 25" opacity=".6" />
        {#each [36,48,60,72,84] as y}<path d={"M211 " + y + "h14"} opacity=".55" />{/each}
    </g>
    <rect x="13" y="45" width="34" height="19" rx="4" fill="#537387" />
    <rect x="42" y="42" width="9" height="25" rx="2" fill="#a5c5d9" />
    <path d="M51 54H75M225 54H286" stroke="#ffeb93" stroke-width="3" />
    {#if kind !== 0}
        <path d="M75 52L225 43V65L75 56Z" fill="#ffe782" opacity=".35" />
        <path d="M75 54H225" stroke="#fff1ac" stroke-width="2" />
        {#each Array(40) as _, i}
            <circle cx={81 + (i * 47) % 131} cy={34 + (i * 29) % 51} r={kind === 1 ? 1.4 : 2.6} fill="#dcf7ff" opacity=".73" />
        {/each}
    {/if}
    {#if kind === 2}
        {#each Array(55) as _, i}
            <circle cx={82 + (i * 23) % 136} cy={88 + (i * 7) % 8} r="2.5" fill="#ffce8a" />
        {/each}
    {/if}
</svg>
<style>
    svg { width:100%; height:6.5rem; }
</style>
