<script lang="ts">
    import { onMount } from 'svelte';

    let { score, stars, onexit }: { score: number; stars: number; onexit: () => void } = $props();
    let title: HTMLHeadingElement;
    const duration = 3600;

    onMount(() => {
        title.focus();
        const timer = window.setTimeout(onexit, duration);
        return () => window.clearTimeout(timer);
    });
</script>

<section class="result" style:--duration={`${duration}ms`}>
    <div class="medals" aria-hidden="true">
        {#if stars}
            {#each Array(24) as _, i}
                <i style:--angle={`${i * 15}deg`} style:--delay={`${(i % 5) * 90}ms`}></i>
            {/each}
        {/if}
        {#each [1, 2, 3] as n}
            <svg viewBox="0 0 64 64" class:earned={n <= stars} style:--delay={`${n * 240}ms`}>
                <path d="M32 4 Q34 4 35 7 L42 21 58 23 Q63 24 59 29 L48 40 51 56 Q52 61 47 59 L32 51 17 59 Q12 61 13 56 L16 40 5 29 Q1 24 6 23 L22 21 29 7 Q30 4 32 4Z"/>
                <path d="M11 27 25 25 32 11 32 33Z" fill="white" opacity=".35"/>
            </svg>
        {/each}
    </div>
    <h1 bind:this={title} tabindex="-1" aria-describedby="round-result">
        {stars === 3 ? '¡Lo lograste!' : stars ? '¡Muy bien!' : '¡Sigue practicando!'}
    </h1>
    <p id="round-result">{score} puntos · {stars} de 3 estrellas</p>
    <small>Volviendo al camino…</small>
</section>

<style>
    .result {
        min-height: 100dvh;
        display: grid;
        place-content: center;
        justify-items: center;
        text-align: center;
        overflow: clip;
        background: radial-gradient(ellipse at center, #183e39, var(--color-page) 68%);
    }
    .medals { display: flex; position: relative; margin-bottom: 2rem; gap: .5rem; }
    svg { width: clamp(4rem, 20vw, 6rem); fill: var(--color-line); filter: drop-shadow(0 5px 0 #071116); }
    svg:nth-of-type(2) { translate: 0 -18%; scale: 1.12; }
    .earned { fill: #ffd35b; filter: drop-shadow(0 5px 0 #bf751e) drop-shadow(0 0 16px #ffc33c45); }
    h1 { font-size: clamp(1.8rem, 8vw, 3rem); font-weight: 850; color: var(--color-mint); outline: none; }
    p { font-size: 1.15rem; font-weight: 650; }
    small { color: var(--color-muted); margin-top: 2.5rem; }
    @media (prefers-reduced-motion: no-preference) {
        .earned { animation: pop .55s var(--delay) both; }
        i {
            position: absolute; left: 50%; top: 40%; width: 7px; height: 13px; border-radius: 2px;
            background: var(--color-mint); rotate: var(--angle); animation: burst 1.45s var(--delay) both;
        }
        i:nth-child(3n) { background: #ff9483; }
        i:nth-child(3n + 1) { background: #ffdc67; }
        small::after {
            content: ''; display: block; height: 3px; margin-top: .6rem; background: var(--color-mint);
            transform-origin: left; animation: countdown var(--duration) linear both;
        }
    }
    @keyframes pop {
        from { transform: scale(.35) rotate(-18deg); opacity: 0; }
        65% { transform: scale(1.2) rotate(6deg); }
        to { transform: scale(1); opacity: 1; }
    }
    @keyframes burst {
        from { transform: translateY(-2rem); opacity: 0; }
        25% { opacity: 1; }
        to { transform: translateY(-13rem) rotate(200deg); opacity: 0; }
    }
    @keyframes countdown { to { transform: scaleX(0); } }
</style>
