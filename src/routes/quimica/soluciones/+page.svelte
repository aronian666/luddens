<script lang="ts">
    import { getContext } from "svelte";
    import { resolve } from "$app/paths";
    import UnitPath from "#lib/campaign/UnitPath.svelte";
    import { ChemistryTrials } from "#lib/chemistry/trial.svelte.js";

    const trials = getContext<ChemistryTrials>(ChemistryTrials);
    const topics = $derived(trials.section("soluciones").levels.map(({ id, title, detail, stars, active }) => ({
        id, title, stars, clue: active ? "Retomar la ronda" : detail,
        href: resolve("/quimica/[camino=chemistryPath]/pruebas/[nivel]", { camino: "soluciones", nivel: id }),
    })));
</script>

<svelte:head><title>Mezclas y soluciones · Química · Luddens</title></svelte:head>
<UnitPath title="Mezclas y soluciones" unitId="soluciones" lab={resolve("/quimica/soluciones/laboratorio") + "?vista=molaridad"} {topics}
    sidePath={{ href: resolve("/quimica/molecula/[tema]", { tema: "interacciones" }), label: "Repasar fuerzas intermoleculares" }}
    stages={[{
        title: "Concentración de soluciones",
        clue: "Clasifica la mezcla y elige cómo expresar su concentración.",
        trunk: [{ id: "mezclas" }],
        branches: [
            { title: "Proporciones", lessons: [{ id: "porcentajes" }] },
            { title: "Moles por litro", lessons: [{ id: "molaridad" }, { id: "dilucion" }] },
            { title: "Equivalentes", lessons: [{ id: "normalidad" }] },
        ],
    }]} />
