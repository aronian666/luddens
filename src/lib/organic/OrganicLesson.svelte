<script lang="ts">
    import { tick } from "svelte";
    import TimedTrialPage from "#lib/campaign/TimedTrialPage.svelte";
    import RoundScore from "#lib/campaign/RoundScore.svelte";
    import OrderStrip from "#lib/campaign/OrderStrip.svelte";
    import DeliveryEffect from "#lib/campaign/DeliveryEffect.svelte";
    import { catalog, lessons } from "./catalog.js";
    import { OrganicRound } from "./round.svelte.js";
    import type { OrganicUnit } from "./unit.svelte.js";
    import Structure from "./Structure.svelte";

    let { lesson, unit, backHref }: { lesson: typeof lessons[number]; unit: OrganicUnit; backHref: string } = $props();
    const examples = $derived(lesson.id === "repaso"
        ? lessons.slice(0,-1).map(l => catalog.find(c => c.family === l.id)!)
        : catalog.filter(c => c.family === lesson.id));
    let index = $state(0);
    let flipped = $state(false);
    let game = $state.raw<OrganicRound>();
    let form = $state<HTMLFormElement>();
    function start() {
        game = new OrganicRound(lesson.id, score => unit.record(lesson.id, score));
    }
    $effect(() => {
        const round = game;
        if (!round || round.line.finished) return;
        const timer = setInterval(() => round.tick(), 100);
        return () => clearInterval(timer);
    });
    $effect(() => {
        if (game?.line.active.id && !game.line.finished)
            void tick().then(() => (form?.querySelector("input") ?? form?.querySelector("h2"))?.focus({ preventScroll: true }));
    });
</script>

{#if !game}
    {@const sample = examples[index]}
    <main class="intro">
        <a class="text-mint" href={backHref}>← Nomenclatura orgánica</a>
        <div class="lesson">
            <div class="grid gap-4">
                <p class="eyebrow">Ejemplo interactivo</p>
                <h1 class="text-3xl font-extrabold sm:text-4xl">{lesson.title}</h1>
                <p class="leading-relaxed">{lesson.rule}</p>
                <div class="flex flex-wrap gap-2">
                    {#each examples as c, i}
                        <button aria-pressed={i === index} onclick={() => index = i}>{c.name}</button>
                    {/each}
                </div>
            </div>
            <section class="board grid gap-4 text-center" aria-live="polite">
                <div><p class="eyebrow">{sample.formula}</p><h2 class="text-xl font-bold">{sample.name}</h2></div>
                <div class="grid min-h-36 items-center"><Structure {sample} numbered reverse={flipped} /></div>
                <p>{sample.why}</p>
                {#if !sample.ring && sample.length > 1}
                    <button class="justify-self-center" onclick={() => flipped = !flipped}>Invertir dibujo ↔</button>
                {/if}
            </section>
            <button class="primary" onclick={start}>Practicar · 3 min 30 s →</button>
        </div>
    </main>
{:else}
    {@const round = game}
    {@const line = round.line}
    <TimedTrialPage title={lesson.title} {backHref} seconds={line.seconds} duration={line.duration} timeLabel={line.timeLabel}>
        {#if line.finished}
            <section class="board grid gap-4">
                <h2 class="text-xl font-bold">Tiempo agotado</h2>
                <p>{round.score} puntos · {round.stars}/3 ★ · Mejor marca {unit.path.find(t => t.id === lesson.id)?.best} puntos</p>
                <button class="primary" onclick={start}>Volver a jugar</button>
                <a class="text-center text-mint" href={backHref}>Volver a Orgánica</a>
            </section>
        {:else}
            <RoundScore session={round} />
            <OrderStrip tickets={line.tickets} active={line.active.id} locked={line.locked}
                select={id => line.select(id)} notice={line.notice} />
            {#key line.active.id}
                {@const order = line.active}
                {@const q = order.task}
                {@const reverse = q.mode === "estructura"}
                {@const written = q.mode === "escribir"}
                {#if round.feedback}
                    <DeliveryEffect correct={round.feedback.correct} points={round.feedback.points} multiplier={round.multiplier} />
                {/if}
                <form bind:this={form} class="board grid gap-3" onsubmit={e => { e.preventDefault(); round.submit(order.id); }}>
                    <h2 class="text-center text-lg font-bold" tabindex="-1">
                        {reverse ? "Elige la estructura de " + q.compound.name : written ? "Escribe el nombre sistemático" : "Elige el nombre de esta estructura"}
                    </h2>
                    {#if !reverse}
                        <Structure sample={q.compound} reverse={q.reverse} numbered={!!round.feedback} />
                    {/if}
                    {#if written}
                        <input class="rounded-xl border border-line bg-page p-3" required maxlength="72" autocomplete="off"
                            spellcheck="false" aria-label="Nombre sistemático" placeholder="Nombre sistemático"
                            disabled={line.locked} value={order.text} oninput={e => round.edit(order.id, e.currentTarget.value)} />
                    {:else}
                        <div class="grid grid-cols-2 gap-2" class:long={reverse && q.choices.some(c => c.length > 5)}>
                            {#each q.choices as choice}
                                <button type="button" disabled={line.locked} aria-pressed={order.text === choice.name}
                                    class:correct={!!round.feedback && choice === q.compound}
                                    class:miss={!!round.feedback && !round.feedback.correct && order.text === choice.name}
                                    onclick={() => round.edit(order.id, choice.name)}>
                                    {#if reverse}<Structure sample={choice} small />{:else}{choice.name}{/if}
                                </button>
                            {/each}
                        </div>
                    {/if}
                    {#if round.feedback}
                        <div role="status">
                            <strong class:text-mint={round.feedback.correct} class:text-warning={!round.feedback.correct}>
                                {round.feedback.correct ? "¡Correcto!" : "Respuesta correcta"} · {q.compound.name}
                            </strong>
                            <p>{q.compound.why}</p>
                        </div>
                    {:else}
                        <button class="primary" disabled={!order.text.trim()}>Entregar</button>
                        <details>
                            <summary class="cursor-pointer text-mint">Pista</summary>
                            <p>{lessons.find(l => l.id === q.compound.family)?.rule}</p>
                        </details>
                    {/if}
                </form>
            {/key}
        {/if}
    </TimedTrialPage>
{/if}

<style>
    .intro { min-height:100dvh; padding:1.4rem max(1rem,5vw); display:grid; grid-template-rows:auto 1fr; background:radial-gradient(ellipse at 75% 40%,#153039,transparent 60%),#0b131b; }
    .lesson { width:min(100%,67rem); margin:auto; display:grid; gap:1.5rem 5%; padding-block:1.5rem; align-items:center; }
    .eyebrow { font-size:.8rem; font-weight:750; color:var(--color-mint); letter-spacing:.09em; }
    .board { background:var(--color-panel); border-radius:1.3rem; padding:clamp(.8rem,3vw,1.6rem); border:1px solid var(--color-line); min-width:0; }
    button { border:1px solid #425b6c; background:#152632; min-height:2.8rem; padding:.55rem .8rem; border-radius:.9rem; font-weight:650; overflow-wrap:anywhere; }
    button:enabled { cursor:pointer; }
    button:enabled:hover, button[aria-pressed="true"], .correct { border-color:var(--color-mint); background:#224b44; }
    button.miss { background:#632c40; border-color:#ff919b; }
    button.primary { color:#102b28; background:var(--color-mint); box-shadow:0 4px #437f72; }
    button.primary:enabled:hover { background:#c7ffec; }
    .primary:disabled { opacity:.5; }
    @media(min-width:50rem) { .lesson { grid-template-columns:1fr 1.15fr; } .lesson .board { grid-column:2; grid-row:1/3; } }
    @media(max-width:36rem) { .long { grid-template-columns:1fr; } form button { padding:.35rem; } }
</style>
