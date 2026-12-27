import { ChoiceRound } from "#lib/campaign/choice-round.svelte.js";
import { QuestionDeck, shuffle } from "#lib/campaign/deck.js";
import { chemistryPaths } from "./paths.js";
import { reactionExamples } from "./reaction-experiments.js";
import { ReactionBalancer, reactionEquation, Stoichiometry } from "./reaction.js";
import type { ChemistryTrials } from "./trial.svelte.js";

const concepts = [
    { id: "lectura", title: "Leer una ecuación", detail: "Identifica los reactivos, los productos y el sentido de la flecha.",
        hint: "A la izquierda están los reactivos. A la derecha, los productos. El signo + separa sustancias. Un número delante de una fórmula multiplica toda la fórmula." },
    { id: "tipos", title: "Tipos de reacción", detail: "Reconoce cinco patrones de transformación.",
        hint: "Observa cuántas sustancias entran y salen y qué pares cambian. Una reacción puede tener varias clasificaciones. Aquí usamos el patrón de la ecuación y distinguimos la combustión completa de hidrocarburos." },
    { id: "agentes", title: "Oxidación y reducción", detail: "Distingue quién cede electrones y quién los recibe.",
        hint: "Al oxidarse, una especie pierde electrones y aumenta su número de oxidación. Es el agente reductor. Al reducirse, gana electrones y actúa como oxidante." },
] as const;
type ConceptId = typeof concepts[number]["id"];
const calculations = chemistryPaths.find(path => path.id === "reacciones")!.trials;
export type Calculation = typeof calculations[number];
const calculation = (id: Calculation["id"]) => calculations.find(item => item.id === id)!;
export const courses = {
    reacciones: {
        title: "Reacciones", clue: "Ecuaciones, tipos de reacción, balance y redox.",
        stages: [
            { title: "La ecuación química", clue: "Aprende a leer la flecha antes de cambiar los coeficientes.",
                branches: [{ title: "", lessons: [concepts[0]] }] },
            { title: "Qué cambia y qué se conserva", clue: "Explora las dos ramas en paralelo.",
                branches: [
                    { title: "Patrones y balance", lessons: [concepts[1], calculation("balance")] },
                    { title: "Electrones", lessons: [concepts[2], calculation("redox")] },
                ] },
        ],
    },
    estequiometria: {
        title: "Estequiometría", clue: "Proporciones en moles, reactivo limitante y rendimiento.",
        stages: [
            { title: "De la ecuación a los moles", clue: "Los coeficientes indican la proporción en que reaccionan las sustancias.",
                branches: [{ title: "", lessons: [calculation("estequiometria")] }] },
            { title: "Del máximo al resultado real", clue: "Practica con cantidades disponibles o con datos de producción.",
                branches: [
                    { title: "¿Qué se agota primero?", lessons: [calculation("reactivo-limitante")] },
                    { title: "¿Cuánto se obtuvo?", lessons: [calculation("rendimiento")] },
                ] },
        ],
    },
};
export type Course = keyof typeof courses;
export type Lesson = typeof concepts[number] | Calculation;
export function lessons(course: Course): Lesson[] {
    return courses[course].stages.flatMap(stage => stage.branches.flatMap<Lesson>(branch => branch.lessons));
}

export class ReactionCourse {
    #stars = $state<Partial<Record<ConceptId, number>>>({});
    constructor(readonly trials: ChemistryTrials) {}
    path(course: Course) {
        return lessons(course).map(level => ({
            id: level.id, title: level.title, clue: level.detail,
            stars: "prompt" in level ? this.trials.bestStars(level.id) : this.#stars[level.id] ?? 0,
        }));
    }
    record(id: ConceptId, stars: number) {
        if (Number.isInteger(stars) && stars <= 3 && stars > (this.#stars[id] ?? 0)) this.#stars[id] = stars;
    }
    get snapshot() { return { ...this.#stars }; }
    restore(value: unknown) {
        if (!value || typeof value !== "object") return;
        for (const { id } of concepts) {
            const stars = (value as Record<string, unknown>)[id];
            if (typeof stars === "number") this.record(id, stars);
        }
    }
}

const patterns = [
    ["Síntesis", "Varios reactivos se unen en un solo producto."],
    ["Descomposición", "Un solo reactivo se transforma en varios productos."],
    ["Desplazamiento simple", "Un elemento sustituye a otro en un compuesto."],
    ["Doble desplazamiento", "Dos compuestos intercambian iones."],
    ["Combustión", "Un hidrocarburo reacciona con oxígeno y produce CO₂ y agua."],
] as const;
const balancer = new ReactionBalancer();
function balance(reactants: string, products: string) {
    const result = balancer.analyze({ reactants, products });
    if (!result.ok) throw new Error(result.message);
    return result.reaction;
}
function sample(reactants: string, products: string, pattern: number) {
    const reaction = balance(reactants, products);
    const [label, explanation] = patterns[pattern];
    return { reaction, label, explanation, equation: reactionEquation(reaction) };
}
export const samples = [
    sample("H2 + O2", "H2O", 0), sample("N2 + H2", "NH3", 0),
    sample("H2O2", "H2O + O2", 1), sample("CaCO3", "CaO + CO2", 1),
    sample("Zn + CuSO4", "ZnSO4 + Cu", 2), sample("Fe + HCl", "FeCl2 + H2", 2),
    sample("AgNO3 + NaCl", "AgCl + NaNO3", 3), sample("HCl + NaOH", "NaCl + H2O", 3),
    sample("CH4 + O2", "CO2 + H2O", 4), sample("C3H8 + O2", "CO2 + H2O", 4),
];
export const changes = reactionExamples.flatMap(({ transfer }) =>
    transfer ? [transfer.oxidation, transfer.reduction].map(change => {
        const loss = change.after > change.before;
        const label = loss ? "Oxidación" : "Reducción";
        const role = loss ? "Reductor" : "Oxidante";
        const explanation = `${change.name} pasa de ${change.before} a ${change.after}. ${loss ? "Pierde" : "Gana"} electrones y actúa como agente ${role.toLowerCase()}.`;
        return { ...change, loss, role, label, explanation };
    }) : []);
function draw(id: ConceptId, deck: QuestionDeck) {
    if (id === "agentes") {
        const item = deck.draw("transfer", changes);
        const role = deck.draw("task", [true, false]);
        return { ...item, formula: item.symbol + " · e⁻",
            prompt: role ? "¿Cómo actúa el reactivo que cambia su número de oxidación?" : "¿Qué proceso muestra la semirreacción?",
            choices: role ? ["Oxidante", "Reductor"] : ["Oxidación", "Reducción"],
            expected: role ? item.role : item.label };
    }
    const item = deck.draw("sample", samples);
    const { reactants, products } = item.reaction;
    const formula = reactants.map(r => r.display).join(" + ");
    if (id === "tipos") return { ...item, formula, prompt: "¿Qué patrón sigue esta reacción?",
        choices: patterns.map(([name]) => name), expected: item.label };
    const input = deck.draw("side", [true, false]);
    const expected = deck.draw(item.equation + input, input ? reactants : products).display;
    return { formula, equation: item.equation, prompt: input ? "¿Cuál es un reactivo?" : "¿Cuál es un producto?",
        choices: shuffle([expected, ...(input ? products : reactants).map(r => r.display)]), expected,
        explanation: expected + (input ? " está a la izquierda y se consume." : " está a la derecha y se forma.") };
}
export class ReactionRound extends ChoiceRound<ReturnType<typeof draw>> {
    constructor(id: ConceptId) {
        const deck = new QuestionDeck();
        super(() => draw(id, deck), [400, 1000, 1800]);
    }
}

export class EquationPractice {
    readonly reaction;
    readonly species;
    #counts = $state<number[]>([]);
    constructor(index: number) {
        this.reaction = samples[index].reaction;
        this.species = [...this.reaction.reactants, ...this.reaction.products];
        this.#counts = this.species.map(() => 1);
    }
    get counts(): readonly number[] { return this.#counts; }
    adjust(i: number, delta: number) {
        this.#counts[i] = Math.max(1, Math.min(9, this.#counts[i] + delta));
    }
    solve() { this.#counts = this.species.map(item => item.coefficient); }
    get totals() {
        return this.reaction.counts.map(({ label }) => {
            let left = 0, right = 0;
            this.species.forEach((item, i) => {
                const atoms = Number(item.atoms.get(label) ?? 0n) * this.#counts[i];
                if (i < this.reaction.reactants.length) left += atoms;
                else right += atoms;
            });
            return { label, left, right };
        });
    }
    get status() {
        if (this.totals.some(t => t.left !== t.right)) return "Ajusta los coeficientes hasta igualar cada elemento.";
        return this.species.every((item, i) => this.#counts[i] === item.coefficient)
            ? "¡Balance correcto en la proporción mínima!" : "Está balanceada. Reduce los coeficientes a la proporción mínima.";
    }
}

export class Production {
    readonly reaction = samples[0].reaction;
    readonly equation = reactionEquation(this.reaction);
    #source = $state(1);
    get source() { return this.reaction.reactants[this.#source]; }
    selectSource(index: number) { this.#source = index; }
    get amount() { return this.#source === 0 ? this.hydrogen : this.oxygen; }
    get proportional() { return new Stoichiometry(this.reaction).scale(this.amount / this.source.coefficient).products[0]; }
    #hydrogen = $state(4);
    #oxygen = $state(3);
    #percent = $state(75);
    get hydrogen() { return this.#hydrogen; }
    get oxygen() { return this.#oxygen; }
    get percent() { return this.#percent; }
    set hydrogen(n: number) { this.#hydrogen = n; }
    set oxygen(n: number) { this.#oxygen = n; }
    set percent(n: number) { this.#percent = n; }
    get result() {
        return new Stoichiometry(this.reaction).apply([this.hydrogen, this.oxygen], 1);
    }
    get theoretical() { return this.result.products[0].moles; }
    get actual() { return this.proportional.moles * this.percent / 100; }
}
