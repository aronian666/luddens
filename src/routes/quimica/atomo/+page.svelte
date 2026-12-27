<script lang="ts">
    import { getContext } from "svelte";
    import { AtomicUnit } from "#lib/atom/atomic-unit.svelte.js";
    import AtomicPath from "#lib/atom/AtomicPath.svelte";

    const unit = getContext<AtomicUnit>(AtomicUnit);
</script>

<svelte:head><title>Dentro del átomo · Química · Luddens</title></svelte:head>
<AtomicPath {unit} />
