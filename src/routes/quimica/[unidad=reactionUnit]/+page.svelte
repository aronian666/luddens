<script lang="ts">
    import { getContext } from "svelte";
    import { resolve } from "$app/paths";
    import UnitPath from "#lib/campaign/UnitPath.svelte";
    import { ReactionCourse, courses } from "#lib/chemistry/reaction-course.svelte.js";
    import type { PageProps } from "./$types";
    let { data }: PageProps = $props();
    const unit = getContext<ReactionCourse>(ReactionCourse);
    const course = $derived(courses[data.unitId]);
</script>

<svelte:head><title>{course.title} · Química · Luddens</title></svelte:head>
<UnitPath title={course.title} unitId={data.unitId} lab={resolve("/quimica/reacciones/laboratorio")} stages={course.stages}
    topics={unit.path(data.unitId).map(topic => ({ ...topic,
        href: resolve("/quimica/[unidad=reactionUnit]/[tema]", { unidad: data.unitId, tema: topic.id }) }))} />
