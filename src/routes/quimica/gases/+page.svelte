<script lang="ts">
    import { getContext } from "svelte";
    import { resolve } from "$app/paths";
    import UnitPath from "#lib/campaign/UnitPath.svelte";
    import { ChemistryTrials } from "#lib/chemistry/trial.svelte.js";

    const trials = getContext<ChemistryTrials>(ChemistryTrials);
    const path = trials.path("gases");
    const topics = $derived(trials.progress(path).levels.map(({ id, title, detail, stars, active }) => ({
        id, title, stars, clue: active ? "Retomar la ronda" : detail,
        href: resolve("/quimica/[camino=chemistryPath]/pruebas/[nivel]", { camino: "gases", nivel: id }),
    })));
</script>

<svelte:head><title>Gases ideales · Química · Luddens</title></svelte:head>
<UnitPath title={path.label} unitId="gases" lab={resolve(path.labPath)} {topics}
    stages={[{
        title: "Leyes de los gases",
        clue: "Elige cualquier prueba o experimenta con el pistón en el laboratorio.",
        branches: [
            { title: "Ecuación de estado", lessons: [{ id: "presion" }, { id: "cantidad-gas" }] },
            { title: "Una variable constante", lessons: [{ id: "compresion" }, { id: "calentamiento" }, { id: "volumen-fijo" }] },
        ],
        join: { id: "ley-combinada" },
    }]}
/>
