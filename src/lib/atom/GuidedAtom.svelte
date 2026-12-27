<script lang="ts">
    import { onMount } from "svelte";
    import type { Atom } from "./atom.js";
    import type { OrbitalRepresentation } from "./model-visual.js";
    import { GuidedVisual, electronShells, type GuidedFocus } from "./guided-visual.js";

    let {
        atom,
        focus,
        reference,
        playing,
        cue,
        exploring,
        mode,
        family,
        visibleKeys,
        referenceKeys,
        observation,
        fallback = $bindable(false),
    }: {
        atom: Atom;
        focus: GuidedFocus;
        reference?: Atom;
        playing: boolean;
        cue: string;
        exploring: boolean;
        mode: OrbitalRepresentation;
        family: "all" | "s" | "p";
        observation?: number;
        referenceKeys?: readonly string[];
        visibleKeys?: readonly string[];
        fallback?: boolean;
    } = $props();

    let canvas = $state<HTMLCanvasElement>();
    let visual = $state.raw<GuidedVisual>();
    let stage = $state<HTMLDivElement>();
    const samples = $derived(reference ? [reference, atom] : [atom]);
    const fullAtom = $derived(focus === "atom" || focus === "electrons");
    const view = $derived.by(() => {
        if (!fullAtom) return "Núcleo";
        if (fallback) return "Capas electrónicas";
        if (focus === "electrons") return "Muestras de electrones";
        return mode === "density" ? "Densidad de probabilidad" : "Superficies orbitales";
    });
    const label = $derived.by(() => {
        const names = samples.map((a) => {
            const name = `${a.name}-${a.mass}${a.charge ? `, carga ${a.chargeLabel}` : ""}`;
            return focus === "electrons" ? `${name}, ${a.electrons} electrones` : name;
        });
        return `${view}: ${names.join(" y ")}`;
    });

    onMount(() => {
        const viewer = canvas && stage && GuidedVisual.create(canvas, stage);
        if (!viewer) {
            fallback = true;
            return;
        }
        visual = viewer;
        return () => viewer.dispose();
    });

    $effect(() => visual?.show(samples, focus, exploring, mode, family, playing, cue, visibleKeys, referenceKeys));
    $effect(() => visual?.showObservation(observation));
</script>

{#if fallback}
    <div role="img" aria-label={label}>
        {#each samples as sample, i}
            {@const shells = electronShells(sample, i === samples.length - 1 ? visibleKeys : referenceKeys)}
            {@const radius = fullAtom ? (shells.at(-1)?.radius ?? 0.75) + 0.22 : 0.85}
            <svg aria-hidden="true" viewBox={`${-radius} ${-radius} ${2 * radius} ${2 * radius}`}>
                {#if fullAtom}
                    {#each shells as shell}
                        <circle r={shell.radius} fill="none" stroke="#8eeedc" stroke-opacity=".5" stroke-width=".014" />
                        {#each shell.angles as base, index}
                            {@const angle =
                                observation === undefined
                                    ? base
                                    : base +
                                      (Math.sin((observation + 1) * (index + 1) * 12.9898 + shell.radius) * Math.PI) /
                                          shell.angles.length}
                            <circle
                                cx={shell.radius * Math.cos(angle)}
                                cy={shell.radius * Math.sin(angle)}
                                r=".085"
                                fill="#85ffda"
                            />
                        {/each}
                    {/each}
                {/if}
                {#each { length: sample.mass } as _, i}
                    {@const kind = i < sample.protons ? "protons" : "neutrons"}
                    {@const distance = 0.58 * Math.sqrt(i / sample.mass)}
                    <circle
                        cx={distance * Math.cos(i * 2.4)}
                        cy={distance * Math.sin(i * 2.4)}
                        r={Math.min(0.18, 0.47 / Math.sqrt(sample.mass))}
                        fill={kind === "protons" ? "#ffaa66" : "#73bcdf"}
                        opacity={fullAtom || focus === "nucleus" || focus === kind ? 1 : 0.22}
                    />
                {/each}
            </svg>
        {/each}
    </div>
{:else}
    <canvas bind:this={canvas} aria-label={label}></canvas>
    <div class="stage" bind:this={stage}></div>
{/if}

<style>
    canvas,
    div,
    svg {
        display: block;
        width: 100%;
        height: 100%;
        min-width: 0;
    }
    div {
        display: flex;
        grid-area: 2 / 1;
    }
    .stage {
        pointer-events: none;
    }
    canvas {
        position: absolute;
        inset: 0;
        touch-action: none;
        cursor: grab;
    }
    canvas:active {
        cursor: grabbing;
    }
</style>
