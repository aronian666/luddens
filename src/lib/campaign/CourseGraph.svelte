<script lang="ts" generics="UnitId extends string">
    import type { Snippet } from "svelte";

    let { units, card, biology = false }: {
        biology?: boolean;
        units: readonly { id: UnitId; sources: readonly { id: UnitId; title: string }[] }[];
        card: Snippet<[UnitId]>;
    } = $props();

    type Box = { x: number; top: number; bottom: number; right: number; width: number };
    let bounds = $state.raw<Partial<Record<string, Box>>>({});
    let active = $state<UnitId>();
    const uid = $props.id();
    const list = new Intl.ListFormat("es");

    // Measure the actual grid after text wrapping, font changes and responsive reflow.
    function measure(grid: HTMLElement) {
        const cells = Array.from(grid.querySelectorAll<HTMLElement>("[data-unit]"));
        const observer = new ResizeObserver(() => {
            const boxes: Partial<Record<string, Box>> = {};
            for (const cell of cells) {
                const { offsetLeft: left, offsetTop: top, offsetWidth: width, offsetHeight: height } = cell;
                boxes[cell.dataset.unit as UnitId] = {
                    x: left + width / 2, top, bottom: top + height, right: left + width, width,
                };
            }
            bounds = boxes;
        });
        observer.observe(grid);
        for (const cell of cells) observer.observe(cell);
        return { destroy: () => observer.disconnect() };
    }

    function route(from: UnitId, to: UnitId, input: number, count: number) {
        const a = bounds[from], b = bounds[to];
        if (!a || !b) return "";
        const narrow = !biology && bounds.organica && bounds.reacciones && bounds.reacciones.top > bounds.organica.top;
        const offset = (input - (count - 1) / 2) * Math.min(b.width * (count === 3 ? .24 : .42), 148);
        const x = b.x + offset;
        const end = b.top - 3;
        const middle = (a.bottom + end) / 2;
        const gap = bounds.atomo && bounds.molecula ? bounds.molecula.top - bounds.atomo.bottom : 52;

        // Route past intervening rows along the outside of the grid.
        if (from === "molecula" && to === "soluciones" ||
            narrow && (from === "nomenclatura" || to === "neutralizacion" && from !== "estequiometria")) {
            const right = from === "molecula" || from === "soluciones";
            const outer = right ? bounds.organica : bounds.nomenclatura;
            if (!outer) return "";
            const side = right ? outer.right + 8 : outer.right - outer.width - 8;
            const start = a.x + Math.min(a.width * .25, 120) * (right ? 1 : -1);
            return `M${start} ${a.bottom} V${a.bottom + gap * .28} H${side} V${end - gap * .32} H${x} V${end}`;
        }
        // The middle gutter stays clear between the two columns on phones.
        if (narrow && from === "molecula" && (to === "reacciones" || to === "moles")) {
            return `M${a.x} ${a.bottom} V${end - gap / 2} H${x} V${end}`;
        }
        if (narrow && to === "gases") {
            const side = a.right + 3;
            return `M${a.x + a.width * .28} ${a.bottom} V${a.bottom + gap * .35} H${side} V${end - gap * .4} H${x} V${end}`;
        }
        if (narrow && to === "estequiometria") {
            const start = a.x + a.width * (from === "reacciones" ? .27 : -.27);
            return `M${start} ${a.bottom} V${a.bottom + gap / 2} H${b.right + 8} V${end - gap / 2} H${x} V${end}`;
        }
        const split = from === "reacciones" || from === "moles";
        const start = split && narrow ? x - Math.sign(x - a.x) * a.width * .12
            : split ? a.x + a.width * (x > a.x ? .21 : -.21) : a.x;
        if (Math.abs(x - start) < 2) return `M${start} ${a.bottom} V${end}`;
        const r = Math.sign(x - start) * Math.min(10, Math.abs(x - start) / 2);
        return `M${start} ${a.bottom} V${middle - 10} q0 10 ${r} 10 H${x - r} q${r} 0 ${r} 10 V${end}`;
    }
</script>

<div class="graph" class:biology use:measure>
    <svg aria-hidden="true">
        <defs>
            <marker id={uid + "-arrow"} markerWidth="10" markerHeight="12" refX="9" refY="6"
                markerUnits="userSpaceOnUse" orient="auto">
                <path d="M0 0 10 6 0 12Z" fill="context-stroke" />
            </marker>
        </defs>
        {#each units as unit}
            {#each unit.sources as source, i}
                <path class="edge" class:lit={active === unit.id || active === source.id}
                    d={route(source.id, unit.id, i, unit.sources.length)} marker-end={"url(#" + uid + "-arrow)"} />
            {/each}
        {/each}
    </svg>
    {#each units as unit (unit.id)}
        <div role="group" data-unit={unit.id} style:grid-area={unit.id}
            aria-label={unit.sources.length ? "Desde " + list.format(unit.sources.map(s => s.title)) : "Inicio"}
            onpointerenter={() => active = unit.id} onpointerleave={() => active = undefined}
            onfocusin={() => active = unit.id} onfocusout={() => active = undefined}>
            {@render card(unit.id)}
        </div>
    {/each}
</div>

<style>
    .graph {
        --accent:#86f6c7;
        width:min(100%, 81rem);
        margin:1.2rem auto;
        position:relative;
        display:grid;
        grid-template-columns:repeat(8,minmax(0,1fr));
        grid-template-areas:
            ". . atomo atomo atomo atomo . ."
            ". . molecula molecula molecula molecula . ."
            "nomenclatura nomenclatura reacciones reacciones moles moles organica organica"
            "acidos acidos estequiometria estequiometria soluciones soluciones gases gases"
            ". . neutralizacion neutralizacion neutralizacion neutralizacion . .";
        gap:3.5rem 1.6rem;
    }
    [data-unit] { display:grid; min-width:0; }
    [data-unit="nomenclatura"], [data-unit="estequiometria"] { --accent:#c5acff; }
    [data-unit="reacciones"], [data-unit="acidos"] { --accent:#ffd77d; }
    [data-unit="gases"], [data-unit="moles"], [data-unit="soluciones"] { --accent:#8dd6ff; }
    svg { position:absolute; inset:0; width:100%; height:100%; overflow:visible; pointer-events:none; }
    .edge { fill:none; stroke:#68acae; stroke-width:3; stroke-linejoin:round; }
    .edge.lit { stroke:#9affe2; stroke-width:4; }
    @media (max-width:60rem) {
        .graph {
            grid-template-columns:repeat(2,minmax(0,1fr));
            grid-template-areas:
                "atomo atomo"
                "molecula molecula"
                "nomenclatura organica"
                "reacciones moles"
                "acidos soluciones"
                "estequiometria gases"
                "neutralizacion neutralizacion";
            gap:3.25rem 1rem;
        }
    }
    .graph.biology {
        width:min(100%, 62rem);
        grid-template-columns:repeat(4,minmax(0,1fr));
        grid-template-areas:
            ". molecula molecula ."
            "inorganicas inorganicas organicas organicas"
            ". atp atp ."
            ". macromolecula macromolecula ."
            "proteinas proteinas nucleicos nucleicos"
            "enzimas enzimas adn arn"
            ". organelo organelo ."
            ". celula celula ."
            ". tejido tejido ."
            ". organo organo ."
            ". sistema sistema ."
            ". organismo organismo .";
        gap:2.75rem 1rem;
    }
    .biology [data-unit="atp"] { --accent:#ffcc76; }
    .biology [data-unit="inorganicas"], .biology [data-unit="nucleicos"],
    .biology [data-unit="adn"], .biology [data-unit="arn"] { --accent:#8dd6ff; }
    .biology [data-unit="proteinas"], .biology [data-unit="enzimas"] { --accent:#ddbdff; }
    @media (max-width:40rem) {
        .graph.biology {
            gap:2.5rem .5rem;
            grid-template-areas:
                "molecula molecula molecula molecula"
                "inorganicas inorganicas organicas organicas"
                "atp atp atp atp"
                "macromolecula macromolecula macromolecula macromolecula"
                "proteinas proteinas nucleicos nucleicos"
                "enzimas enzimas adn arn"
                "organelo organelo organelo organelo"
                "celula celula celula celula"
                "tejido tejido tejido tejido"
                "organo organo organo organo"
                "sistema sistema sistema sistema"
                "organismo organismo organismo organismo";
        }
    }
    @media (forced-colors:active) { .edge { stroke: CanvasText; } }
</style>
