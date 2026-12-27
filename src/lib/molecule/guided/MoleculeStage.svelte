<script lang="ts">
    import { onMount } from "svelte";
    import type { MoleculeVisual } from "../molecule-visual.js";
    import type { Specimen } from "./specimens.js";
    import LewisDrawing from "./LewisDrawing.svelte";
    let { m, real = false, site, orbital }: { m: Specimen; real?: boolean; site?: number; orbital?: number } = $props();
    let canvas = $state<HTMLCanvasElement>();
    let scene = $state.raw<MoleculeVisual>();
    let unavailable = $state(false);
    onMount(() => {
        let disposed = false;
        import("../molecule-visual.js")
            .then(({ MoleculeVisual }) => {
                if (disposed || !canvas) return;
                scene = new MoleculeVisual(
                    canvas,
                    () => {},
                    () => {},
                );
            })
            .catch(() => (unavailable = true));
        return () => {
            disposed = true;
            scene?.dispose();
        };
    });
    $effect(() => {
        if (!scene) return;
        scene.setModel(real ? m.space : m.geometry, (id) => m.color(id));
        scene.magnify(1);
        if (!real) scene.magnify(1);
    });
    $effect(() => {
        if (!scene) return;
        const selected = site === undefined ? undefined : m.hybrids[site];
        if (selected) scene.setView({ mode: "hybrid", site: selected, orbital, schematic: true });
        else scene.setView({ mode: "structure" });
    });
</script>

<div class="viewer">
    {#if unavailable}
        <div class="fallback"><LewisDrawing {m} final />Para girar el modelo 3D se necesita WebGL 2.</div>
    {:else}
        <canvas
            bind:this={canvas}
            aria-label={m.name +
                " · " +
                (site !== undefined ? "Orbitales híbridos" : real ? "Modelo compacto" : "Esferas y varillas")}
        ></canvas>
        <div class="camera">
            <button aria-label="Alejar" onclick={() => scene?.magnify(-1)}>−</button>
            <button aria-label="Acercar" onclick={() => scene?.magnify(1)}>+</button>
            <button aria-label="Restablecer vista" onclick={() => scene?.orient("default")}>↺</button>
        </div>
    {/if}
</div>

<style>
    .viewer {
        position: relative;
        height: 100%;
        width: 100%;
        min-height: 0;
    }
    canvas {
        position: absolute;
        inset: 0;
        display: block;
        width: 100%;
        height: 100%;
        cursor: grab;
        touch-action: none;
    }
    canvas:active {
        cursor: grabbing;
    }
    .camera {
        position: absolute;
        bottom: 0.5rem;
        right: 0.5rem;
        display: flex;
        gap: 0.25rem;
    }
    button {
        background: #0b1925ce;
        border: 1px solid var(--color-line);
        border-radius: 0.6rem;
        width: 2.3rem;
        height: 2.3rem;
        font: 600 1.25rem var(--font-mono);
        cursor: pointer;
    }
    button:hover {
        border-color: var(--color-mint);
    }
    .fallback {
        max-width: 25rem;
        margin: auto;
        text-align: center;
    }
</style>
