<script lang="ts">
    import DeliveryEffect from "#lib/campaign/DeliveryEffect.svelte";
    import OrderStrip from "#lib/campaign/OrderStrip.svelte";
    import { tick } from "svelte";
    import RoundScore from "#lib/campaign/RoundScore.svelte";
    import RoundCelebration from "#lib/campaign/RoundCelebration.svelte";
    import { ConceptRound, models, resonance, dipoles } from "./concepts.svelte.js";
    import { gallery, type Concept } from "./specimens.js";
    import MoleculeStage from "./MoleculeStage.svelte";
    import LewisDrawing from "./LewisDrawing.svelte";
    import ResonanceDiagram from "./ResonanceDiagram.svelte";
    import ForceDiagram from "./ForceDiagram.svelte";
    import { examples, forces } from "./forces.js";
    import DipoleDiagram from "./DipoleDiagram.svelte";

    let { topic, title, onexit, onscore }: {
        topic: Concept; title: string; onexit: () => void; onscore: (n: number) => void;
    } = $props();
    const samples = $derived(topic === "geometria" ? models : topic === "polaridad" ? dipoles : resonance);
    let index = $state(0);
    let pairIndex = $state(0);
    let distance = $state(0);
    let double = $state<number | null>(0);
    let reveal = $state(false);
    let game = $state.raw<ConceptRound>();
    let heading = $state<HTMLHeadingElement>();
    $effect(() => {
        const round = game;
        if (!round || round.finished) return;
        const timer = window.setInterval(() => round.tick(), 100);
        return () => window.clearInterval(timer);
    });
    $effect(() => {
        if (!game?.current || game.finished) return;
        void tick().then(() => heading?.focus());
    });
</script>

<main lang="es">
    {#if game?.finished}
        <RoundCelebration score={game.score} stars={game.stars} {onexit} />
    {:else if game}
        {@const round = game}
        {@const q = round.current}
        {@const locked = round.correct !== undefined}
        {@const model = gallery.find(m => m.formula === q.formula)}
        <section class="practice">
            <header><button onclick={onexit}>← Mapa</button><h1>{title}</h1><time role="timer" class:text-warning={round.line.seconds <= 15}>{round.line.timeLabel}</time></header>
            {#if locked}<DeliveryEffect correct={!!round.correct} points={round.points} multiplier={round.multiplier} />{/if}
            <RoundScore session={round} />
            <OrderStrip tickets={round.line.tickets} active={round.line.active.id} {locked}
                select={id => round.line.select(id)} notice={round.line.notice} />
            {#key q}
                <form onsubmit={e => { e.preventDefault(); if (round.submit()) onscore(round.score); }}>
                    <h2 tabindex="-1" bind:this={heading}>{q.prompt}</h2>
                    {#if q.pair}
                        <b>{q.formula}</b>
                        <div class="diagram"><ForceDiagram pair={q.pair} reveal={locked} /></div>
                    {:else if q.ion}
                        <b>{q.formula}</b>
                        <div class="diagram">
                            <ResonanceDiagram ion={q.ion} double={locked && q.ion.positions.includes(q.expected)
                                ? q.ion.positions.indexOf(q.expected) : q.double ?? 0} />
                        </div>
                    {:else if topic === "polaridad" && dipoles.some(d => d.formula === q.formula)}
                        <div class="diagram"><DipoleDiagram formula={q.formula} showSum={locked} /></div>
                    {:else if model}
                        <div class="diagram">
                            {#if topic === "geometria" && !locked}
                                <LewisDrawing m={model} final />
                            {:else}
                                <MoleculeStage m={model} />
                            {/if}
                        </div>
                    {/if}
                    {#if q.details}<p>{q.details}</p>{/if}
                    <div class="choices" role="group" aria-label="Opciones">
                        {#each q.choices as choice}
                            <button type="button" disabled={locked} aria-pressed={round.choice === choice}
                                class:good={locked && choice === q.expected}
                                class:miss={locked && choice === round.choice && choice !== q.expected}
                                onclick={() => round.choose(choice)}>{choice}</button>
                        {/each}
                    </div>
                    <div role="status">
                        {#if locked}
                            <div class="feedback" class:miss={!round.correct}>
                                <strong>{round.correct ? "¡Correcto!" : "Respuesta correcta"} · {q.expected}</strong>
                                <p>{q.explanation}</p>
                            </div>
                        {:else}
                            <button class="primary" disabled={!round.choice}>Entregar</button>
                        {/if}
                    </div>
                </form>
            {/key}
        </section>
    {:else}
        <section class="lesson">
            <header><button onclick={onexit}>← Moléculas</button><button onclick={() => game = new ConceptRound(topic)}>Ir a la práctica →</button></header>
            <article>
                <div class="copy">
                    <small>Moléculas · Geometría y enlaces</small>
                    <h1>{title}</h1>
                    {#if topic === "interacciones"}
                        <p>Las líneas continuas unen átomos dentro de una molécula. Los puntos muestran la atracción entre partículas distintas. Los símbolos δ+ y δ− indican cargas parciales.</p>
                        <p>Compara las cinco interacciones. En cada ejemplo destacamos una, aunque pueden coexistir varias.</p>
                        <div class="forces" role="group" aria-label="Tipos de interacción">
                            {#each forces as force, i}
                                <button aria-pressed={index === i} style:--accent={force.color}
                                    onclick={() => { index = i; pairIndex = 0; distance = 0; }}>
                                    <span>{i + 1}</span> {force.label}
                                </button>
                            {/each}
                        </div>
                    {:else}
                    {#if topic === "geometria"}
                        <p>Cuenta las regiones de electrones del átomo central. Cada enlace, incluso doble o triple, ocupa una región. Cada par libre ocupa otra.</p>
                        <p>Las regiones se separan entre sí. Arrastra el modelo 3D para girarlo. Para nombrar la forma, mira solo dónde quedan los átomos. Compara CH₄, NH₃ y H₂O.</p>
                    {:else if topic === "polaridad"}
                        <p>Las flechas apuntan hacia el átomo que atrae más los electrones del enlace. Imagina que unes la punta de una flecha con la base de la siguiente.</p>
                        <p>Si regresas al inicio, los dipolos se cancelan y la molécula es apolar. Si queda una flecha neta, es polar. Compara CO₂ y HCN.</p>
                    {:else}
                        <p>Elige otro oxígeno para el doble enlace. Un par libre forma el nuevo enlace π y el anterior vuelve a ser un par libre. Observa cómo cambia la carga formal.</p>
                        <p>Los núcleos y la carga total se conservan. Las formas de Lewis describen una sola estructura con electrones deslocalizados.</p>
                    {/if}
                    <div class="tabs" role="group" aria-label="Ejemplos">
                        {#each samples as sample, i}
                            <button aria-pressed={index === i} onclick={() => { index = i; double = 0; reveal = false; }}>{sample.formula}</button>
                        {/each}
                    </div>
                    {/if}
                </div>
                <div class="board">
                    {#if topic === "interacciones"}
                        {@const pair = examples[index][pairIndex]}
                        <div class="tabs" role="group" aria-label="Parejas de partículas">
                            {#each examples[index] as example, i}
                                <button aria-pressed={pairIndex === i} onclick={() => { pairIndex = i; distance = 0; }}>{example.formula}</button>
                            {/each}
                        </div>
                        <div class="pair"><ForceDiagram {pair} {distance} /></div>
                        <label class="distance">Acercar <input aria-label="Separación de las partículas" type="range" min="0" max="100" bind:value={distance} /> Separar</label>
                        <div aria-live="polite">
                            <b style:color={pair.style.color}>{pair.contact}</b>
                            <p>{pair.rule}</p>
                        </div>
                        <p class="note">Esquema cualitativo. La atracción se debilita al separar las partículas.</p>
                    {:else if topic === "geometria"}
                        {@const m = models[index]}
                        <div class="stage">
                            {#if reveal}<LewisDrawing {m} final />{:else}<MoleculeStage {m} />{/if}
                        </div>
                        <div class="tabs">
                            <button aria-pressed={!reveal} onclick={() => reveal = false}>Ver 3D</button>
                            <button aria-pressed={reveal} onclick={() => reveal = true}>Ver Lewis</button>
                        </div>
                        <div aria-live="polite">
                            <b>{m.geometry.shape} {m.angle ? "· ≈ " + m.angle + "°" : ""}</b>
                            <p>Centro {m.center} · {m.bonds.length} vecinos + {m.pairs[0]} {m.pairs[0] === 1 ? "par libre" : "pares libres"} = {m.domains} regiones</p>
                        </div>
                    {:else if topic === "polaridad"}
                        {@const d = dipoles[index]}
                        <div class="stage"><DipoleDiagram formula={d.formula} showSum={reveal} /></div>
                        <button aria-pressed={reveal} onclick={() => reveal = !reveal}>{reveal ? "Ocultar suma" : "Sumar dipolos"}</button>
                        <div aria-live="polite">
                            {#if reveal}
                                <b>{d.expected === "Sí" ? "Polar · Dipolo neto" : "Apolar · Suma cero"}</b>
                                <p>{d.explanation}</p>
                            {:else}<p>¿Quedará un dipolo neto? Las flechas representan direcciones, sin escala de magnitud.</p>{/if}
                        </div>
                    {:else}
                        {@const ion = resonance[index]}
                        <div class="stage"><ResonanceDiagram {ion} {double} /></div>
                        <div class="tabs" role="group" aria-label="Posición del doble enlace">
                            {#each ion.positions as position, i}
                                <button aria-pressed={double === i} onclick={() => double = i}>{position}</button>
                            {/each}
                            <button aria-pressed={double === null} onclick={() => double = null}>Híbrido</button>
                        </div>
                        <div aria-live="polite">
                            {#if double === null}
                                <b>Orden medio · {ion.order}</b>
                                <p>El enlace π se reparte entre {ion.count} enlaces equivalentes. Su orden medio es 1 + 1/{ion.count}. Se omiten los pares terminales y las cargas formales.</p>
                            {:else}
                                <b>{ion.formula} · Forma {double + 1} de {ion.count}</b>
                                <p>El O con enlace doble queda neutro. Cada O terminal con enlace simple tiene carga −1.</p>
                            {/if}
                        </div>
                    {/if}
                </div>
                <button class="primary" onclick={() => game = new ConceptRound(topic)}>Practicar · 2 min 30 s →</button>
            </article>
        </section>
    {/if}
</main>

<style>
    main { min-height: 100dvh; background: radial-gradient(ellipse at 65% 38%, #153339, transparent 62%), #0b131b; }
    section { width: min(100%, 67rem); padding: 1rem; margin: auto; }
    header, .tabs { display: flex; align-items: center; gap: .5rem; }
    header { justify-content: space-between; text-align: center; margin-bottom: .7rem; }
    header button { padding: 0; background: none; border: none; color: var(--color-mint); }
    .lesson { display: flex; flex-direction: column; min-height: 100dvh; }
    article { display: grid; grid-template-columns: 1fr 1.18fr; gap: 1rem 4%; margin: auto; align-items: center; }
    .copy, .board, form { display: grid; gap: .9rem; min-width: 0; }
    .board { grid-row: span 2; background: #10212b; border: 1px solid #34505e; border-radius: 1.5rem; padding: 1rem; justify-items: center; text-align: center; }
    .board div[aria-live] { min-height: 6rem; }
    .stage { width: 100%; height: clamp(14rem, 37dvh, 21rem); display: grid; place-items: center; }
    .stage :global(.drawing), .diagram :global(.drawing) { height: 100%; width: auto; max-width: 100%; }
    .stage, .diagram { grid-template-rows: minmax(0, 1fr); grid-template-columns: minmax(0, 1fr); }
    small, b { color: var(--color-mint); font-weight: 700; }
    small { text-transform: uppercase; letter-spacing: .12em; }
    h1, h2 { line-height: 1.15; font-weight: 740; text-wrap: balance; }
    .copy h1 { font-size: clamp(1.9rem, 4vw, 3.2rem); }
    p { color: #bfd2db; line-height: 1.5; }
    .tabs { flex-wrap: wrap; }
    .board .tabs { justify-content: center; }
    button { font-weight: 650; min-height: 2.8rem; border-radius: .8rem; padding: .45rem .8rem; background: #182d39; border: 1px solid #435965; cursor: pointer; }
    button:disabled { cursor: default; }
    button:enabled:hover { border-color: var(--color-mint); }
    button[aria-pressed=true], .good, .feedback { background: #1c433e; color: #9df8d6; border-color: #72dbb7; }
    button.miss, .miss { background: #45262c; color: #ffc5bf; border-color: #ff928a; }
    .primary { width: 100%; background: #98f2d2; color: #0b2724; box-shadow: 0 4px #459a83; }
    .primary:disabled { opacity: .45; }
    .forces { display:grid; gap:.4rem; }
    .forces button { text-align:left; }
    .forces span { display:inline-grid; place-items:center; width:1.65rem; aspect-ratio:1; background:var(--accent); color:#10212b; border-radius:50%; margin-right:.45rem; }
    .forces button[aria-pressed=true] { border-color:var(--accent); color:var(--accent); }
    .pair { width:100%; max-width:28rem; }
    .distance { display:flex; align-items:center; gap:.7rem; color:#b9d5de; font-size:.9rem; }
    input { min-width:0; width:min(37vw,12rem); accent-color:var(--color-mint); height:2rem; }
    .note { font-size:.82rem; }
    .practice { max-width: 40rem; }
    form { text-align: center; margin-top: 1rem; gap: .65rem; }
    h2 { font-size: 1.3rem; outline: none; }
    .diagram { height: clamp(9rem, 24dvh, 14rem); display: grid; place-items: center; }
    .choices { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: .5rem; }
    .choices button:last-child:nth-child(odd) { grid-column: span 2; }
    .feedback { padding: .65rem; border-radius: .8rem; }
    @media (max-width: 720px) {
        article { grid-template-columns: minmax(0,1fr); }
        .board { padding: .65rem; gap: .55rem; }
        .stage { height: 13rem; }
        .copy { gap: .6rem; }
        button { padding: .4rem .56rem; font-size: .91rem; }
        .practice { padding: .5rem .8rem 1rem; }
        .practice header { font-size: .85rem; }
    }
</style>
