<script lang="ts">
    import { getContext } from "svelte";
    import { resolve } from "$app/paths";
    import UnitPath from "#lib/campaign/UnitPath.svelte";
    import { MoleTrials } from "#lib/moles/trial.svelte.js";

    const trials = getContext<MoleTrials>(MoleTrials);
</script>

<svelte:head><title>Moles · Química · Luddens</title></svelte:head>
<UnitPath
    title="Moles"
    unitId="moles"
    lab={resolve("/quimica/moles/laboratorio")}
    topics={trials.ladder.map(({ id, title, detail, stars }) => ({
        id, title, clue: detail, stars,
        href: resolve("/quimica/moles/[tema]", { tema: id }),
    }))}
/>
