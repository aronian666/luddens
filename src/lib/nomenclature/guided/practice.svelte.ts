import { OrderLine } from "#lib/campaign/orders.svelte.js";
import { QuestionDeck, shuffle } from "#lib/campaign/deck.js";
import { baseOrderPoints, orderMultiplier } from "#lib/campaign/scoring.js";
import { displayFormula } from "#lib/chemistry/format.js";
import { catalog, quantity, romans, type Compound } from "./catalog.js";
import { thresholds, type Topic } from "./unit.svelte.js";

export function pool(topic: Topic) {
    return catalog.filter((c) => {
        if (topic === "prefijos") return c.systematic;
        if (topic === "acidos") return c.acidName;
        if (topic === "tradicional") return c.classic && !c.acidName;
        return c.stock;
    });
}
function choices(correct: string, others: string[]) {
    return shuffle([correct, ...shuffle([...new Set(others)].filter((a) => a !== correct)).slice(0, 3)]);
}
function question(topic: Topic, c: Compound, reverse: boolean) {
    const source = c.formula;
    const known = displayFormula(c.group, -c.charge);
    const counts = ["1", "2", "3", "4"];
    const prefix = ["mono", "di", "tri", "tetra"];
    const field = (label: string, correct: string, options: string[]) => ({ label, correct, options });
    switch (topic) {
        case "prefijos": {
            const [a, b] = c.systematic!.split(" de ");
            return {
                source,
                prompt: "Construye el nombre con prefijos",
                hint: "Empieza por " + displayFormula(c.group) + ". Usa mono- para uno en la primera palabra.",
                solution: c.systematic!,
                fields: [
                    field(
                        "Primera palabra",
                        a,
                        prefix.map((p, i) => (i === 0 && c.group === "O" ? "monóxido" : p + c.anion)),
                    ),
                    field(
                        "De…",
                        b,
                        prefix.map((p, i) => (i ? p : "") + c.element),
                    ),
                ],
                why: c.right + " de " + c.group + " y " + c.left + " de " + c.symbol + ". Lee de derecha a izquierda.",
            };
        }
        case "oxidacion":
            return {
                source,
                prompt: "¿Qué número de oxidación tiene " + c.symbol + "?",
                hint: "Usa " + known + " y recuerda que la suma debe dar cero.",
                solution: c.symbol + " en +" + c.state,
                fields: [
                    field(
                        "Valor por átomo",
                        "+" + c.state,
                        counts.map((n) => "+" + n),
                    ),
                ],
                why: c.equation,
            };
        case "stock": {
            const value = c.roman || "Sin número";
            return {
                source,
                prompt: "Forma el nombre en el sistema Stock",
                hint: "Parte de " + known + ". Omite el romano en metales con un solo estado habitual.",
                solution: c.stock!,
                fields: [
                    field(
                        "Anión",
                        c.anion,
                        choices(
                            c.anion,
                            catalog.filter((m) => m.stock).map((m) => m.anion),
                        ),
                    ),
                    field("De " + c.element + "…", value, ["Sin número", ...romans.map((r) => "(" + r + ")")]),
                ],
                why: c.roman
                    ? c.equation
                    : "El " + c.element + " tiene estado habitual +" + c.state + ". Se omite el romano.",
            };
        }
        case "formular":
            return {
                source: c.stock!,
                prompt: "Ajusta las cantidades de cada ion",
                hint: "Busca la menor proporción que sume cero.",
                solution: source,
                fields: [
                    field(displayFormula(c.symbol, c.state), String(c.left), counts),
                    field(known, String(c.right), counts),
                ],
                why: c.equation,
            };
        case "tradicional":
        case "acidos": {
            const target = (m: Compound) => (reverse ? m.formula : m.classic!);
            const others = pool(topic).filter((m) => m !== c);
            const similar = others.filter((m) =>
                c.acidName ? m.group[0] === c.group[0] : m.symbol === c.symbol || m.group === c.group,
            );
            const options = shuffle([
                c,
                ...[...shuffle(similar), ...shuffle(others.filter((m) => !similar.includes(m)))].slice(0, 3),
            ]).map(target);
            return {
                source: reverse ? c.classic! : source,
                prompt: reverse ? "Elige la fórmula" : "Elige el nombre tradicional",
                hint: c.acidName
                    ? "Fíjate en el número de oxígenos y en la marca (ac)."
                    : "Compara los dos estados del metal. El menor lleva -oso.",
                solution: target(c),
                fields: [field("Respuesta", target(c), options)],
                why: c.acidName ? c.acidHint : c.traditionalHint,
            };
        }
    }
}

export class NamingRound {
    readonly starScores = thresholds;
    readonly line: OrderLine<{ sample: Compound; q: ReturnType<typeof question> }>;
    #score = $state(0);
    #streak = $state(0);
    #correct = $state<boolean>();
    constructor(
        private readonly topic: Topic,
        deck: QuestionDeck,
    ) {
        const options = pool(topic);
        this.line = new OrderLine(
            () => {
                const sample = deck.draw(topic, options);
                return { sample, q: question(topic, sample, Math.random() < 0.5) };
            },
            (item) => item.q.source,
            180,
            45,
            () => (this.#streak = 0),
        );
    }
    get current() {
        return this.line.active.task.q;
    }
    get finished() {
        return this.line.finished;
    }
    tick() {
        this.line.tick();
        if (!this.line.locked) this.#correct = undefined;
    }
    get correct() {
        return this.#correct;
    }
    get score() {
        return this.#score;
    }
    get streak() {
        return this.#streak;
    }
    get points() {
        return this.correct ? baseOrderPoints * this.multiplier : 0;
    }
    get multiplier() {
        return orderMultiplier(this.streak);
    }
    get stars() {
        return thresholds.filter((t) => this.score >= t).length;
    }
    get ready() {
        return this.correct === undefined && this.current.fields.every((_, i) => this.value(i)) && !this.finished;
    }
    value(index: number) {
        return this.line.active.value(index);
    }
    get preview() {
        const a = this.value(0),
            b = this.value(1);
        const c = this.line.active.task.sample;
        if (this.topic === "formular")
            return (
                (a ? quantity(c.symbol, +a) : c.symbol + "₍?₎") +
                (b ? quantity(c.group, +b, c.complex) : displayFormula(c.group) + "₍?₎")
            );
        if (this.topic === "prefijos") return (a || "…") + " de " + (b || "…");
        if (this.topic === "stock") return (a || "…") + " de " + c.element + (b === "Sin número" ? "" : b || "(…)");
    }
    choose(index: number, value: string) {
        if (this.correct === undefined && !this.finished && this.current.fields[index]?.options.includes(value))
            this.line.active.choose(index, value);
    }
    submit() {
        if (!this.ready) return false;
        const correct = this.current.fields.every((f, i) => f.correct === this.value(i));
        if (!this.line.accept(this.line.active.id, correct ? 950 : 2800)) return false;
        this.#correct = correct;
        this.#streak = this.#correct ? this.streak + 1 : 0;
        if (this.#correct) this.#score += baseOrderPoints * this.multiplier;
        return true;
    }
}
