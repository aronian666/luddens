<script lang="ts">
    import { onMount } from "svelte";
    let { correct, points, multiplier = 1, expired = false }: {
        correct: boolean; points?: number; multiplier?: number; expired?: boolean;
    } = $props();
    let visible = $state(true);
    onMount(() => {
        const timer = setTimeout(() => visible = false, 1050);
        return () => clearTimeout(timer);
    });
</script>

{#if visible}
    <div class="impact" class:miss={!correct} aria-hidden="true">
        <div class="ring"></div>
        {#each Array(correct ? 24 : 12) as _, i}
            {@const angle = (i * 137.508) * Math.PI / 180}
            {@const length = 98 + i * 37 % 97}
            <i style:--x={Math.cos(angle)*length + "px"} style:--y={Math.sin(angle)*length*.7 + "px"}
                style:--spin={i*53+"deg"} style:--delay={(i%4)*22+"ms"}></i>
        {/each}
        <div class="badge">
            <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">
                <path pathLength="1" d={correct ? "M8 25 19 36 40 12" : "M11 11 37 37 M37 11 11 37"} />
            </svg>
            <div>{correct ? points ? "+" + points + " pts" : "¡Bien!" : expired ? "¡Venció!" : "¡Fallaste!"}</div>
            {#if correct && multiplier > 1}<b>×{multiplier}</b>{/if}
        </div>
    </div>
{/if}

<style>
    .impact { --ink:#06352c; --light:#a1ffdc; --rim:#26c79c; --spark:#ffd16c;
        position:fixed; z-index:999; pointer-events:none; inset:0; overflow:hidden; }
    .impact.miss { --ink:#571626; --light:#ffaba8; --rim:#ff526f; --spark:#ffa873; }
    .ring,.badge,i { position:absolute; top:29%; left:50%; translate:-50% -50%; }
    .badge { display:flex; align-items:center; gap:.35rem; white-space:nowrap;
        padding:.45rem 1.05rem .45rem .6rem; border-radius:1.2rem; background:var(--light); color:var(--ink);
        font:900 clamp(1.4rem,6vw,2.15rem)/1 system-ui; letter-spacing:-.04em; border:3px solid #fff;
        box-shadow:0 6px var(--rim),0 9px 0 #071823,0 10px 38px #05131d99;
        animation:pop .92s both; }
    .badge b { position:absolute; top:-1.2rem; right:-1.4rem; padding:.3rem .55rem; background:var(--spark);
        border:3px solid white; border-radius:.8rem; transform:rotate(12deg); font-size:1.25rem; }
    .miss .badge { animation:shake .88s both; }
    svg { width:1.45em; height:1.45em; }
    path { stroke-dasharray:1; animation:draw .23s ease-out both; }
    .ring { width:9rem; aspect-ratio:1; border-radius:50%; border:7px solid var(--light); animation:ripple .55s ease-out both; }
    i { width:9px; height:17px; border-radius:3px; background:var(--light); animation:burst .77s var(--delay) ease-out both; }
    i:nth-child(3n) { background:var(--spark); width:18px; height:18px; clip-path:polygon(50% 0,64% 36%,100% 50%,64% 64%,50% 100%,36% 64%,0 50%,36% 36%); }
    i:nth-child(3n+1) { background:white; width:6px; height:6px; }
    .miss i { clip-path:polygon(0 0,100% 75%,15% 100%); }
    @keyframes pop {
        0% { transform:scale(.25) rotate(-14deg); opacity:0; }
        18% { transform:scale(1.22) rotate(-6deg); opacity:1; }
        32%,65% { transform:rotate(-4deg); opacity:1; }
        100% { transform:translateY(-4rem) scale(.84); opacity:0; }
    }
    @keyframes shake {
        0%,100% { opacity:0; }
        12%,33% { transform:translateX(-13px) rotate(-6deg); opacity:1; }
        23%,43% { transform:translateX(10px) rotate(4deg); }
        55%,75% { transform:none; opacity:1; }
        100% { transform:translateY(2rem); }
    }
    @keyframes burst {
        from { transform:translate(0,0) rotate(0deg) scale(.15); opacity:1; }
        55% { opacity:1; }
        to { transform:translate(var(--x),var(--y)) rotate(var(--spin)) scale(1); opacity:0; }
    }
    @keyframes ripple { from { transform:scale(.3); } to { transform:scale(2); opacity:0; } }
    @keyframes draw { from { stroke-dashoffset:1; } }
    @media(prefers-reduced-motion:reduce) {
        .ring,i { display:none; }
        .impact .badge,path { animation:none; }
    }
</style>
