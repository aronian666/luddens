<script lang="ts">
    import { onMount } from "svelte";
    import { ElectronSampling } from "#lib/atom/electron-sampling.svelte.js";
    import { resolve } from "$app/paths";
    import LaboratoryWorkspace from "#lib/laboratory/LaboratoryWorkspace.svelte";
    import GuidedAtom from "#lib/atom/GuidedAtom.svelte";
    import { AtomSandbox } from "#lib/atom/atomic-unit.svelte.js";
    import { particleMaximum, type Particle } from "#lib/atom/atom.js";
    import { periodicCatalog } from "#lib/atom/elements.js";
    import { orbitalFamilies } from "#lib/atom/orbital-colors.js";
    import type { OrbitalRepresentation } from "#lib/atom/model-visual.js";

    const lab = new AtomSandbox();
    const sampling = new ElectronSampling();
    let nucleus = $state(false);
    let speed = $state(1);
    let inView = $state(false);
    const canSample = $derived(!nucleus && (lab.visibleKeys.length > 0 || !!lab.referenceKeys?.length));

    onMount(() => {
        const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
        const updateMotion = () => {
            if (motion.matches) sampling.pause();
        };
        if (motion.matches) sampling.advance();
        else sampling.play();
        const observer = new IntersectionObserver(([entry]) => (inView = entry.isIntersecting));
        observer.observe(scene);
        motion.addEventListener("change", updateMotion);
        return () => {
            observer.disconnect();
            motion.removeEventListener("change", updateMotion);
        };
    });

    let scene: HTMLDivElement;
    $effect(() => {
        if (!inView || !canSample || !sampling.playing) return;
        const timer = window.setInterval(() => {
            if (!document.hidden) sampling.advance();
        }, 500 / speed);
        return () => window.clearInterval(timer);
    });
    const particles = [
        ["protons", "Protones", "protón", "#ffaa66"],
        ["neutrons", "Neutrones", "neutrón", "#73bcdf"],
        ["electrons", "Electrones", "electrón", "#86f6c7"],
    ] as const;
    const atom = $derived(lab.atom);
    const groups = $derived(lab.sample.subshells.filter((group) => group.electrons));
    let pane = $state<"layers" | "canvas" | "inspector">("canvas");
    let mode = $state<OrbitalRepresentation>("surface");
    let fallback = $state(false);
    let search = $state("");
    const normalize = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
    const matches = $derived(
        periodicCatalog.filter((e) => {
            const term = normalize(search);
            return (
                normalize(e.name).includes(term) ||
                e.symbol.toLowerCase().startsWith(term) ||
                String(e.protons) === term
            );
        }),
    );

    function commit(kind: Particle, input: HTMLInputElement) {
        lab.setCount(kind, input.valueAsNumber);
        input.value = String(atom[kind]);
    }
</script>

<svelte:head><title>Laboratorio libre · Dentro del átomo · Luddens</title></svelte:head>

<LaboratoryWorkspace
    title="Laboratorio libre"
    backHref={resolve("/quimica/atomo")}
    backLabel="Mapa"
    layersLabel="Elementos"
    inspectorLabel="Orbitales"
    bind:pane
>
    {#snippet headerActions()}
        <a href={resolve("/quimica/atomo/tabla-periodica")}>Tabla periódica ↗</a>
    {/snippet}

    {#snippet layers()}
        <div class="sticky">
            <h2>Elementos <small>{matches.length}</small></h2>
            <input
                class="search"
                type="search"
                aria-label="Buscar elemento"
                placeholder="Nombre, símbolo o Z"
                bind:value={search}
            />
            <p>Elige un átomo neutro.</p>
        </div>
        <div class="list">
            {#each matches as element (element.protons)}
                <button
                    class="element"
                    aria-pressed={atom.protons === element.protons}
                    onclick={() => {
                        lab.select(element.protons);
                        nucleus = false;
                        pane = "canvas";
                    }}
                >
                    <small>{element.protons}</small><b>{element.symbol}</b>{element.name}
                </button>
            {:else}
                <p>Sin coincidencias.</p>
            {/each}
        </div>
    {/snippet}

    {#snippet canvas()}
        <div class="scene" bind:this={scene} class:illustrated={mode === "surface"}>
            <GuidedAtom
                {atom}
                reference={lab.reference}
                focus={nucleus ? "nucleus" : "electrons"}
                {mode}
                family="all"
                observation={sampling.frame ?? 0}
                visibleKeys={lab.visibleKeys}
                referenceKeys={lab.referenceKeys}
                playing={false}
                exploring={true}
                cue="sandbox"
                bind:fallback
            />
            <div class="readout">
                {#each lab.reference ? [lab.reference, atom] : [atom] as sample}
                    <div>
                        <h3>{sample.name}-{sample.mass}</h3>
                        <p>Z = {sample.protons} · A = {sample.mass} · Carga {sample.chargeLabel}</p>
                        <small>{sample.protons} p⁺ · {sample.neutrons} n⁰ · {sample.electrons} e⁻</small>
                    </div>
                {/each}
            </div>
            <div class="editor">
                {#if canSample}
                    <div class="playback" role="group" aria-label="Posiciones posibles de los electrones">
                        <button class="play" onclick={() => (sampling.playing ? sampling.pause() : sampling.play())}>
                            <span aria-hidden="true">{sampling.playing ? "Ⅱ" : "▶"}</span>
                            {sampling.playing ? "Pausar electrones" : "Animar electrones"}
                        </button>
                        <button
                            aria-label="Siguiente muestra"
                            title="Siguiente muestra"
                            onclick={() => {
                                sampling.pause();
                                sampling.advance();
                            }}
                        >
                            ▶│
                        </button>
                        <select aria-label="Velocidad de muestreo" bind:value={speed}>
                            {#each [0.5, 1, 2] as rate}
                                <option value={rate}>{rate}×</option>
                            {/each}
                        </select>
                    </div>
                {/if}
                {#if fallback}<p>Esquema 2D por capas · Activa WebGL 2 para ver las formas orbitales.</p>{/if}
                {#if lab.reference}<p>La muestra izquierda queda fija. Edita la derecha.</p>{/if}
                <div class="particles">
                    {#each particles as [kind, label, singular, color]}
                        <fieldset style:--color={color}>
                            <legend>{label}</legend>
                            <div class="counter">
                                <button
                                    aria-label={"Quitar un " + singular}
                                    disabled={!lab.canChange(kind, -1)}
                                    onclick={() => lab.change(kind, -1)}
                                >
                                    −
                                </button>
                                <input
                                    type="number"
                                    inputmode="numeric"
                                    min={kind === "protons" ? 1 : 0}
                                    max={particleMaximum[kind]}
                                    value={atom[kind]}
                                    aria-label={label}
                                    onchange={(e) => commit(kind, e.currentTarget)}
                                    onkeydown={(e) => {
                                        if (e.key === "Enter") e.currentTarget.blur();
                                    }}
                                />
                                <button
                                    aria-label={"Añadir un " + singular}
                                    disabled={!lab.canChange(kind, 1)}
                                    onclick={() => lab.change(kind, 1)}
                                >
                                    +
                                </button>
                            </div>
                        </fieldset>
                    {/each}
                </div>
                <p>Escribe las cantidades o usa − y +. No todas las composiciones son estables.</p>
            </div>
        </div>
    {/snippet}

    {#snippet inspector()}
        <div class="sticky">
            <h2>Orbitales <small>{lab.visibleKeys.length} de {lab.sample.occupiedOrbitals.length}</small></h2>
            <div class="filters">
                <button
                    onclick={() => {
                        lab.showOnly();
                        nucleus = false;
                    }}
                >
                    Todos
                </button>
                {#each orbitalFamilies as family, i}
                    <button
                        style:color={family.color}
                        aria-label={"Solo orbitales " + family.symbol}
                        disabled={!groups.some((g) => g.l === i)}
                        onclick={() => {
                            lab.showOnly(i);
                            nucleus = false;
                        }}
                    >
                        {family.symbol}
                    </button>
                {/each}
                <button onclick={() => lab.hideAll()}>Ocultar</button>
            </div>
            <p>Pulsa el subnivel o una caja para cambiar su visibilidad.</p>
        </div>
        <div class="groups">
            {#each groups as group (group.name)}
                {@const active = group.orbitals.filter((o) => lab.visible(o)).length}
                {@const total = group.orbitals.filter((o) => o.electrons).length}
                <div class="sub" style:--color={orbitalFamilies[group.l].color}>
                    <button
                        class="subname"
                        aria-label={"Subnivel " + group.name}
                        aria-pressed={active === total ? true : active ? "mixed" : false}
                        onclick={() => {
                            lab.toggle(group.orbitals);
                            nucleus = false;
                        }}
                    >
                        {group.name}<sup>{group.electrons}</sup>
                    </button>
                    <div class="boxes">
                        {#each group.orbitals as orbital}
                            {@const name = group.name + " · " + orbital.label}
                            <button
                                class="box"
                                title={name}
                                aria-label={name}
                                disabled={!orbital.electrons}
                                aria-pressed={lab.visible(orbital)}
                                onclick={() => {
                                    lab.toggle([orbital]);
                                    nucleus = false;
                                }}
                            >
                                {#if group.l === 1 || group.l === 2}
                                    <span class="axis">{orbital.label}</span>
                                {/if}
                                {orbital.electrons === 2 ? "↑↓" : orbital.electrons ? "↑" : ""}
                            </button>
                        {/each}
                    </div>
                </div>
            {:else}
                <p>Agrega electrones para ocupar orbitales.</p>
            {/each}
            {#if lab.sample.estimated}<p>Configuración estimada.</p>{/if}
        </div>
    {/snippet}
    {#snippet tools()}
        {#if !fallback}
            <button
                aria-pressed={!nucleus && mode === "surface"}
                onclick={() => {
                    mode = "surface";
                    nucleus = false;
                }}
            >
                Aprender
            </button>
            <button
                aria-pressed={!nucleus && mode === "density"}
                onclick={() => {
                    mode = "density";
                    nucleus = false;
                }}
            >
                Realista
            </button>
        {/if}
        <button aria-pressed={nucleus} onclick={() => (nucleus = !nucleus)}>Núcleo</button>
        <button aria-pressed={!!lab.reference} onclick={() => lab.compare()}>Comparar</button>
        <button
            aria-label="Reiniciar laboratorio"
            title="Reiniciar laboratorio"
            onclick={() => {
                lab.start();
                mode = "surface";
                nucleus = false;
                search = "";
                pane = "canvas";
            }}
        >
            ↺
        </button>
    {/snippet}
</LaboratoryWorkspace>

<style>
    button,
    input {
        border: 1px solid var(--color-line);
        border-radius: 0.55rem;
        background: #101b26;
        color: var(--color-ink);
        min-width: 0;
    }
    button {
        min-height: 2.3rem;
        padding: 0.3rem 0.55rem;
        font-size: 0.82rem;
        font-weight: 650;
        cursor: pointer;
    }
    button:enabled:hover,
    button:focus-visible,
    input:focus {
        border-color: var(--color, var(--color-mint));
    }
    button:disabled {
        opacity: 0.35;
        cursor: default;
    }
    button[aria-pressed="true"] {
        background: #1c3b37;
        color: var(--color-mint);
        border-color: #437a70;
    }
    p,
    small {
        font-size: 0.75rem;
        line-height: 1.45;
        color: var(--color-muted);
    }
    a {
        font-size: 0.8rem;
        color: var(--color-mint);
    }
    .sticky {
        position: sticky;
        top: 0;
        z-index: 1;
        padding: 0.8rem;
        background: var(--workbench-panel);
        border-bottom: 1px solid var(--color-line);
        display: grid;
        gap: 0.5rem;
    }
    h2 {
        font-size: 0.95rem;
        font-weight: 700;
        display: flex;
        align-items: center;
        justify-content: space-between;
    }
    .search {
        width: 100%;
        padding: 0.55rem;
        font-size: 0.8rem;
    }
    .list,
    .groups {
        padding: 0.5rem;
        display: grid;
        gap: 0.21rem;
    }
    .element {
        display: grid;
        grid-template-columns: 1.6rem 1.65rem 1fr;
        gap: 0.2rem;
        text-align: left;
        align-items: center;
        background: none;
        border-color: transparent;
        font-size: 0.76rem;
        padding-inline: 0.3rem;
    }
    .element b {
        font: 700 1rem var(--font-mono);
        color: var(--color-mint);
    }
    .scene {
        position: relative;
        display: grid;
        grid-template-rows: auto minmax(0, 1fr) auto;
        grid-template-columns: minmax(0, 1fr);
        background: radial-gradient(ellipse, #162639, #060d14 75%);
        overflow: hidden;
    }
    .illustrated {
        background:
            radial-gradient(#81f5cb13 1px, transparent 1px) center/22px 22px,
            radial-gradient(ellipse at 50% 40%, #1d4350, var(--color-page) 73%);
    }
    .readout,
    .editor {
        position: relative;
        display: flex;
        align-items: center;
        justify-content: space-around;
        text-align: center;
        padding: 1rem 0.4rem;
    }
    .readout {
        grid-area: 1/1;
        pointer-events: none;
    }
    h3 {
        font-size: clamp(1rem, 2vw, 1.45rem);
        font-weight: 750;
    }
    .editor {
        grid-area: 3/1;
        flex-direction: column;
        gap: 0.65rem;
    }
    .playback {
        display: flex;
        align-items: center;
        gap: 0.3rem;
    }
    .playback select {
        min-height: 2.3rem;
        border: 1px solid var(--color-line);
        border-radius: 0.55rem;
        background: #101b26;
        font: 600 0.82rem var(--font-mono);
        padding: 0 0.4rem;
        cursor: pointer;
    }
    .play {
        min-width: 9rem;
        color: var(--color-mint);
        background: #16342f;
        border-color: #437a70;
    }
    .particles {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: clamp(0.2rem, 1vw, 1rem);
        width: min(100%, 32rem);
    }
    fieldset {
        min-width: 0;
    }
    legend {
        color: var(--color);
        font-size: 0.82rem;
        font-weight: 700;
        margin: 0 auto 0.35rem;
    }
    .counter {
        display: grid;
        grid-template-columns: 1fr 1.35fr 1fr;
        gap: 2px;
    }
    .counter button {
        padding: 0;
        font-size: 1.2rem;
    }
    .counter input {
        appearance: textfield;
        text-align: center;
        color: var(--color);
        font: 700 1rem var(--font-mono);
        width: 100%;
    }
    input::-webkit-inner-spin-button,
    input::-webkit-outer-spin-button {
        appearance: none;
    }
    .filters,
    .boxes,
    .sub {
        display: flex;
        gap: 0.2rem;
        align-items: center;
    }
    .filters button,
    .box {
        flex: 1;
        padding: 0.2rem;
    }
    .filters button:first-child,
    .filters button:last-child {
        flex: 0 0 auto;
        padding-inline: 0.45rem;
    }
    .boxes {
        flex: 1;
    }
    .subname {
        width: 2.9rem;
        font-family: var(--font-mono);
        padding: 0;
        font-size: 1rem;
    }
    .subname[aria-pressed="mixed"] {
        color: var(--color);
        border-style: dashed;
    }
    .sub button[aria-pressed="true"] {
        color: var(--color);
        border-color: color-mix(in srgb, var(--color) 58%, transparent);
        background: color-mix(in srgb, var(--color) 12%, #101b26);
    }
    .sub button[aria-pressed="false"] {
        color: #82909f;
    }
    .axis {
        display: block;
        font: 600 0.63rem/1.1 var(--font-mono);
    }
    .box {
        font: 700 1rem var(--font-mono);
        max-width: 3rem;
        white-space: nowrap;
        padding: 0;
    }
    @media (max-width: 33rem) {
        button {
            font-size: 0.74rem;
            padding: 0.25rem 0.35rem;
        }
        a {
            font-size: 0.72rem;
        }
    }
</style>
