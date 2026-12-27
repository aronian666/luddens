import { OrderLine } from "#lib/campaign/orders.svelte.js";
import { QuestionDeck, shuffle } from "#lib/campaign/deck.js";
import { baseOrderPoints, orderMultiplier } from "#lib/campaign/scoring.js";
import { catalog, lessons, type Topic, type Compound } from "./catalog.js";
import { thresholds } from "./unit.svelte.js";

type Task = Readonly<{
    mode: "nombre" | "estructura" | "escribir";
    compound: Compound;
    choices: readonly Compound[];
    reverse: boolean;
}>;

export class OrganicRound {
    readonly starScores = thresholds;
    readonly line: OrderLine<Task>;
    #score = $state(0);
    #streak = $state(0);
    #feedback = $state<{ correct: boolean; points: number }>();

    constructor(id: Topic, private readonly record: (score: number) => void) {
        const deck = new QuestionDeck();
        const families = lessons.filter(l => l.id !== "repaso" && (id === "repaso" || l.id === id));
        this.line = new OrderLine<Task>(() => {
            const family = deck.draw("family", families).id;
            const pool = catalog.filter(c => c.family === family);
            const compound = deck.draw(family, pool);
            const mode = deck.draw("direction", ["nombre", "estructura", "escribir"] as const);
            const others = shuffle(pool.filter(c => c !== compound));
            const choices = shuffle([compound, ...others.slice(0, 3)]);
            return { compound, choices, mode, reverse: Math.random() < .5 };
        }, q => ({ nombre: "Elegir nombre", estructura: "Elegir dibujo", escribir: "Escribir nombre" })[q.mode],
            210, 65, () => this.#streak = 0);
    }
    get score() { return this.#score; }
    get streak() { return this.#streak; }
    get multiplier() { return orderMultiplier(this.streak); }
    get feedback() { return this.#feedback; }
    get stars() { return thresholds.filter(n => this.score >= n).length; }
    edit(id: number, value: string) {
        const order = this.line.active;
        if (this.line.locked || order.id !== id) return;
        if (order.task.mode === "escribir" || order.task.choices.some(c => c.name === value)) order.text = value;
    }
    submit(id: number) {
        const order = this.line.active;
        if (id !== order.id || !order.text.trim()) return;
        const correct = order.task.compound.accepts(order.text);
        if (!this.line.accept(id, correct ? 1800 : 4200)) return;
        this.#streak = correct ? this.#streak + 1 : 0;
        const points = correct ? this.multiplier * baseOrderPoints : 0;
        this.#score += points;
        this.#feedback = { correct, points };
        this.record(this.#score);
    }
    tick() {
        this.line.tick();
        if (!this.line.locked) this.#feedback = undefined;
    }
}
