<script lang="ts">
    import { getContext } from "svelte";
    import { resolve } from "$app/paths";
    import UnitPath from "#lib/campaign/UnitPath.svelte";
    import { NamingUnit, stages } from "#lib/nomenclature/guided/unit.svelte.js";
    const unit = getContext<NamingUnit>(NamingUnit);
</script>

<svelte:head><title>Nomenclatura inorgánica · Química · Luddens</title></svelte:head>
<UnitPath
    title="Nomenclatura inorgánica"
    unitId="nomenclatura"
    {stages}
    lab={resolve("/quimica/nomenclatura/laboratorio")}
    topics={unit.path.map((topic) => ({ ...topic, href: resolve("/quimica/nomenclatura/[tema]", { tema: topic.id }) }))}
/>
