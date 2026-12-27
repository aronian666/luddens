<script lang="ts">
    import { getContext } from "svelte";
    import { resolve } from "$app/paths";
    import UnitPath from "#lib/campaign/UnitPath.svelte";
    import { ChemistryTrials } from "#lib/chemistry/trial.svelte.js";

    const trials = getContext<ChemistryTrials>(ChemistryTrials);
    const topics = $derived(trials.section("neutralizacion").levels.map(({ id, title, detail, stars, active }) => ({
        id, title, stars, clue: active ? "Retomar la ronda" : detail,
        href: resolve("/quimica/[camino=chemistryPath]/pruebas/[nivel]", { camino: "soluciones", nivel: id }),
    })));
</script>

<svelte:head><title>Neutralización · Química · Luddens</title></svelte:head>
<UnitPath title="Neutralización" unitId="neutralizacion" {topics}
    lab={resolve("/quimica/soluciones/laboratorio") + "?desde=neutralizacion"}
    sidePath={{ href: resolve("/quimica/[unidad=reactionUnit]", { unidad: "estequiometria" }), label: "Repasar estequiometría" }}
    stages={[{ title: "Ácido y base en la misma muestra",
        clue: "Usa la proporción de la reacción para hallar la equivalencia. Después calcula el pH según qué reactivo sobra.",
        branches: [{ title: "", lessons: topics }] }]} />
