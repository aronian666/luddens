<script lang="ts">
    import { getContext } from "svelte";
    import { resolve } from "$app/paths";
    import UnitPath from "#lib/campaign/UnitPath.svelte";
    import { MoleculeUnit } from "#lib/molecule/guided/unit.svelte.js";
    const unit = getContext<MoleculeUnit>(MoleculeUnit);
</script>

<svelte:head><title>Moléculas · Química · Luddens</title></svelte:head>
<UnitPath
    title="Moléculas"
    unitId="molecula"
    stages={[{ title: "Enlaces y forma", clue: "Desde los enlaces simples puedes explorar la estructura o la forma.",
        trunk: [{ id: "simples" }], branches: [
            { title: "Lewis", lessons: [{ id: "multiples" }, { id: "iones" }, { id: "resonancia" }] },
            { title: "Forma y fuerzas", lessons: [{ id: "geometria" }, { id: "polaridad" }, { id: "interacciones" }] },
        ] }]}
    lab={resolve("/quimica/molecula/laboratorio")}
    topics={unit.path.map((topic) => ({ ...topic, href: resolve("/quimica/molecula/[tema]", { tema: topic.id }) }))}
/>
