<script lang="ts">
    import { getContext } from "svelte";
    import { resolve } from "$app/paths";
    import UnitPath from "#lib/campaign/UnitPath.svelte";
    import { AcidBaseUnit } from "#lib/chemistry/acid-base.svelte.js";
    import { media } from "#lib/chemistry/medium-balance.svelte.js";

    import { ChemistryTrials } from "#lib/chemistry/trial.svelte.js";
    const trials = getContext<ChemistryTrials>(ChemistryTrials);
    const unit = getContext<AcidBaseUnit>(AcidBaseUnit);
    const topics = $derived([
        { id: "protones", title: "Transferencia de protones", clue: "Reconoce ácidos, bases y pares conjugados en agua.",
          href: resolve("/quimica/acidos-bases/protones"), stars: unit.stars },
        ...trials.section("acidos").levels.map(({ id, title, stars, active, detail }) => ({
            id, title, stars, clue: active ? "Retomar la ronda" : detail,
            href: resolve("/quimica/[camino=chemistryPath]/pruebas/[nivel]", { camino: "soluciones", nivel: id }),
        })),
        ...media.map(m => ({ ...m, stars: unit.balanceStars(m.id), href: resolve("/quimica/acidos-bases/[medio]", { medio: m.id }) })),
    ]);
</script>

<svelte:head><title>Ácidos y bases · Química · Luddens</title></svelte:head>
<UnitPath title="Ácidos y bases" unitId="acidos" {topics} lab={resolve("/quimica/soluciones/laboratorio") + "?desde=acidos"}
    sidePath={{ href: resolve("/quimica/nomenclatura") + "#stage-2", label: "Repasar funciones inorgánicas" }}
    stages={[
        { title: "Ácidos y bases en agua", clue: "Identifica qué iones se forman y calcula la acidez de la muestra.",
          branches: [
            { title: "Iones y protones", lessons: [{ id: "iones-agua" }, { id: "protones" }] },
            { title: "Acidez del agua", lessons: [{ id: "ph" }, { id: "ph-desde-poh" }] },
          ] },
        { title: "Balanceo redox", clue: "En una reacción redox se transfieren electrones. El medio determina qué iones puedes usar para balancearla.",
          branches: media.map(m => ({ title: m.id === "acido" ? "H⁺" : "OH⁻", lessons: [m] })) },
    ]} />
