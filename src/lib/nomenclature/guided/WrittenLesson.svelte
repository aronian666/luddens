<script lang="ts">
    import DeliveryEffect from "#lib/campaign/DeliveryEffect.svelte";
    import { tick } from "svelte";
    import { resolve } from "$app/paths";
    import OrderStrip from "#lib/campaign/OrderStrip.svelte";
    import RoundScore from "#lib/campaign/RoundScore.svelte";
    import { assignments, modules, comparisons, systems, formula } from "./curriculum.js";
    import type { NamingUnit, WrittenTopic } from "./unit.svelte.js";
    import { WrittenRound } from "./written.svelte.js";

    let { topic, title, unit, back }: { topic: WrittenTopic; title: string; unit: NamingUnit; back: string } = $props();
    const lesson = $derived(topic === "mixto" || topic === "sistemas" || topic === "examen" ? undefined : modules[topic]);
    const exam = $derived(topic === "examen");
    let index = $state(0);
    let round = $state.raw<WrittenRound>();
    let input = $state<HTMLInputElement>();
    let result = $state<HTMLHeadingElement>();
    const returnHref = $derived(back + "#" + topic);

    function start(review = false) {
        round = new WrittenRound(review ? "repaso" : topic, unit.attempts, unit.review);
    }
    function save(game: WrittenRound) {
        if (game.topic === "examen") unit.finishExam(game.best.passed, game.best.hits, game.pending);
        else if (game.topic === "repaso") unit.finishReview(game.pending);
    }
    function check(game: WrittenRound) {
        if (!game.submit()) return;
        if (!exam) unit.score(topic, game.score);
        if (game.topic === "examen" && game.total % 17 === 0 && game.best.passed)
            unit.score(topic, game.best.hits);
    }
    $effect(() => {
        const game = round;
        if (!game?.line) return;
        const timer = setInterval(() => {
            game.tick();
            if (game.finished) {
                clearInterval(timer);
                save(game);
            }
        }, 100);
        return () => clearInterval(timer);
    });
    $effect(() => {
        const game = round;
        if (!game) return;
        if (game.finished) {
            void tick().then(() => result?.focus());
        } else if (game.feedback && !game.line) {
            const timer = setTimeout(() => {
                game.advanceReview();
                if (game.finished) save(game);
            }, game.feedback.correct ? 1600 : 4200);
            return () => clearTimeout(timer);
        } else {
            if (game.current && !game.feedback) void tick().then(() => input?.focus());
        }
    });
</script>

<main lang="es">
    <section>
        <header>
            <a href={returnHref}>← Nomenclatura</a>
            {#if round && !round.finished}
                {#if round.line}<time role="timer" class:wrong={round.line.seconds <= 15}>{round.line.timeLabel}</time>
                {:else}<b>{round.index + 1} / {round.total}</b>{/if}
            {:else}<span>Inorgánica</span>{/if}
        </header>
        {#if !round}
            <article>
                <small>{exam ? "Evaluación final" : "Aprende y practica"}</small>
                <h1>{title}</h1>
                {#if lesson}
                    {@const sample = lesson.examples[index]}
                    <p>{lesson.rule}</p>
                    <div class="choices" role="group" aria-label="Ejemplos">
                        {#each lesson.examples as item, i}
                            <button aria-pressed={i === index} onclick={() => index = i}>
                                {topic === "valencia" ? i + 1 : formula(item[0])}
                            </button>
                        {/each}
                    </div>
                    <div class="example" aria-live="polite">
                        <strong>{formula(sample[0])}</strong>
                        <span>{sample[1]}</span>
                        {#if topic === "reglas"}<p>{assignments[sample[0]]}</p>{/if}
                        {#if sample.length > 2}<p>También se admite {sample.slice(2).join(" o ")}.</p>{/if}
                    </div>
                {:else if topic === "sistemas"}
                    <p>Compara cómo cambia el nombre. La sistemática cuenta átomos, Stock indica el número de oxidación y la tradicional usa la raíz del metal con -oso o -ico.</p>
                    <div class="choices" role="group" aria-label="Ejemplos">
                        {#each comparisons as c, i}
                            <button aria-pressed={i === index} onclick={() => index = i}>{c.formula}</button>
                        {/each}
                    </div>
                    <dl class="panel" aria-live="polite">
                        {#each systems as system, i}
                            <div><dt>{system}</dt><dd>{comparisons[index].names[i]}</dd></div>
                        {/each}
                    </dl>
                {:else if exam}
                    <p>Tienes 6 minutos para entregar pedidos sin pistas. Sigue el orden de llegada. Se evalúa tu mejor bloque completo de 17 pedidos. Puedes seguir sumando bloques hasta que se agote el tiempo.</p>
                    <div class="panel">
                        <h2>Para aprobar</h2>
                        <p>Consigue al menos 14 de 17 aciertos, con un mínimo de 5 de 7 fórmulas y 7 de 9 nombres. La pregunta restante evalúa valencia u oxidación.</p>
                        <p>Al aprobar, ganas una estrella con 14 o 15 aciertos, dos con 16 y tres con 17. Recibirás la corrección al final.</p>
                    </div>
                    {#if unit.review.length}
                        <button onclick={() => start(true)}>Repasar {unit.review.length} errores pendientes</button>
                        <p>Al terminar otro examen, sus errores sustituirán los pendientes.</p>
                    {/if}
                {:else}
                    <p>Combina familias en pedidos aleatorios sin opciones. Identifica los iones, equilibra las cargas y comprueba la proporción mínima. Recibirás la solución después de cada respuesta.</p>
                {/if}
                {#if !exam}<p><b>Turno de 3 minutos.</b> Elige entre tres pedidos. Al entregar uno llega otro. Si vence un pedido, pierdes la racha.</p>{/if}
                <p class="note">Usa números normales o subíndices. Respeta las mayúsculas en los símbolos. Para los hidratos puedes escribir un punto. Incluye (ac) o (g) cuando se distinga el estado.</p>
                <button class="primary" onclick={() => start()}>{exam ? "Empezar examen" : "Practicar"} →</button>
            </article>
        {:else if round.finished}
            {@const review = round.topic === "repaso"}
            <article>
                <small>{review ? "Repaso" : title}</small>
                <h1 tabindex="-1" bind:this={result}>{review ? "Repaso terminado" : exam ? round.best.passed ? "Examen aprobado" : "Examen no aprobado" : "Turno terminado"}</h1>
                <div class="panel">
                    <h2>{round.hits} de {round.total} aciertos</h2>
                    {#if exam && !review}
                        {#if round.total >= 17}
                            <p>Mejor bloque · {round.best.hits}/17 · Fórmulas {round.best.formulas}/7 · Nombres {round.best.names}/9</p>
                        {:else}<p>Faltaron {17 - round.total} entregas para completar el primer bloque.</p>{/if}
                        <p>Mínimos para aprobar · 14 aciertos, 5 fórmulas y 7 nombres.</p>
                    {:else if !review}
                        <RoundScore session={round} />
                    {:else}<p>El repaso conserva la nota del examen.</p>{/if}
                </div>
                {#if exam && unit.review.length}
                    <button class="primary" onclick={() => start(true)}>Repasar mis errores →</button>
                {/if}
                <div class="choices">
                    <a href={returnHref}>Volver al mapa</a>
                    <button onclick={() => start()}>{exam ? "Nuevo examen" : "Repetir práctica"}</button>
                </div>
                {#if round.mistakes.length}<h2>Qué repasar</h2>{/if}
                {#each round.mistakes as mistake}
                    {@const q = mistake.question}
                    <div class="panel">
                        <small>{q.label}</small>
                        <h2>{q.source}</h2>
                        <p>Escribiste <del>{mistake.response}</del></p>
                        <b>{q.answer}</b>
                        <p>{q.explain(mistake.response)}</p>
                        <a href={resolve("/quimica/nomenclatura/[tema]", { tema: Object.hasOwn(modules, q.skill) ? q.skill : "sistemas" })}>Practicar este tema →</a>
                    </div>
                {/each}
            </article>
        {:else}
            {@const game = round}
            {@const q = game.current}
            {#if game.last}
                {#key game.last}
                    <DeliveryEffect correct={game.last.correct} points={exam ? undefined : game.last.points} multiplier={game.last.multiplier} />
                {/key}
            {/if}
            <article>
                <h1 class="compact">{game.topic === "repaso" ? "Repaso de errores" : title}</h1>
                {#if game.line}
                    {@const line = game.line}
                    <progress value={line.seconds} max={line.duration} aria-label="Tiempo restante"></progress>
                    <OrderStrip tickets={line.tickets} active={line.active.id} notice={line.notice}
                        locked={line.locked} select={exam ? undefined : id => line.select(id)} />
                    {#if exam}<p>Bloque {Math.floor(game.total / 17) + 1} · {game.total % 17} de 17 entregados</p>{/if}
                {:else}<progress value={game.index} max={game.total} aria-label="Preguntas entregadas"></progress>{/if}
                {#if !exam}<RoundScore session={game} />{/if}
                {#key q}
                    <form onsubmit={e => { e.preventDefault(); check(game); }}>
                        <label for="answer">
                            {q.prompt}
                            <strong>{q.source}</strong>
                        </label>
                        <input id="answer" bind:this={input} bind:value={game.answer} readonly={!!game.feedback}
                            autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="120" required
                            placeholder={q.classification ? "Clasificación" : q.numeric ? "Valor" : q.reverse ? "Fórmula" : "Nombre"} />
                        <button class="primary" disabled={!game.ready}>
                            {game.line ? "Entregar" : "Comprobar"}
                        </button>
                        {#if game.topic === "examen"}
                            <button type="button" onclick={() => { game.answer = "Sin respuesta"; check(game); }}>No lo sé</button>
                        {/if}
                        <div role="status">
                            {#if game.feedback}
                                <div class="panel">
                                    <b class:wrong={!game.feedback.correct}>{game.feedback.correct ? "¡Correcto!" : "Respuesta esperada"} · {q.answer}</b>
                                    {#if !game.feedback.correct}<p>{q.explain(game.feedback.response)}</p>{/if}
                                </div>
                            {/if}
                        </div>
                    </form>
                {/key}
            </article>
        {/if}
    </section>
</main>

<style>
    main { min-height: 100dvh; background: radial-gradient(ellipse at 60% 25%, #15343b, transparent 65%), #0b131b; }
    section { width: min(100%, 46rem); margin: auto; padding: 1rem clamp(1rem,4vw,2rem) 3rem; }
    header, .choices, dl div { display: flex; align-items: center; flex-wrap: wrap; gap: .5rem; }
    header, dl div { justify-content: space-between; }
    header { color: var(--color-muted); margin-bottom: clamp(1.3rem,6dvh,4rem); }
    article, form, label, .example, .panel { display: grid; gap: 1rem; min-width: 0; overflow-wrap: anywhere; }
    form { text-align: center; margin-top: 1rem; }
    h1, h2, strong { font-weight: 730; line-height: 1.15; text-wrap: balance; }
    h1, strong { font-size: clamp(1.8rem,5vw,2.55rem); }
    h2, .compact { font-size: 1.3rem; }
    strong { color: #ffda97; }
    p { color: #c3d6db; line-height: 1.55; }
    a, small, b, dt { color: var(--color-mint); font-weight: 650; }
    a { display: inline-flex; min-height: 44px; align-items: center; }
    small { text-transform: uppercase; letter-spacing: .1em; }
    .example, .panel { padding: clamp(.85rem,3vw,1.35rem); background: #11232e; border: 1px solid #314954; border-radius: 1rem; gap: .7rem; }
    .example { text-align: center; font-size: 1.25rem; }
    .example p, .note { font-size: .9rem; }
    .choices a { margin-right: auto; }
    button, input { background: #1a303b; border: 1px solid #455f6d; border-radius: .8rem; min-height: 46px; padding: .55rem .85rem; font-weight: 650; }
    button { cursor: pointer; }
    button[aria-pressed=true], button:hover { border-color: var(--color-mint); color: var(--color-mint); background: #1b403c; }
    button.primary { background: #98f2d2; color: #0c2c26; box-shadow: 0 4px #459a83; }
    button:disabled { cursor: default; opacity: .5; }
    input { width: 100%; font-size: 1.15rem; min-width: 0; text-align: center; }
    progress { width: 100%; height: .55rem; accent-color: var(--color-mint); }
    .wrong, del { color: #ffaca5; }
</style>
