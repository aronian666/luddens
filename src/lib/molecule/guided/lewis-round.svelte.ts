import { OrderLine } from "#lib/campaign/orders.svelte.js";
import { QuestionDeck, shuffle } from "#lib/campaign/deck.js";
import { baseOrderPoints, orderMultiplier } from "#lib/campaign/scoring.js";
import { gallery, type Specimen, type Topic } from "./specimens.js";
import { thresholds } from "./unit.svelte.js";

const prompts = {
    count: "¿Cuántos electrones de valencia hay en total?",
    center: "¿Qué elemento va en el centro?",
    singles: "Traza los enlaces sencillos",
    pairs: "Distribuye los pares libres",
    multiple: "Completa el octeto central",
    charge: "¿Cuál es la carga formal del centro?",
    hybrid: "¿Qué hibridación tiene el centro?",
};
type Step = keyof typeof prompts;
type Drawing = { orders: number[]; pairs: number[] };
type Result = { correct: boolean; points: number; text: string };

export class LewisExercise {
    readonly m: Specimen;
    readonly steps: readonly Step[];
    readonly index: number;
    readonly step: Step;
    readonly options: readonly string[];
    readonly prompt: string;
    #choice = $state("");
    #drawing = $state.raw<Drawing>({ orders: [], pairs: [] });
    #history = $state.raw<readonly Drawing[]>([]);
    #notice = $state("");
    constructor(m: Specimen, index = 0) {
        this.m = m;
        const steps: Step[] = ["count", "center", "singles"];
        if (m.outerPairs.some(Boolean)) steps.push("pairs");
        if (m.pi) steps.push("multiple");
        if (m.charge) steps.push("charge");
        steps.push("hybrid");
        this.steps = steps;
        this.index = index;
        this.step = steps[index];
        this.prompt = prompts[this.step];
        this.options =
            this.step === "center"
                ? shuffle([...new Set(m.symbols)])
                : this.step === "hybrid"
                  ? ["sp", "sp²", "sp³"]
                  : this.step === "charge"
                    ? ["−1", "0", "+1"]
                    : [];
        const orders =
            this.step === "singles"
                ? m.orders.map(() => 0)
                : this.step === "pairs" || this.step === "multiple"
                  ? m.singles
                  : [...m.orders];
        const pairs =
            this.step === "singles" || this.step === "pairs"
                ? m.pairs.map(() => 0)
                : this.step === "multiple"
                  ? m.outerPairs
                  : [...m.pairs];
        this.#drawing = { orders, pairs };
    }
    get answer() {
        if (this.step === "center") return this.m.center;
        if (this.step === "count") return String(this.m.total);
        if (this.step === "charge") return this.m.charge > 0 ? "+1" : "−1";
        return this.m.type;
    }
    get choice() {
        return this.#choice;
    }
    set choice(value: string) {
        this.#choice = value;
    }
    get drawing(): Readonly<{ orders: readonly number[]; pairs: readonly number[] }> {
        return this.#drawing;
    }
    get canUndo() {
        return this.#history.length > 0;
    }
    get notice() {
        return this.#notice;
    }
    get remaining() {
        return this.m.total - 2 * [...this.drawing.orders, ...this.drawing.pairs].reduce((a, b) => a + b, 0);
    }
    get centerElectrons() {
        return 2 * (this.drawing.pairs[0] + this.drawing.orders.reduce((a, b) => a + b, 0));
    }
    get action() {
        return this.step === "singles" || this.step === "pairs" || this.step === "multiple" ? this.step : undefined;
    }
    get ready() {
        return this.action ? this.canUndo : this.choice !== "";
    }
    get final() {
        return this.index === this.steps.length - 1;
    }
    get correct() {
        if (!this.action) return this.choice === this.answer;
        if (this.step === "singles") return this.drawing.orders.every((n) => n === 1);
        if (this.step === "pairs") return this.drawing.pairs.every((n, i) => n === this.m.outerPairs[i]);
        return this.drawing.orders.every((n, i) => n === this.m.orders[i]);
    }
    get hint() {
        const m = this.m;
        switch (this.step) {
            case "count":
                return (
                    "Suma la valencia de cada átomo." +
                    (m.charge ? " Suma un electrón por cada carga negativa y resta uno por cada positiva." : "")
                );
            case "center":
                return "El H siempre va en un extremo. Entre los demás, suele ir al centro el menos electronegativo. Que aparezca una sola vez es una pista.";
            case "singles":
                return "Toca cada átomo exterior para unirlo al " + m.center + ". Cada enlace usa dos electrones.";
            case "pairs":
                return "Toca un átomo para añadir un par. Completa primero los extremos y deja el resto en el centro. El H solo necesita dos electrones.";
            case "multiple":
                return "Toca un extremo para convertir uno de sus pares libres en otro enlace con el centro. Conserva el total de electrones.";
            case "charge":
                return "Resta a los electrones de valencia del centro sus electrones libres y una unidad por cada línea de enlace.";
            case "hybrid":
                return "Cuenta una región por vecino y otra por cada par libre central. Dos regiones dan sp, tres dan sp² y cuatro dan sp³.";
        }
    }
    get explanation() {
        const m = this.m;
        switch (this.step) {
            case "count":
                return m.sum + " electrones de valencia.";
            case "center":
                return m.symbols.slice(1).every((s) => s === "H")
                    ? `El H solo forma un enlace. El ${m.center} une los extremos.`
                    : `El ${m.center} va en el centro y conecta los ${m.bonds.length} extremos.`;
            case "singles":
                return `${m.bonds.length} enlaces × 2 e⁻. Quedan ${m.total - 2 * m.bonds.length} e⁻.`;
            case "pairs":
                return m.pi
                    ? `Los extremos están completos. Al ${m.center} le faltan ${m.pi * 2} electrones.`
                    : `El ${m.center} tiene ${m.pairs[0]} pares libres y completa el octeto.`;
            case "multiple":
                return `El ${m.center} ya tiene ocho electrones. Hay ${m.bonds.length} enlaces σ y ${m.pi} π.`;
            case "charge":
                return `${m.center} · ${m.atoms[0].specimen.element.valenceElectrons} − ${2 * m.pairs[0]} − ${m.bonds.length} = ${this.answer}.`;
            case "hybrid":
                return `${m.bonds.length} vecinos + ${m.pairs[0]} pares libres → ${m.domains} regiones · ${m.type}. Forma ${m.geometry.shape.toLowerCase()}.`;
        }
    }
    pick(i: number) {
        if (!this.action || !this.m.atoms[i]) return;
        const orders = [...this.drawing.orders],
            pairs = [...this.drawing.pairs];
        this.#notice = "";
        if (this.step === "singles") {
            if (!i) return;
            orders[i - 1] = 1 - orders[i - 1];
        } else if (this.step === "pairs") {
            if (this.remaining === 0) {
                this.#notice = "Ya repartiste todos los electrones. Comprueba o deshaz el último par.";
                return;
            }
            if (!i && pairs.slice(1).some((n, j) => n < this.m.outerPairs[j + 1])) {
                this.#notice = "Completa primero los átomos de los extremos.";
                return;
            }
            if (pairs[i] >= this.m.outerPairs[i]) {
                this.#notice = "Ese átomo ya tiene su capa completa.";
                return;
            }
            pairs[i]++;
        } else {
            if (!i) return;
            if (!pairs[i] || orders[i - 1] >= 3 || this.centerElectrons >= 8) {
                this.#notice = "No puedes compartir otro par aquí. Revisa el octeto o deshaz el último cambio.";
                return;
            }
            orders[i - 1]++;
            pairs[i]--;
        }
        this.#history = [...this.#history, this.#drawing];
        this.#drawing = { orders, pairs };
    }
    undo() {
        if (!this.canUndo) return;
        this.#drawing = this.#history.at(-1)!;
        this.#history = this.#history.slice(0, -1);
        this.#notice = "";
    }
    reveal() {
        this.#notice = "";
        if (!this.action) return;
        this.#drawing = {
            orders: this.step === "multiple" ? [...this.m.orders] : this.m.singles,
            pairs:
                this.step === "singles"
                    ? this.m.pairs.map(() => 0)
                    : this.step === "pairs"
                      ? this.m.outerPairs
                      : [...this.m.pairs],
        };
    }
}

class LewisOrder {
    exercise: LewisExercise;
    constructor(m: Specimen) {
        this.exercise = $state.raw(new LewisExercise(m));
    }
}
export class LewisRound {
    readonly starScores = thresholds;
    readonly line: OrderLine<LewisOrder>;
    #score = $state(0);
    #streak = $state(0);
    #feedback = $state.raw<Result>();
    #advanceAt = 0;
    constructor(topic: Topic, deck: QuestionDeck) {
        const pool = gallery.filter((m) => m.topic === topic);
        this.line = new OrderLine(
            () => new LewisOrder(deck.draw("structures", pool)),
            (o) => o.exercise.m.formula,
            240,
        );
    }
    get exercise() {
        return this.line.active.task.exercise;
    }
    get score() {
        return this.#score;
    }
    get streak() {
        return this.#streak;
    }
    get multiplier() {
        return orderMultiplier(this.streak);
    }
    get feedback() {
        return this.#feedback;
    }
    get seconds() {
        return this.line.seconds;
    }
    get finished() {
        return this.line.finished;
    }
    get stars() {
        return thresholds.filter((n) => this.score >= n).length;
    }
    update(now = performance.now()) {
        if (this.finished) return;
        this.line.tick(now);
        if (!this.finished && this.feedback && now >= this.#advanceAt) {
            const q = this.exercise;
            if (q.final) this.line.replace();
            else this.line.active.task.exercise = new LewisExercise(q.m, q.index + 1);
            this.#feedback = undefined;
        }
    }
    submit(q: LewisExercise) {
        const now = performance.now();
        this.update(now);
        if (this.finished || this.feedback || q !== this.exercise || !q.ready) return;
        const correct = q.correct;
        this.#streak = correct ? this.streak + 1 : 0;
        const points = correct ? baseOrderPoints * this.multiplier : 0;
        this.#score += points;
        this.#feedback = { correct, points, text: q.explanation };
        q.reveal();
        this.#advanceAt = now + (q.final ? 4200 : correct ? 1900 : 3500);
        return this.score;
    }
}
