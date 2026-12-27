<script lang="ts">
    import { resolve } from "$app/paths";
    import CourseGraph from "#lib/campaign/CourseGraph.svelte";
    import { chemistryMap, type UnitId } from "#lib/chemistry/map.js";
    type Stop = { suggested?: readonly string[]; record?: string; id: string; title: string; clue: string; href: string } & (
        { stars: number; best?: number } | { progress: readonly number[] }
    );
    type Stage = {
        title: string;
        clue: string;
        branches: { title: string; lessons: { id: string }[] }[];
        trunk?: { id: string }[];
        join?: { id: string };
    };
    let {
        title: unitTitle,
        unitId,
        sidePath,
        topics,
        stages = [],
        lab,
    }: { title: string; unitId?: UnitId; sidePath?: { href: string; label: string }; topics: Stop[]; stages?: Stage[]; lab?: string } = $props();
    const map = chemistryMap();
    const current = $derived(map.find(unit => unit.id === unitId));
    const onward = $derived(map.filter(unit => unit.sources.some(source => source.id === unitId)));
    const list = new Intl.ListFormat("es");
    const uid = $props.id();
    const stops = $derived(
        topics.map((topic) => {
            const progress = "progress" in topic ? topic.progress : [topic.stars];
            const completed = progress.filter((stars) => stars > 0).length;
            return {
                ...topic,
                stars: progress.reduce((sum, n) => sum + n, 0),
                maxStars: progress.length * 3,
                completed,
                done: completed === progress.length,
            };
        }),
    );
    const isUnit = $derived(!!unitId);
    const parallel = $derived(!isUnit || stages.length > 0);
    const lookup = $derived(new Map(stops.map(stop => [stop.id, stop])));
    const sections = $derived.by(() => {
        return stages.map((stage, i) => ({
            ...stage,
            anchor: "stage-" + i,
            trunk: stage.trunk?.map(({ id }) => lookup.get(id)!),
            branches: stage.branches.map((branch) => ({
                title: branch.title,
                stops: branch.lessons.map(({ id }) => lookup.get(id)!),
            })),
            join: stage.join && lookup.get(stage.join.id),
        }));
    });
    const next = $derived(parallel ? undefined : stops.find((item) => !item.done)?.id);
    const totalStars = $derived(stops.reduce((sum, item) => sum + item.stars, 0));
    const maxStars = $derived(stops.reduce((sum, item) => sum + item.maxStars, 0));
    const backLabel = $derived(isUnit ? "Volver al camino de Química" : "Volver al camino general");
    const trails = $derived(
        topics.slice(1).map((_, i) => {
            const y = 100 + 200 * i;
            return i % 2 ? `M300 ${y}c50 140 -250 60 -200 200` : `M100 ${y}c-50 140 250 60 200 200`;
        }),
    );
</script>

{#snippet star(earned: boolean)}
    <svg class="star" class:earned aria-hidden="true" viewBox="0 0 24 24">
        <path
            d="m12 2 3.1 6.35 7 1-5.05 4.95 1.2 7L12 18l-6.25 3.3 1.2-7L1.9 9.35l7-1Z"
            stroke="currentColor"
            stroke-linejoin="round"
            stroke-width="1.8"
            fill={earned ? "currentColor" : "none"}
        />
    </svg>
{/snippet}

{#snippet emblem(id: string)}
    <svg
        viewBox="0 0 64 64"
        aria-hidden="true"
        class="emblem"
        fill="none"
        stroke="currentColor"
        stroke-width="3.5"
        stroke-linecap="round"
        stroke-linejoin="round"
    >
        {#if id === "construir" || id === "atomo"}
            {#each [0, 60, 120] as angle}
                <ellipse cx="32" cy="32" rx="28" ry="10.5" transform="rotate({angle} 32 32)" stroke-width="2.6" />
            {/each}
            <circle cx="32" cy="32" r="6" fill="currentColor" stroke="none" />
            <circle cx="55" cy="26" r="3.5" fill="currentColor" stroke="none" />
        {:else if id === "simples" || id === "molecula"}
            <path d="M16 43L26 30m12 0 10 13" /><circle
                cx="32"
                cy="20"
                r="12"
                fill="currentColor"
                fill-opacity=".25"
            /><circle cx="12" cy="49" r="8" /><circle cx="52" cy="49" r="8" />
        {:else if ["organica", "ciclos", "halogenados"].includes(id)}
            <path d="M32 5 55 18v28L32 59 9 46V18Z"/><circle cx="32" cy="32" r="15"/>
        {:else if ["alcanos", "insaturados", "ramas"].includes(id)}
            <path d="M5 42 22 24l20 18 17-18"/>{#if id === "ramas"}<path d="M22 24V6"/>{:else if id === "insaturados"}<path d="m24 16 20 18"/>{/if}
        {:else if ["alcoholes", "carbonilos", "carboxilos", "nitrogenados"].includes(id)}
            <path d="M6 45 22 31l18 14 17-14M19 32V19m6 13V19"/><circle cx="22" cy="11" r="7"/>
        {:else if id === "nomenclatura" || id === "tradicional"}
            <path d="M6 9h26l27 27-23 23L6 29Z" /><circle cx="18" cy="20" r="4" /><path d="m26 39 13-13m-6 20 13-13" />
        {:else if ["moles", "calcular-moles", "soluciones", "mezclas", "dilucion", "molaridad"].includes(id)}
            <path d="M21 7h22M25 7v18L8 51q-3 6 5 6h38q8 0 5-6L39 25V7M17 38h30" />
            <circle cx="27" cy="47" r="2" /><circle cx="38" cy="49" r="2" />
        {:else if id === "pureza-de-la-muestra" || id === "porcentajes" || id === "rendimiento"}
            <path d="M12 52 52 12" /><circle cx="18" cy="18" r="9" /><circle cx="46" cy="46" r="9" />
        {:else if id === "prefijos"}
            <path d="M8 12v34m25-34v34M8 29h25m9 14c0-12 17-11 14 0-1 4-13 11-13 12h15" />
        {:else if id === "reglas" || id === "oxidacion" || id === "calcular-masa-molar"}
            <path d="M32 7v47M19 55h26M10 17h44M14 17 4 38h20Zm36 0L40 38h20Z" /><path
                d="M4 38q10 16 20 0m16 0q10 16 20 0"
            />
        {:else if id === "reacciones" || id === "tipos" || id === "lectura"}
            <path d="M6 20h51L45 8m13 36H7l12 12" />
        {:else if id === "acido" || id === "basico" || id === "redox" || id === "agentes"}
            <path d="M37 5 12 37h18l-3 22 25-33H34Z" />
        {:else if id === "estequiometria" || id === "reactivo-limitante" || id === "balance" || id === "neutralizacion" || id === "normalidad" || id === "equivalencia" || id === "ph-neutralizacion"}
            <path d="M32 7v47M19 55h26M10 17h44M14 17 4 38h20Zm36 0L40 38h20Z" />
            <path d="M4 38q10 16 20 0m16 0q10 16 20 0" />
        {:else if id === "stock"}
            <path d="M7 12h50M7 52h50M14 12v40m18-40v40m18-40v40" />
        {:else if id === "formular"}
            <path d="M21 9H8v40h13M40 9h12v27M20 24h20M30 14v20m12 11c0-9 14-9 14 0 0 4-14 12-14 12h15" />
        {:else if id === "gases" || id === "presion" || id === "volumen-fijo"}
            <circle cx="32" cy="32" r="26" /><path d="M13 32h5m14-19v5m19 14h-5M19 19l4 4m9 9 13-13M24 46h16" /><circle cx="32" cy="32" r="3" />
        {:else if id === "compresion" || id === "calentamiento"}
            <path d="M12 10v46h40V10M12 24h40M32 24V6M23 6h18" />
            <circle cx="22" cy="35" r="2" /><circle cx="41" cy="38" r="2" /><circle cx="30" cy="47" r="2" />
        {:else if id === "cantidad-gas"}
            <circle cx="32" cy="32" r="26" /><circle cx="23" cy="22" r="5" /><circle cx="43" cy="30" r="5" /><circle cx="26" cy="43" r="5" />
        {:else if id === "ley-combinada"}
            <path d="M6 20h51L45 8m13 36H7l12 12" />
        {:else if ["acidos", "iones-agua", "protones", "ph", "ph-desde-poh"].includes(id)}
            <path d="M32 5Q12 30 12 39a20 20 0 0 0 40 0Q52 30 32 5ZM21 38q0 11 11 12" /><path d="M48 14h12M54 8v12" />
        {:else if id === "examen"}
            <path d="M20 10h-9v48h42V10h-9M23 6h18v10H23zM20 35l9 9 16-19" />
        {:else if id === "hidratos" || id === "hidracidos" || id === "oxoacidos"}
            <path d="M32 5Q12 30 12 39a20 20 0 0 0 40 0Q52 30 32 5ZM21 38q0 11 11 12" />
        {:else if id === "peroxidos" || id === "oxidos"}
            <circle cx="17" cy="32" r="12"/><circle cx="47" cy="32" r="12"/><path d="M29 32h6"/>
        {:else if id === "sistemas" || id === "mixto"}
            <path d="M5 18 32 5l27 13-27 13zM5 32l27 13 27-13M5 46l27 13 27-13" />
        {:else if id === "resonancia"}
            <path d="M6 32h52M18 20 6 32l12 12m28-24 12 12-12 12M23 12h18M23 52h18" />
        {:else if id === "geometria"}
            <path d="M32 7 6 45l29 12 23-13Z M32 7l3 50" /><path d="M6 45h52" stroke-dasharray="4 6" />
        {:else if id === "interacciones"}
            <circle cx="12" cy="32" r="9" /><circle cx="52" cy="32" r="9" />
            <path d="M26 32h12" stroke-dasharray="1 5" /><path d="M6 12h12m-6-6v12m34-6h12m-36 39h20m-15-5-5 5 5 5m10-10 5 5-5 5" />
        {:else if id === "polaridad"}
            <path d="M7 16h14m-7-7v14M43 16h14M12 43h40m-9-9 9 9-9 9M16 36v14" />
        {:else if id === "multiples"}
            <path d="M20 25h24M20 32h24M20 39h24" /><circle cx="12" cy="32" r="10" /><circle cx="52" cy="32" r="10" />
        {:else if id === "iones"}
            <path d="M16 12H8v43h8m30-24v24h-8M47 7v16m-8-8h16" /><circle cx="27" cy="33" r="11" /><path d="M23 33h8" />
        {:else if id === "cuanticos"}
            <rect x="9" y="9" width="46" height="46" rx="10" />
            <path d="M23 45V19l-7 8m7-8 7 8m11-8v26l-7-8m7 8 7-8" />
        {:else if id === "kernel"}
            <path d="M18 10H9v44h9m28-44h9v44h-9M19 41V23l12 18V23" />
            <path d="M36 35h11q0-7-5-7c-8 0-8 17 4 12" stroke-width="3" />
        {:else if id === "configuracion"}
            {#each [13, 32, 51] as x}
                <rect x={x - 8} y="20" width="16" height="24" rx="3" stroke-width="2" />
                <path transform="translate({x} 32)" d="M0 7V-7m-4 5 4-5 4 5" stroke-width="2.5" />
            {/each}
        {:else if id === "tabla"}
            <path d="M5 53V12h13v15h28V12h13v41ZM5 40h54M18 27v26m14-26v26m14-26v26" />
            <path fill="currentColor" d="M32 27h14v13H32z" />
        {:else}
            <path d="M10 21Q16 6 32 8l-5 5m27 30Q48 58 32 56l5-5" />
            <circle cx="19" cy="36" r="12" fill="currentColor" fill-opacity=".18" />
            <circle cx="45" cy="28" r="12" />
            <path d="M14 36h10m-5-5v10m21-13h10m-5-5v10" />
            <circle cx="46" cy="9" r="4.5" fill="currentColor" stroke="none" />
        {/if}
    </svg>
{/snippet}

{#snippet island(crystals: boolean)}
    <svg class="island" class:crystals viewBox="0 0 180 190" aria-hidden="true">
        <ellipse
            cx="90"
            cy="100"
            rx="86"
            ry="24"
            fill="none"
            stroke="currentColor"
            stroke-opacity=".24"
            transform="rotate(-12 90 100)"
        />
        <path fill="#183749" d="m19 105 21 35 23 9 19 30 32-20 21-26 24-29Z" />
        <path fill="#0b1c2d" d="m19 105 42 15 21 59-19-30-23-9Zm64 17 32-6-15 38-18 25Zm40-7 36-11-24 29-21 26Z" />
        <path fill="currentColor" opacity=".23" d="m61 120 22 2-1 57Zm54-4 8-1-9 44-14-5Z" />
        <path fill="#224452" stroke="currentColor" stroke-width="2" d="m19 105 33-16 61-5 46 20-41 17-55 1Z" />
        <ellipse cx="89" cy="105" rx="48" ry="11" fill="currentColor" opacity=".26" />
        {#if crystals}
            {#each ["translate(62 107) rotate(-33) scale(.7)", "translate(109 105) rotate(27) scale(.83)", "translate(86 111) rotate(5)"] as pose}
                <g transform={pose}>
                    <path d="M-15-6v-50L0-82l16 26v50L0 0Z" fill="#59499c" stroke="currentColor" />
                    <path d="M-15-56 0-82l16 26-12 9Z" fill="#e4ceff" />
                    <path d="M-15-56 4-47 0 0l-15-6Z" fill="currentColor" opacity=".72" />
                    <path d="m0-82 4 35L0 0" fill="none" stroke="white" />
                </g>
            {/each}
        {:else}
            <g transform="rotate(-10 90 80)" stroke-linejoin="round">
                <path
                    d="M78 32v27L51 97q-5 10 8 11h62q13-1 8-11l-27-38V32Z"
                    fill="#174851"
                    stroke="#abffef"
                    stroke-width="4"
                />
                <path d="M70 78c10-8 26 9 40 0l15 23q1 3-6 3H61q-7 0-6-3Z" fill="currentColor" />
                <path
                    d="M77 82q13-2 21-41M63 94l20-29V40"
                    fill="none"
                    stroke="white"
                    stroke-opacity=".6"
                    stroke-width="4"
                />
                <rect x="72" y="27" width="36" height="9" rx="4.5" fill="#499d9a" stroke="#c5fff5" stroke-width="3" />
                <g fill="currentColor">
                    <circle cx="89" cy="64" r="5" /><circle cx="98" cy="14" r="6" /><circle cx="80" cy="5" r="3" />
                </g>
                <g fill="#136e72"><circle cx="83" cy="92" r="4" /><circle cx="105" cy="99" r="2" /></g>
            </g>
        {/if}
        <path d="M15 137h10l-4 11Zm125 11 12-5-7 14ZM25 83l6-11 5 8-6 7Z" fill="currentColor" opacity=".6" />
    </svg>
{/snippet}

{#snippet node(stop: (typeof stops)[number], i: number)}
    {@const { id, title, clue, stars, href } = stop}
    <a
        id={parallel ? id : undefined}
        class="node"
        class:tableTopic={["tabla", "iones", "nomenclatura", "stock"].includes(id)}
        class:reverse={!parallel && i % 2 === 1}
        class:quantum={id === "cuanticos" || ["acidos", "iones-agua", "protones", "ph", "ph-desde-poh"].includes(id) || id === "moles" || id === "interacciones"}
        class:kernel={id === "kernel" || id === "tradicional" || id === "polaridad"}
        class:configuration={id === "configuracion" || id === "formular" || id === "geometria"}
        class:upcoming={id === next}
        {href}
        aria-labelledby="{uid}-{id}"
        aria-describedby="{uid}-{id}-info"
    >
        <span class="disc">
            {@render emblem(id)}
            {#if id === next}
                <span class="next">Siguiente</span>
            {:else if stop.done}
                <span class="check" aria-hidden="true">
                    <svg viewBox="0 0 24 24"><path d="m5 12 5 5L20 7" /></svg>
                </span>
            {/if}
            <span class="stars" aria-hidden="true">
                {#if "progress" in stop}
                    {@render star(true)}<strong class="ratio">{stars}/{stop.maxStars}</strong>
                {:else}
                    {#each [1, 2, 3] as level}
                        {@render star(stars >= level)}
                    {/each}
                {/if}
            </span>
        </span>
        <div class="caption">

            {#if stop.suggested}
                <p class="chapter">{stop.done ? "Superado" : stop.suggested.length ? "Con repaso" : "Listo"}</p>
            {/if}
            <h2 id="{uid}-{id}">
                {title}
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" /></svg>
            </h2>
            <div id="{uid}-{id}-info">
                <span class="sr-only">
                    {id === next ? "Siguiente. " : ""}{stars} de {stop.maxStars} estrellas.
                </span>
                <p>{clue}</p>
                {#if !stop.done && stop.suggested?.length}
                    <p class="advice">Repasa antes · {stop.suggested.length > 3 ? "las familias pendientes" : list.format(stop.suggested)}.</p>
                {/if}
                {#if "progress" in stop}
                    <p class="best">
                        <strong>{stop.completed} de {stop.progress.length}</strong> temas superados
                    </p>
                    <div class="segments" aria-hidden="true">
                        {#each stop.progress as value}<span class:filled={value > 0}></span>{/each}
                    </div>
                {:else if stop.record}
                    <p class="best">{stop.record}</p>
                {:else if stop.best !== undefined}
                    <p class="best">Mejor marca <strong>{stop.best} pts</strong></p>
                {/if}
            </div>
        </div>
    </a>
{/snippet}

<main lang="es" class="unit">
    <header>
        <div class="heading">
            <a href={isUnit ? resolve("/quimica") : resolve("/")} aria-label={backLabel} title={backLabel}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H4m7-7-7 7 7 7" /></svg>
            </a>
            <div>
                <p class="eyebrow">
                    {#if unitId}Química <span>·</span> {current?.sources.length ? "Desde " + list.format(current.sources.map(source => source.title)) : "Fundamentos"}{:else}Camino de aprendizaje{/if}
                </p>
                <h1>{unitTitle}</h1>
            </div>
            <span class="tally">
                {@render star(true)}
                {totalStars}/{maxStars}<span class="sr-only"> estrellas</span>
            </span>
        </div>
    </header>

    {#if sections.length || sidePath}
        <nav class="sections" aria-label={sidePath ? "Otros caminos" : "Etapas"}>
            {#if sidePath}<a href={sidePath.href}>{sidePath.label} →</a>{/if}
            {#each sections as s, i}<a href={"#" + s.anchor}>{i + 1} · {s.title}</a>{/each}
            {#if lab}<a href={lab}>Laboratorio ↗</a>{/if}
        </nav>
    {/if}
    <div class="world">
        <svg class="horizon" aria-hidden="true" viewBox="0 0 1200 370" preserveAspectRatio="none">
            <path fill="#1c4854" d="m0 85 123 84 75-12 86 75 167-60 131 87 154-30L945 79l95 102 160-78v267H0Z" />
            <path
                fill="#102f40"
                d="m0 23 91 72 42 92 96 25 129 88 87-34 139 40 77-58 82-34 71 23 163-104 83 25 140-138v350H0Z"
            />
            <path fill="#0b1c29" d="m0 147 98 108 87 18 52 50 151-4 112 37 200-47 113 2 99-83 77 8 211-119v253H0Z" />
            <path fill="#08131c" d="m0 230 98 75 160 48 137 17H0Zm1200-25-169 108-211 57h380Z" />
        </svg>
        <div class="sky">
            <svg class="dust" viewBox="0 0 600 600" aria-hidden="true" preserveAspectRatio="none">
                <g fill="none" stroke="#74dbd8" stroke-opacity=".13">
                    <ellipse cx="300" cy="300" rx="365" ry="192" transform="rotate(-33 300 300)" />
                    <ellipse
                        cx="300"
                        cy="300"
                        rx="370"
                        ry="204"
                        transform="rotate(-33 300 300)"
                        stroke-dasharray="3 8"
                    />
                    <path d="M264 271l30-16 40 28v39l-36 20-34-21Zm34 71v38m36-97 29-18m-99 6-30-19" stroke-width="2" />
                </g>
                {#each [[264, 271], [294, 255], [334, 283], [334, 322], [298, 342], [264, 321]] as [cx, cy]}
                    <circle {cx} {cy} r="5" fill="#8acee4" opacity=".28" />
                {/each}
                {#each [[38, 214], [103, 453], [149, 55], [297, 206], [514, 127], [550, 290], [412, 542], [255, 415], [381, 103], [67, 341], [472, 434]] as [x, y]}
                    <path
                        transform="translate({x} {y})"
                        fill="#bcfff0"
                        opacity={unitId ? 0.7 : 0.32}
                        d="M0-6Q.6-.6 5 0 .6.6 0 6-.6.6-5 0-.6-.6 0-6Z"
                    />
                {/each}
            </svg>
            <nav
                class="map"
                class:parallel
                style:--rows={topics.length}
                aria-label={isUnit ? "Temas de la unidad" : "Unidades de Química"}
            >
                {#if !isUnit}
                    <section id="ramas" class="stage" aria-labelledby="branches-title">
                        <h2 id="branches-title">Del átomo a las moléculas</h2>
                        <p class="guide">Las flechas indican qué temas se relacionan. Puedes empezar por cualquier unidad.</p>
                        <CourseGraph units={map}>
                            {#snippet card(id)}
                                <div class:compact={!["atomo", "molecula", "neutralizacion"].includes(id)} class="unit-card">
                                    {@render node(lookup.get(id)!, 0)}
                                </div>
                            {/snippet}
                        </CourseGraph>
                    </section>
                {:else if parallel}
                    {#each sections as section}
                        <section id={section.anchor} class="stage" aria-labelledby={section.anchor + "-title"}>
                            <h2 id={section.anchor + "-title"}>{section.title}</h2>
                            <p class="guide">{section.clue}</p>
                            {#if section.trunk}
                                <div class="trunk">
                                    {#each section.trunk as stop}{@render node(stop, 0)}{/each}
                                </div>
                            {/if}
                            <div class="fork" class:compact={!!section.join || !!section.trunk}
                                class:three={!!section.trunk && section.branches.length === 3}
                                class:single={section.branches.length === 1} style:--count={section.branches.length}>
                                {#each section.branches as branch}
                                    <div class="lane">
                                        {#if branch.title}
                                            <h3>{branch.title}
                                                <small>{branch.stops.filter(stop => stop.done).length}/{branch.stops.length}</small>
                                            </h3>
                                        {/if}
                                        {#each branch.stops as stop (stop.id)}
                                            {@render node(stop, 0)}
                                        {/each}
                                    </div>
                                {/each}
                            </div>
                            {#if section.join}
                                <div class="join">{@render node(section.join, 0)}</div>
                            {/if}
                        </section>
                    {/each}
                {:else}
                <svg
                    class="trails"
                    viewBox="0 0 400 {200 * topics.length}"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                >
                    {#each trails as trail, i}
                        <g class:lit={stops[i].done}>
                            <path d={trail} class="bed" />
                            <path d={trail} class="road" />
                            <path d={trail} class="lights" />
                        </g>
                    {/each}
                </svg>
                {/if}
                {#if !parallel}
                    {#each stops as stop, i (stop.id)}
                        {@render node(stop, i)}
                    {/each}
                {/if}
            </nav>
            {#if lab}
                <a class="lab" href={lab}>
                    {@render island(false)}
                    <span>Laboratorio</span>
                </a>
            {:else}<div class="lab">{@render island(false)}</div>{/if}
            {@render island(true)}
        </div>
        {#if onward.length}
            <nav aria-label="Ramas relacionadas" class="mx-auto mb-6 flex flex-wrap justify-center gap-3 px-4">
                {#each onward as destination}
                    <a class="rounded-xl border border-selection bg-selected px-4 py-3 font-bold text-mint"
                        href={destination.href}>{destination.title} →</a>
                {/each}
            </nav>
        {/if}
    </div>
</main>

<style>
    .sections { display: flex; flex-wrap: wrap; justify-content: center; gap: .4rem; padding: .8rem; background: #10212b; }
    .sections a { border: 1px solid #365765; padding: .6rem .8rem; border-radius: 2rem; color: var(--color-mint); font-size: .86rem; }
    .sections a:hover { background: #21434c; }
    .unit:has(.sections) { grid-template-rows: auto auto 1fr; }
    .unit {
        display: grid;
        grid-template-rows: auto 1fr;
        min-block-size: 100dvh;
        color: var(--color-ink);
        background: var(--color-page);
        font-variant-numeric: tabular-nums;
    }
    header {
        border-block-end: 1px solid var(--color-line);
    }
    .heading,
    .sky {
        inline-size: min(100%, 74rem);
        margin-inline: auto;
    }
    .heading {
        display: flex;
        align-items: center;
        gap: clamp(0.6rem, 2dvw, 1.1rem);
        padding: clamp(0.7rem, 2dvw, 1.1rem) clamp(0.75rem, 3dvw, 2rem);
    }
    .heading a,
    .check,
    .tally,
    .stars {
        display: flex;
        align-items: center;
        justify-content: center;
    }
    .heading a {
        background: var(--color-control);
        border: 1px solid #425962;
        border-radius: 0.95rem;
        min-block-size: 2.8rem;
        min-inline-size: 2.8rem;
        color: var(--color-mint);
    }
    a:focus-visible {
        outline: 3px solid var(--color-focus);
        outline-offset: 4px;
    }
    :is(.heading a, .check, h2) svg {
        flex: none;
        inline-size: 1.3rem;
        fill: none;
        stroke: currentColor;
        stroke-linecap: round;
        stroke-linejoin: round;
        stroke-width: 2.2;
    }
    .eyebrow {
        color: var(--color-mint);
        font-size: 0.72rem;
        line-height: 1.5;
        font-weight: 750;
        letter-spacing: 0.12em;
        text-transform: uppercase;
    }
    .eyebrow span {
        margin-inline: 0.25em;
    }
    h1,
    h2 {
        font-weight: 780;
        line-height: 1.18;
        letter-spacing: -0.035em;
        overflow-wrap: anywhere;
    }
    h1 {
        font-size: clamp(1.15rem, 0.9rem + 1.3dvw, 2rem);
    }
    .tally {
        margin-inline-start: auto;
        font-weight: 750;
        color: #ffdb88;
        gap: 0.4rem;
    }
    .star {
        inline-size: 1.15em;
        color: #92a6b4;
    }
    .earned {
        color: #ffd36a;
        filter: drop-shadow(0 1px 2px #ffac3240);
    }

    .world {
        position: relative;
        isolation: isolate;
        display: grid;
        background:
            radial-gradient(ellipse at 30% 15%, #16735b36, transparent 47%),
            radial-gradient(ellipse at 47% 95%, #3e46774a, transparent 56%),
            linear-gradient(#0b181e, #102934 80%, #143e48);
    }
    .world::before,
    .horizon,
    .dust,
    .trails {
        position: absolute;
        pointer-events: none;
        user-select: none;
    }
    .world::before {
        content: "";
        inset: 0;
        background:
            radial-gradient(1.5px 1.5px at 20% 25%, #c4fff388, transparent) 0 0 / 109px 123px,
            radial-gradient(2px 2px at 70% 65%, #9bedf278, transparent) 0 0 / 169px 143px,
            radial-gradient(1px 1px at 46% 80%, #efffdf88, transparent) 0 0 / 69px 79px;
    }
    .horizon {
        inset-block-end: 0;
        inline-size: 100%;
        block-size: 47%;
        z-index: -1;
    }
    .sky {
        position: relative;
        display: grid;
        grid-template-columns: 1fr min(62%, 43rem) 1fr;
        align-self: center;
        padding: 1rem 1rem max(1rem, env(safe-area-inset-bottom));
    }
    .dust,
    .trails {
        inset: 0;
        inline-size: 100%;
        block-size: 100%;
        z-index: -1;
    }
    .lab,
    .crystals {
        grid-row: 1;
        justify-self: center;
        inline-size: min(80%, 10rem);
    }
    .lab {
        grid-column: 1;
        align-self: end;
        margin-block-end: 12%;
        display: grid;
        justify-items: center;
        border-radius: 1.5rem;
        color: var(--color-mint);
        font-size: 0.9rem;
        font-weight: 700;
    }
    .lab span {
        align-self: center;
        white-space: nowrap;
        padding: 0.35rem 0.8rem;
        border-radius: 2rem;
        background: #0b1c27ed;
        border: 1px solid #426e70;
    }
    .lab .island {
        inline-size: 100%;
        color: #5bedca;
        filter: drop-shadow(0 0 1.3rem #55ffd330);
    }
    .crystals {
        grid-column: 3;
        align-self: start;
        margin-block-start: 12%;
        color: #b19afa;
        filter: drop-shadow(0 0 1.3rem #9c7fff38);
    }
    .map {
        --disc: clamp(5rem, min(23dvw, 16dvh), 8rem);
        grid-column: 2;
        position: relative;
        display: grid;
        grid-template-rows: repeat(var(--rows), 1fr);
        align-items: center;
        min-block-size: clamp(24rem, 72dvh, 45rem);
    }
    .trails path {
        fill: none;
        vector-effect: non-scaling-stroke;
    }
    .bed {
        stroke: #081820;
        stroke-width: 15;
    }
    .road {
        stroke: #365663;
        stroke-width: 10;
    }
    .lights {
        stroke: #8ebabe;
        stroke-width: 3.5;
        stroke-linecap: round;
        stroke-dasharray: 2 11;
    }
    .lit .road {
        stroke: #3d9b82;
    }
    .lit .lights {
        stroke: var(--color-mint);
        stroke-dasharray: none;
    }
    .node {
        --tint: #86f6c7;
        /* Keep the disc centres on the trail endpoints at 25% and 75%. */
        --offset: calc(25% - var(--disc) / 2);
        justify-self: start;
        margin-block: 0.5rem;
        margin-inline-start: var(--offset);
        display: grid;
        grid-template-columns: var(--disc) minmax(0, 18rem);
        align-items: center;
        gap: clamp(1.15rem, 4dvw, 2.25rem);
        padding-block: 1.5rem;
        border-radius: 1.5rem;
        scroll-margin: 2rem;
    }
    .tableTopic {
        --tint: #c5acff;
    }
    .reverse {
        --tint: #ffab80;
        justify-self: end;
        margin-inline: 0 var(--offset);
        grid-template-columns: minmax(0, 18rem) var(--disc);
        text-align: end;
    }
    .quantum {
        --tint: #ff9ccb;
    }
    .kernel {
        --tint: #ffd77d;
    }
    .configuration {
        --tint: #7ad9ff;
    }
    .reverse .disc {
        grid-area: 1 / 2;
    }
    .disc {
        position: relative;
        display: grid;
        place-items: center;
        inline-size: var(--disc);
        aspect-ratio: 1.14;
        border: 2px solid color-mix(in srgb, var(--tint) 50%, white);
        border-radius: 50%;
        color: #112e32;
        background: linear-gradient(
            155deg,
            color-mix(in srgb, var(--tint) 62%, white),
            var(--tint) 55%,
            color-mix(in srgb, var(--tint) 70%, #0f616d)
        );
        box-shadow:
            inset 0 4px 0 #ffffff20,
            inset 0 -4px 0 #0003,
            0 0.4rem 0 color-mix(in srgb, var(--tint) 36%, #13242e),
            0 0.6rem 0 #08131e,
            0 0.8rem 1rem #03111dcc;
    }
    .emblem {
        inline-size: 62%;
        filter: drop-shadow(0 2px 1px #03111d4a);
    }
    .upcoming .disc::before {
        content: "";
        position: absolute;
        inset: -0.55rem -0.55rem -0.92rem;
        border: 2px solid var(--tint);
        border-radius: 50%;
        box-shadow: 0 0 1.4rem color-mix(in srgb, var(--tint) 49%, transparent);
    }
    .next,
    .stars,
    .check {
        position: absolute;
        border-radius: 2rem;
    }
    .next {
        inset-block-end: calc(100% + 1.15rem);
        padding: 0.25rem 0.75rem;
        font-size: 0.75rem;
        font-weight: 800;
        background: var(--tint);
    }
    .next::after {
        content: "";
        position: absolute;
        inset: 100% calc(50% - 0.55rem) auto;
        block-size: 0.62rem;
        background: inherit;
        clip-path: polygon(0 0, 100% 0, 50% 100%);
    }
    .stars {
        inset-block-end: -0.61rem;
        gap: 0.15em;
        padding: 0.2em 0.48em;
        background: #0a1925;
        font-size: calc(var(--disc) * 0.15);
        border: 1px solid #5e7485;
    }
    .ratio {
        color: #ffdb88;
        font-size: max(0.72rem, 0.83em);
        padding-inline: 0.13rem;
    }
    .chapter {
        color: var(--tint);
        font-size: 0.72rem;
        font-weight: 800;
        letter-spacing: 0.11em;
        text-transform: uppercase;
        margin-bottom: 0.25rem;
    }
    .segments {
        display: flex;
        gap: 0.25rem;
        max-width: 11rem;
        margin-top: 0.4rem;
    }
    .reverse .segments {
        margin-left: auto;
    }
    .segments span {
        height: 0.3rem;
        flex: 1;
        border-radius: 1rem;
        background: #375567;
    }
    .segments .filled {
        background: var(--tint);
    }
    .check {
        inset: -0.25rem -0.4rem auto auto;
        inline-size: 1.65rem;
        aspect-ratio: 1;
        background: var(--color-mint);
        color: var(--color-page);
        border: 2px solid #10252c;
    }
    .check svg {
        inline-size: 80%;
        stroke-width: 3;
    }
    .caption {
        font-size: clamp(0.875rem, 0.8rem + 0.35dvw, 1rem);
        line-height: 1.4;
        overflow-wrap: anywhere;
        text-wrap: pretty;
        text-shadow: 0 1px 4px #08131c;
    }
    h2 {
        display: flex;
        align-items: center;
        gap: 0.35rem;
        margin-block-end: 0.35rem;
        font-size: clamp(1.15rem, 1rem + 0.8dvw, 1.6rem);
        color: var(--tint);
    }
    .reverse h2 {
        justify-content: end;
    }
    .best {
        margin-block-start: 0.55rem;
        font-size: 0.88em;
        color: var(--color-muted);
    }
    .best strong {
        color: var(--color-ink);
        white-space: nowrap;
    }
    .node:active .disc {
        translate: 0 0.18rem;
    }
    @media (hover: hover) {
        .heading a:hover,
        .lab:hover span {
            filter: brightness(1.1);
            border-color: var(--color-mint);
        }
        .node:hover:not(:active) .disc {
            translate: 0 -0.22rem;
            filter: brightness(1.16);
        }
        .node:hover h2 {
            text-decoration: underline;
            text-underline-offset: 0.15em;
        }
    }
    @media (prefers-reduced-motion: no-preference) {
        .disc {
            transition:
                translate 0.16s ease-out,
                filter 0.16s ease-out;
        }
    }
    @media (max-width: 54rem) {
        .sky {
            max-inline-size: 44rem;
            grid-template-columns: 1fr auto;
            padding-inline: 0.75rem;
        }
        .map {
            grid-column: 1 / -1;
            min-block-size: clamp(24rem, 68dvh, 40rem);
        }
        .lab,
        .crystals {
            grid-row: 2;
            margin-block: 0;
            align-self: center;
        }
        .lab {
            grid-template-columns: clamp(3.5rem, 14dvw, 6rem) auto;
            justify-self: start;
            inline-size: auto;
        }
        .crystals {
            grid-column: 2;
            inline-size: clamp(4.5rem, 18dvw, 7rem);
        }
        .bed {
            stroke-width: 11;
        }
        .road {
            stroke-width: 7;
        }
        .lights {
            stroke-width: 2.5;
            stroke-dasharray: 2 8;
        }
    }
    .sky:has(.parallel) {
        grid-template-columns: 1fr auto;
    }
    .parallel {
        grid-column: 1 / -1;
        grid-template-rows: auto;
        grid-template-columns: minmax(0, 1fr);
        --rail: #508487;
    }
    .stage {
        scroll-margin: 1rem;
        text-align: center;
        padding-top: 1rem;
    }
    .stage > h2 { justify-content: center; color: var(--color-ink); }
    .guide { color: #c6dee7; font-size: .95rem; text-wrap: balance; }
    .fork {
        position: relative;
        display: grid;
        grid-template-columns: repeat(var(--count), minmax(0, 1fr));
        padding-block: 1.8rem;
        margin-top: 1rem;
    }
    .fork::before, .fork::after {
        content: "";
        position: absolute;
        inset-inline: calc(50% / var(--count));
        height: 1.8rem;
        border: 4px solid var(--rail);
        border-bottom: none;
        border-radius: 1.4rem 1.4rem 0 0;
    }
    .fork::before { top: 0; }
    .fork::after { bottom: 0; transform: rotate(180deg); }
    .single { padding-block: 0; }
    .single::before, .single::after { display: none; }
    .lane, .join {
        --accent: #86f6c7;
        display: grid;
        justify-items: center;
        align-content: space-between;
        gap: 1.6rem;
        padding-inline: .6rem;
        position: relative;
    }
    .lane:nth-child(2) { --accent: #c5acff; }
    .lane:nth-child(3) { --accent: #ffd77d; }
    .lane::before, .join::before {
        content: "";
        position: absolute;
        left: calc(50% - 2px);
        inset-block: 0;
        width: 4px;
        background: var(--rail);
    }
    .fork:has(+ .join):not(.single) .lane:nth-child(2):not(:last-child)::before { inset-block: -1.8rem; }
    .lane h3 {
        position: relative;
        border-radius: 1.5rem;
        background: var(--accent);
        color: #122733;
        font-weight: 800;
        padding: .5rem 1rem;
        text-wrap: balance;
    }
    .lane small { margin-left: .35rem; font-variant-numeric: tabular-nums; }
    .join { padding-top: 1.6rem; }
    .parallel .node {
        --disc: 4rem;
        --tint: var(--accent);
        width: min(100%, 26rem);
        position: relative;
        margin: 0;
        justify-self: center;
        text-align: left;
        grid-template-columns: var(--disc) minmax(0, 1fr);
        gap: 1.1rem;
        padding: 1.1rem;
        background: #0d202d;
        border: 1px solid color-mix(in srgb, var(--accent) 45%, #142733);
        border-radius: 1.25rem;
    }
    .parallel .node:target { outline: 2px solid var(--accent); outline-offset: 3px; }
    .parallel .node h2 { font-size: 1.1rem; }
    .parallel .caption { font-size: .9rem; }
    .advice { margin-top: .4rem; color: #ffda94; font-size: .85rem; }
    .compact .lane { align-content: stretch; }
    .compact .node {
        grid-template-columns: 1fr;
        justify-items: center;
        text-align: center;
        align-content: start;
    }
    .compact .node h2 { justify-content: center; }
    .compact .node .best { text-wrap: balance; }
    .compact .node h2 svg { display: none; }
    @media (max-width: 58rem) {
        .fork:not(.compact, .single) {
            grid-template-columns: 1fr;
            gap: 1.8rem;
            padding: 0;
            border-left: 4px solid var(--rail);
            margin-left: .3rem;
        }
        .fork:not(.compact)::before, .fork:not(.compact)::after { display: none; }
        .fork:not(.compact) .lane { gap: 1.2rem; padding-inline: 1rem 0; }
        .fork:not(.compact) .lane::before { left: calc(50% + .4rem); inset-block: 1rem 0; }
        .fork:not(.compact) .lane::after {
            content: "";
            position: absolute;
            top: 1rem;
            left: 0;
            width: 50%;
            height: 4px;
            background: var(--rail);
            z-index: -1;
        }
        .single .lane { padding: 0; }
        .single .lane::after { display: none; }
    }
    @media (max-width: 40rem) {
        .compact .lane { padding-inline: .12rem; }
        .compact .best strong { white-space: normal; }
        .compact .node {
            --disc: 3.25rem;
            padding: .9rem .18rem;
            border-radius: .8rem;
        }
        .compact .node h2 { font-size: clamp(.74rem, 3.6vw, 1rem); }
        .compact .caption, .compact .advice { font-size: .78rem; }
        .compact .chapter { font-size: .6rem; letter-spacing: 0; }
    }
    .trunk { --accent:#86f6c7; display:grid; justify-items:center; position:relative; gap:1.6rem; padding:1rem 0; }
    .trunk::before { content:""; position:absolute; left:calc(50% - 2px); top:2rem; bottom:0; width:4px; background:var(--rail); }
    .trunk + .fork { margin-top:0; padding-bottom:0; }
    .fork:not(.three):not(:has(+ .join))::after { display:none; }
    .fork:not(:has(+ .join)) .lane { align-content:start; }
    .fork:not(:has(+ .join)) .lane::before { bottom:4rem; }
    .trunk + .fork .lane { align-content:space-between; }
    .three::after { display:none; }
    .trunk + .three .lane { align-self:start; align-content:start; }
    .three .lane:nth-child(2)::before { top:-1.8rem; }
    @media (max-width: 43rem) {
        .trunk + .three { grid-template-columns:repeat(2,minmax(0,1fr)); row-gap:1.6rem; }
        .three::before { inset-inline:25%; }
        .three .lane:nth-child(2) { grid-column:1/-1; grid-row:2; }
        .three .lane:first-child { padding-right:.55rem; }
        .three .lane:nth-child(3) { padding-left:.55rem; grid-column:2; grid-row:1; }
        .trunk:has(+ .three)::before { bottom:-1.8rem; }
        .three::after {
            display:block;
            inset:1.8rem auto 0 calc(50% - 2px);
            height:auto;
            width:4px;
            background:var(--rail);
            border:none;
            z-index:-1;
        }
    }
    .unit-card { display:grid; min-width:0; }
    .unit-card .node { height:100%; }
    .compact .caption { min-width:0; max-width:100%; overflow-wrap:anywhere; }
    .compact .segments { max-width:100%; }
    .parallel .lane:nth-child(4) { --accent:#8dd6ff; }
    .parallel .lane { min-width:0; }
    .parallel .node { min-width:0; }
    @media(max-width:40rem) {
        .compact .lane h3 { max-width:100%; font-size:.85rem; padding:.4rem; overflow-wrap:anywhere; }
        .compact .caption { width:100%; }
        .compact .segments { gap:2px; }
    }
    .parallel ~ .lab, .parallel ~ .crystals { display: none; }
    @media (forced-colors: active) {
        .upcoming .disc {
            outline: 4px double Highlight;
            outline-offset: 4px;
        }
        .road {
            stroke: CanvasText;
        }
        .lit .lights {
            stroke: Highlight;
        }
    }
</style>
