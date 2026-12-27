import { thresholds, families, modules, comparisons, type Family } from "./curriculum.js";
import { validReview, type Review } from "./written.svelte.js";

export const lessons = [
    {
        id: "prefijos",
        title: "Sistemática con prefijos (IUPAC)",
        clue: "Cuenta átomos y usa mono-, di-, tri- y tetra-.",
        rule: "Empieza por la derecha. Usa mono- para 1, di- para 2, tri- para 3, tetra- para 4, penta- para 5, hexa- para 6, hepta- para 7, octa- para 8, nona- para 9 y deca- para 10. Aquí usamos mono- en la primera palabra y lo omitimos después de «de».",
        examples: ["Fe₂O₃", "CO", "CO₂", "SnCl₄"],
    },
    {
        id: "oxidacion",
        title: "Números de oxidación",
        clue: "Descubre el valor que hace que la suma sea cero.",
        rule: "Multiplica el valor de cada átomo o grupo por su cantidad. Para compensar la parte negativa, reparte el total positivo entre los átomos del metal.",
        examples: ["Fe₂O₃", "FeO", "Al₂(SO₄)₃"],
    },
    {
        id: "stock",
        title: "El sistema Stock",
        clue: "Distingue hierro(II) de hierro(III).",
        rule: "Nombra el anión, añade «de» y el metal. Si hay varios estados habituales, escribe el del metal en números romanos. Con metales como el calcio, omítelo. I, II, III y IV representan 1, 2, 3 y 4.",
        examples: ["FeCl₂", "FeCl₃", "CaF₂"],
    },
    {
        id: "formular",
        title: "Formulación química",
        clue: "Combina iones en la proporción más sencilla.",
        rule: "Busca la menor cantidad de cada ion que equilibre las cargas. Omite el 1 y encierra entre paréntesis un grupo de varios átomos si se repite.",
        examples: ["Ca(OH)₂", "Al₂(SO₄)₃", "MgO"],
    },
    {
        id: "tradicional",
        title: "Tradicional · ¿-oso o -ico?",
        clue: "Reconoce los nombres tradicionales de los metales.",
        rule: "Para los dos estados que estudiamos de cada metal, usa -oso para el menor e -ico para el mayor. Fíjate en el cambio de raíz en hierro y cobre.",
        examples: ["FeO", "Fe₂O₃", "CuCl₂", "SnO₂"],
    },
    {
        id: "acidos",
        title: "El nombre de los ácidos",
        clue: "Diferencia hidrácidos y oxoácidos.",
        rule: "En agua, los hidrácidos se nombran con -hídrico. Para los oxoácidos, parte del anión y cambia -ito por -oso o -ato por -ico. Conserva hipo- y per-.",
        examples: ["HCl(ac)", "HNO₂", "HNO₃", "HClO₄"],
    },
] as const;
export type Lesson = (typeof lessons)[number];
export type Topic = Lesson["id"];
export { thresholds };
export type WrittenTopic = Family | "sistemas" | "mixto" | "examen";
type Id = Topic | WrittenTopic;
const guided = (id: Topic) => ({ ...lessons.find((lesson) => lesson.id === id)!, guided: true as const });
const written = (id: WrittenTopic, title: string, clue: string) => ({ id, title, clue, guided: false as const });
const family = (id: Family) => written(id, modules[id].title, modules[id].clue);

const iron = comparisons.find((item) => item.formula === "Fe₂O₃")!;
const system = (id: "prefijos" | "stock" | "tradicional", title: string, index: number) => ({
    ...guided(id), mapTitle: title, mapClue: iron.names[index],
});

type MapLesson = ReturnType<typeof guided> | ReturnType<typeof written> | ReturnType<typeof system>;
export const stages: {
    title: string;
    clue: string;
    branches: { title: string; lessons: MapLesson[] }[];
    join?: MapLesson;
}[] = [
    {
        title: "Fundamentos",
        clue: "Elige una rama para empezar. Puedes cambiar de rama en cualquier momento.",
        branches: [
            { title: "Estados de oxidación", lessons: [family("valencia"), family("reglas"), guided("oxidacion")] },
            { title: "Iones y fórmulas", lessons: [family("radicales"), guided("formular")] },
        ],
    },
    {
        title: "Sistemas de nomenclatura",
        clue: "Un mismo compuesto, Fe₂O₃, tiene tres nombres. Elige qué sistema practicar.",
        branches: [
            { title: "", lessons: [system("prefijos", "Sistemática", 0)] },
            { title: "", lessons: [system("stock", "Stock", 1)] },
            { title: "", lessons: [system("tradicional", "Tradicional", 2)] },
        ],
        join: written("sistemas", "Tres nombres, una fórmula", "Compara sistemática, Stock y tradicional."),
    },
    {
        title: "Familias de compuestos",
        clue: "Practica el nombre y la fórmula de cada familia.",
        branches: [
            { title: "Óxidos, hidruros e hidróxidos", lessons: [
                family("oxidos"), family("peroxidos"), family("hidruros"), family("hidroxidos"),
            ] },
            { title: "Ácidos", lessons: [family("hidracidos"), family("oxoacidos"), guided("acidos")] },
            { title: "Sales e hidratos", lessons: [
                family("binarias"), family("oxisales"), family("acidas"), family("basicas"),
                family("dobles"), family("hidratos"),
            ] },
        ],
    },
    {
        title: "Dominio",
        clue: "Combina lo aprendido en las distintas ramas.",
        branches: [{ title: "", lessons: [
            written("mixto", "Práctica mixta", "Escribe fórmulas y nombres sin alternativas."),
            written("examen", "Examen de dominio", "6 minutos · Bloques de 17 pedidos sin pistas."),
        ] }],
    },
];

export const path = stages.flatMap((stage) => [
    ...stage.branches.flatMap((branch) => branch.lessons),
    ...(stage.join ? [stage.join] : []),
]);

const mapTitles = new Map(path.map((item) => [item.id, "mapTitle" in item ? item.mapTitle : item.title]));

const foundations: Partial<Record<Id, readonly Id[]>> = {
    oxidacion: ["reglas"],
    formular: ["radicales"],
    stock: ["oxidacion"],
    tradicional: ["oxidacion"],
    sistemas: ["prefijos", "stock", "tradicional"],
    oxidos: ["prefijos", "stock"],
    peroxidos: ["reglas"],
    hidruros: ["prefijos", "reglas"],
    hidroxidos: ["formular", "stock"],
    oxoacidos: ["radicales"],
    binarias: ["formular", "stock"],
    oxisales: ["oxoacidos", "formular", "stock"],
    acidas: ["oxisales"],
    basicas: ["hidroxidos", "binarias"],
    dobles: ["oxisales"],
    hidratos: ["prefijos", "oxisales"],
    acidos: ["hidracidos", "oxoacidos"],
    mixto: families,
    examen: ["mixto", "sistemas"],
};

export class NamingUnit {
    #records = $state<Partial<Record<Id, number>>>({});
    #review = $state.raw<readonly Review[]>([]);
    #attempts = $state(0);
    get attempts() {
        return this.#attempts;
    }
    get review() {
        return this.#review;
    }
    get path() {
        return path.map((lesson) => {
            const { id, clue } = lesson;
            const pending = (foundations[id] ?? []).filter((key) => (this.#records[key] ?? 0) < thresholds[0]);
            const best = this.#records[id] ?? 0;
            const exam = id === "examen";
            const stars = exam
                ? best >= 17
                    ? 3
                    : best >= 16
                      ? 2
                      : best >= 14
                        ? 1
                        : 0
                : thresholds.filter((t) => best >= t).length;
            return {
                id,
                title: mapTitles.get(id)!,
                clue: "mapClue" in lesson ? lesson.mapClue : clue,
                suggested: pending.map((key) => mapTitles.get(key)!),
                stars,
                best: exam ? undefined : best,
                record: exam ? (best ? "Aprobado · " + best + "/17" : "Pendiente de aprobar") : undefined,
            };
        });
    }
    score(id: Id, score: number) {
        if (Number.isSafeInteger(score) && score > (this.#records[id] ?? 0)) this.#records[id] = score;
    }
    finishExam(passed: boolean, hits: number, errors: readonly Review[]) {
        this.#attempts++;
        if (passed) this.score("examen", hits);
        this.#review = errors;
    }
    finishReview(errors: readonly Review[]) {
        this.#review = errors;
    }
    get snapshot() {
        return { ...this.#records, attempts: this.#attempts, review: this.#review };
    }
    restore(records: unknown) {
        if (!records || typeof records !== "object") return;
        const saved = records as Record<string, unknown>;
        for (const { id } of path) {
            const value = saved[id];
            if (typeof value === "number") this.score(id, value);
        }
        if (typeof saved.attempts === "number" && Number.isSafeInteger(saved.attempts) && saved.attempts >= 0)
            this.#attempts = saved.attempts;
        if (Array.isArray(saved.review)) this.#review = saved.review.filter(validReview).slice(0, 102);
    }
}
