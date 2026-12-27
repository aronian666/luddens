<script lang="ts">
    import { resolve } from "$app/paths";
    import type { AtomicUnit, TopicId } from "./atomic-unit.svelte.js";

    let { unit }: { unit: AtomicUnit } = $props();

    import UnitPath from "#lib/campaign/UnitPath.svelte";
    const topics = [
        {
            id: "construir",
            title: "Construir un átomo",
            clue: "Combina protones, neutrones y electrones.",
        },
        {
            id: "variantes",
            title: "Variantes",
            clue: "Empareja átomos e iones según sus partículas.",
        },
        {
            id: "tabla",
            title: "Tabla periódica",
            clue: "Ubica elementos por número atómico, período y grupo.",
        },
        {
            id: "configuracion",
            title: "Configuración electrónica",
            clue: "Suma los electrones para identificar el elemento.",
        },
        { id: "kernel", title: "Configuración abreviada", clue: "Usa un gas noble para escribir el kernel." },
        { id: "cuanticos", title: "Números cuánticos", clue: "Identifica el orbital y el espín del último electrón." },
    ] satisfies { id: TopicId; title: string; clue: string }[];
</script>

<UnitPath
    title="Dentro del átomo"
    unitId="atomo"
    stages={[
        { title: "Núcleo y electrones", clue: "Puedes estudiar las variantes y la tabla periódica en paralelo.",
          branches: [
              { title: "Partículas", lessons: [{ id: "construir" }, { id: "variantes" }] },
              { title: "Electrones", lessons: [{ id: "tabla" }, { id: "configuracion" }] },
          ] },
        { title: "Desde la configuración electrónica", clue: "Elige cómo describir los electrones.",
          branches: [{ title: "Abreviación", lessons: [{ id: "kernel" }] }, { title: "Orbitales", lessons: [{ id: "cuanticos" }] }] },
    ]}
    lab={resolve("/quimica/atomo/laboratorio")}
    topics={topics.map((topic) => ({
        ...topic,
        stars: unit.stars(topic.id),
        best: unit.best(topic.id),
        href: resolve("/quimica/atomo/[tema]", { tema: topic.id }),
    }))}
/>
