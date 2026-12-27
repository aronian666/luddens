import { Atom, neutralCatalog, particleMaximum, type Particle } from "./atom.js";
import { periodicCatalog, type Orbital } from "./elements.js";
import { starScores } from "./rounds.js";
import type { GuidedFocus } from "./guided-visual.js";

export type TopicId = "construir" | "variantes" | "tabla" | "configuracion" | "kernel" | "cuanticos";
type Shot = {
    id: string;
    title: string;
    text: string;
    atom: Atom;
    reference?: Atom;
    focus: GuidedFocus;
};

const carbon = new Atom(6, 6, 6);
const carbon13 = new Atom(6, 7, 6);
const nitrogen = new Atom(7, 7, 7);
export const topics: Record<TopicId, { title: string; shots: Shot[] }> = {
    construir: {
        title: "Construir un átomo",
        shots: [
            {
                id: "protones",
                title: "Protones · Z",
                atom: new Atom(6, 0, 0),
                focus: "protons",
                text: "Vamos a construir carbono. Pon seis protones en el núcleo. Ellos deciden qué elemento es.",
            },
            {
                id: "neutrones",
                title: "Neutrones · A − Z",
                atom: new Atom(6, 6, 0),
                focus: "neutrons",
                text: "Añade seis neutrones. Seis más seis son doce. Ya tienes el núcleo del carbono doce.",
            },
            {
                id: "electrones",
                title: "Electrones · carga",
                atom: carbon,
                focus: "electrons",
                text: "Ahora coloca seis electrones. Sus cargas compensan las de los protones. ¡Tu átomo es neutro!",
            },
        ],
    },
    variantes: {
        title: "Variantes",
        shots: [
            {
                id: "isotopos",
                title: "Isótopos · mismo Z",
                reference: carbon,
                atom: carbon13,
                focus: "protons",
                text: "¿Qué coincide? En los isótopos hay tantos protones en uno como en otro, pero cambia la cantidad de neutrones.",
            },
            {
                id: "isobaros",
                title: "Isóbaros · mismo A",
                reference: new Atom(6, 8, 6),
                atom: nitrogen,
                focus: "nucleus",
                text: "Los isóbaros son de elementos distintos. Suma protones y neutrones. Aquí, ambos suman catorce.",
            },
            {
                id: "isotonos",
                title: "Isótonos · mismos neutrones",
                reference: carbon13,
                atom: nitrogen,
                focus: "neutrons",
                text: "Estos son isótonos. Cambian los protones, pero los dos núcleos tienen siete neutrones.",
            },
            {
                id: "isoelectronicos",
                title: "Isoelectrónicos · mismos electrones",
                reference: nitrogen,
                atom: new Atom(8, 8, 7),
                focus: "electrons",
                text: "El oxígeno perdió un electrón. Ahora tiene siete, igual que el nitrógeno. Son isoelectrónicos.",
            },
        ],
    },
    tabla: {
        title: "Tabla periódica",
        shots: [
            {
                id: "z",
                title: "Número atómico · Z",
                atom: carbon,
                focus: "protons",
                text: "El carbono tiene seis protones. Su número atómico es seis. La tabla ordena los elementos por ese número.",
            },
            {
                id: "periodo",
                title: "Período · fila",
                atom: new Atom(8, 8, 8),
                focus: "protons",
                text: "Cada fila es un período. Avanza dos casillas desde el carbono. Llegas al oxígeno, con ocho protones, en el período dos.",
            },
            {
                id: "grupo",
                title: "Grupo · columna",
                atom: new Atom(8, 8, 8),
                focus: "atom",
                text: "Cada columna es un grupo. Baja desde el oxígeno hasta el azufre. Los dos pertenecen al grupo dieciséis.",
            },
        ],
    },
    configuracion: {
        title: "Configuración electrónica",
        shots: [
            {
                id: "lectura",
                title: "Leer un subnivel",
                text: "Mira el primer término. El uno indica el nivel y la letra ese indica el tipo de subnivel. El dos de arriba cuenta sus electrones.",
                atom: new Atom(8, 8, 8),
                focus: "electrons",
            },
            {
                id: "suma",
                title: "Contar electrones",
                text: "Suma solo los números pequeños de arriba. Dos más dos más cuatro son ocho electrones.",
                atom: new Atom(8, 8, 8),
                focus: "electrons",
            },
            {
                id: "neutro",
                title: "De electrones a elemento",
                text: "En un átomo neutro hay tantos protones como electrones. Con ocho electrones, el número atómico es ocho. Busca el oxígeno en la tabla.",
                atom: new Atom(8, 8, 8),
                focus: "electrons",
            },
        ],
    },
    kernel: {
        title: "Configuración abreviada",
        shots: [
            {
                id: "base",
                title: "Neón · 10 electrones",
                text: "El neón tiene diez electrones. Podemos sustituir toda su configuración por el símbolo del neón entre corchetes.",
                atom: neutralCatalog[9],
                focus: "electrons",
            },
            {
                id: "resto",
                title: "Sodio · 11 electrones",
                text: "El sodio tiene un electrón más que el neón. Elige el neón y añade el nivel tres, el subnivel ese y el superíndice uno.",
                atom: neutralCatalog[10],
                focus: "electrons",
            },
            {
                id: "inicio",
                title: "Antes del neón",
                text: "En este ejercicio empezamos a abreviar desde el neón. Para el flúor, elige desde uno ese y escribe los nueve electrones.",
                atom: neutralCatalog[8],
                focus: "electrons",
            },
        ],
    },
    cuanticos: {
        title: "Números cuánticos",
        shots: [
            {
                id: "nivel",
                title: "Nivel y subnivel",
                text: "Mira el oxígeno. En dos pe cuatro, el dos indica el nivel. La letra pe corresponde al número cuántico orbital uno. El cuatro cuenta los electrones del subnivel.",
                atom: neutralCatalog[7],
                focus: "electrons",
            },
            {
                id: "orbital",
                title: "Tres orbitales",
                text: "En el subnivel pe hay tres orbitales. En este ejercicio los recorremos de menos uno a más uno. Coloca primero una flecha hacia arriba en cada casilla.",
                atom: neutralCatalog[7],
                focus: "electrons",
            },
            {
                id: "espin",
                title: "El cuarto electrón",
                text: "El cuarto electrón vuelve a la primera casilla y se empareja con la flecha hacia abajo. Su número magnético es menos uno y su espín es menos un medio.",
                atom: neutralCatalog[7],
                focus: "electrons",
            },
        ],
    },
};

export class AtomicUnit {
    #best = $state({ construir: 0, variantes: 0, tabla: 0, configuracion: 0, kernel: 0, cuanticos: 0 });
    get progress() {
        return (Object.keys(topics) as TopicId[]).map((id) => this.stars(id));
    }
    best(id: TopicId) {
        return this.#best[id];
    }
    stars(id: TopicId) {
        return starScores.filter((threshold) => this.best(id) >= threshold).length;
    }
    score(id: TopicId, points: number) {
        if (Number.isSafeInteger(points) && points > this.#best[id]) this.#best[id] = points;
    }
    get snapshot() {
        return { ...this.#best };
    }
    restore(value: unknown) {
        if (!value || typeof value !== "object") return;
        if ("records" in value) {
            // A single best round survives the merge; summing unrelated rounds would grant extra stars.
            if (!value.records || typeof value.records !== "object") return;
            for (const [key, record] of Object.entries(value.records)) {
                if (!record || typeof record.best !== "number") continue;
                if (key === "particles") this.score("construir", record.best);
                if (["isotopes", "isobars", "isotones", "isoelectronic", "review"].includes(key))
                    this.score("variantes", record.best);
            }
        } else {
            if ("construir" in value && typeof value.construir === "number") this.score("construir", value.construir);
            if ("cuanticos" in value && typeof value.cuanticos === "number") this.score("cuanticos", value.cuanticos);
            if ("kernel" in value && typeof value.kernel === "number") this.score("kernel", value.kernel);
            if ("configuracion" in value && typeof value.configuracion === "number")
                this.score("configuracion", value.configuracion);
            if ("tabla" in value && typeof value.tabla === "number") this.score("tabla", value.tabla);
            if ("variantes" in value && typeof value.variantes === "number") this.score("variantes", value.variantes);
        }
    }
}

// The sandbox is deliberately independent of both the cinematic and the active question.
export class AtomSandbox {
    #atom = $state.raw<Atom>(carbon);
    #reference = $state.raw<Atom>();
    #referenceKeys = $state.raw<readonly string[]>();
    #hidden = $state.raw<ReadonlySet<string>>(new Set());
    #sample = $derived(periodicCatalog[this.atom.protons - 1].withComposition(this.atom.mass, this.atom.charge));
    #occupied = $derived(this.#sample.occupiedOrbitals);
    #visible = $derived(this.#occupied.filter((o) => this.visible(o)).map((o) => o.key));

    get sample() {
        return this.#sample;
    }
    get referenceKeys() {
        return this.#referenceKeys;
    }
    get visibleKeys(): readonly string[] {
        return this.#visible;
    }
    visible(orbital: Orbital) {
        return orbital.electrons > 0 && !this.#hidden.has(orbital.key);
    }
    toggle(orbitals: readonly Orbital[]) {
        const active = orbitals.filter((o) => o.electrons);
        const hide = active.every((o) => this.visible(o));
        const hidden = new Set(this.#hidden);
        for (const o of active) {
            if (hide) hidden.add(o.key);
            else hidden.delete(o.key);
        }
        this.#hidden = hidden;
    }
    hideAll() {
        this.#hidden = new Set(this.#occupied.map((o) => o.key));
    }
    showOnly(family?: number) {
        this.#hidden = new Set(this.#occupied.filter((o) => family !== undefined && o.l !== family).map((o) => o.key));
    }
    select(z: number) {
        const element = neutralCatalog[z - 1];
        if (!element) return;
        this.#atom = element;
        this.showOnly();
    }
    get atom() {
        return this.#atom;
    }
    get reference() {
        return this.#reference;
    }
    start(sample = carbon, reference?: Atom) {
        this.#atom = sample;
        this.#reference = reference;
        this.#referenceKeys = undefined;
        this.showOnly();
    }
    compare() {
        this.#referenceKeys = this.#reference ? undefined : this.visibleKeys;
        this.#reference = this.#reference ? undefined : this.atom;
    }
    canChange(kind: Particle, delta: -1 | 1) {
        const count = this.atom[kind] + delta;
        return count >= (kind === "protons" ? 1 : 0) && count <= particleMaximum[kind];
    }
    change(kind: Particle, delta: -1 | 1) {
        this.setCount(kind, this.atom[kind] + delta);
    }
    setCount(kind: Particle, count: number) {
        if (kind === "protons" && count < 1) return;
        const result = this.atom.withParticleCount(kind, count);
        if (typeof result !== "string") this.#atom = result;
    }
}
