import { catalog, type Compound } from "./catalog.js";
import { plainSubscripts } from "#lib/chemistry/format.js";
import type { Topic } from "./unit.svelte.js";

const normalize = (text: string) =>
    plainSubscripts(text).normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\s/g, "");
export class Explorer {
    #current = $state.raw(catalog[0]);
    #filter = $state("");
    #query = $state("");
    #mode = $state<Topic>("stock");
    readonly families = [...new Set(catalog.map((c) => c.family))];
    get sample() {
        return this.#current;
    }
    get mode() {
        return this.#mode;
    }
    get filter() {
        return this.#filter;
    }
    set filter(value: string) {
        this.#filter = value;
    }
    get query() {
        return this.#query;
    }
    set query(value: string) {
        this.#query = value;
    }
    get matches() {
        const q = normalize(this.query);
        return catalog.filter(
            (c) =>
                (!this.filter || this.filter === c.family) &&
                [c.formula, c.stock, c.classic, c.systematic].some((s) => s && normalize(s).includes(q)),
        );
    }
    get related() {
        const s = this.sample;
        return catalog.filter(
            (c) =>
                s !== c &&
                (s.acidName
                    ? c.acidName && s.group.replace(/O.*$/, "") === c.group.replace(/O.*$/, "")
                    : s.symbol === c.symbol && s.group === c.group),
        );
    }
    get modes() {
        const c = this.sample;
        return [
            { id: "prefijos", label: "Prefijos", name: c.systematic },
            { id: "stock", label: "Stock", name: c.stock },
            { id: c.acidName ? "acidos" : "tradicional", label: "Tradicional", name: c.classic },
        ] as const;
    }
    select(c: Compound) {
        this.#current = c;
        if (!this.modes.some((m) => m.id === this.mode && m.name))
            this.#mode = c.acidName ? "acidos" : c.nonmetalOxide ? "prefijos" : "stock";
    }
    view(mode: Topic) {
        if (this.modes.some((m) => m.id === mode && m.name)) this.#mode = mode;
    }
    random() {
        const rest = this.matches.filter((c) => c !== this.sample);
        if (rest.length) this.select(rest[Math.floor(Math.random() * rest.length)]);
    }
}
