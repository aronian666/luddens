<script lang="ts">
    import { getContext } from "svelte";
    import { resolve } from "$app/paths";
    import UnitPath from "#lib/campaign/UnitPath.svelte";
    import { stages } from "#lib/organic/catalog.js";
    import { OrganicUnit } from "#lib/organic/unit.svelte.js";
    const unit = getContext<OrganicUnit>(OrganicUnit);
</script>

<svelte:head><title>Nomenclatura orgánica · Química · Luddens</title></svelte:head>
<UnitPath title="Nomenclatura orgánica" unitId="organica" {stages}
    lab={resolve("/quimica/organica/laboratorio")}
    topics={unit.path.map(topic => ({ ...topic, href: resolve("/quimica/organica/[tema]", { tema: topic.id }) }))} />
