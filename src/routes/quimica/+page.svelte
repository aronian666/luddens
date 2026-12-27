<script lang="ts">
    import { chemistryMap, type UnitId } from "#lib/chemistry/map.js";
    import { OrganicUnit } from "#lib/organic/unit.svelte.js";
    import { ChemistryTrials } from "#lib/chemistry/trial.svelte.js";
    import { ReactionCourse, courses } from "#lib/chemistry/reaction-course.svelte.js";
    import { AcidBaseUnit } from "#lib/chemistry/acid-base.svelte.js";
    import { NamingUnit } from "#lib/nomenclature/guided/unit.svelte.js";
    import { getContext } from "svelte";
    import UnitPath from "#lib/campaign/UnitPath.svelte";
    import { AtomicUnit } from "#lib/atom/atomic-unit.svelte.js";
    import { MoleculeUnit } from "#lib/molecule/guided/unit.svelte.js";

    import { MoleTrials } from "#lib/moles/trial.svelte.js";

    const chemistry = getContext<ChemistryTrials>(ChemistryTrials);
    const gases = $derived(chemistry.progress(chemistry.path("gases")));
    const moles = getContext<MoleTrials>(MoleTrials);
    const atom = getContext<AtomicUnit>(AtomicUnit);
    const molecule = getContext<MoleculeUnit>(MoleculeUnit);
    const reactions = getContext<ReactionCourse>(ReactionCourse);
    const acids = getContext<AcidBaseUnit>(AcidBaseUnit);
    const naming = getContext<NamingUnit>(NamingUnit);
    const organic = getContext<OrganicUnit>(OrganicUnit);
    const map = chemistryMap();
    const progress = (id: "acidos" | "soluciones" | "neutralizacion") => chemistry.section(id).levels.map(t => t.stars);
    const details = $derived({
        atomo: { clue: "Partículas, tabla periódica y configuración electrónica.", progress: atom.progress },
        molecula: { clue: "Enlaces, geometría y fuerzas intermoleculares.", progress: molecule.path.map(t => t.stars) },
        organica: { clue: "Cadenas, anillos y grupos funcionales.", progress: organic.path.map(t => t.stars) },
        nomenclatura: { clue: "Prefijos, oxidación, sistemas y funciones.", progress: naming.path.map(t => t.stars) },
        moles: { clue: "Masa molar, cantidad y pureza.", progress: moles.ladder.map(t => t.stars) },
        reacciones: { clue: courses.reacciones.clue, progress: reactions.path("reacciones").map(t => t.stars) },
        estequiometria: { clue: courses.estequiometria.clue, progress: reactions.path("estequiometria").map(t => t.stars) },
        acidos: { clue: "Iones, pares conjugados, pH, pOH y balanceo redox.", progress: [...acids.progress, ...progress("acidos")] },
        soluciones: { clue: "Sistemas dispersos, solubilidad y concentración.", progress: progress("soluciones") },
        gases: { clue: "Presión, volumen, temperatura y cantidad de gas.", progress: gases.levels.map(level => level.stars) },
        neutralizacion: { clue: "Punto de equivalencia y pH de la mezcla.", progress: progress("neutralizacion") },
    } satisfies Record<UnitId, { clue: string; progress: readonly number[] }>);
    const units = $derived(map.map(unit => ({ ...unit, ...details[unit.id] })));
</script>

<svelte:head><title>Camino de Química · Luddens</title></svelte:head>
<UnitPath title="Química" topics={units} />
