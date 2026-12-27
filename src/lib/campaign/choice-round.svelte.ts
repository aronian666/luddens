import { OrderLine } from "#lib/campaign/orders.svelte.js";
import { baseOrderPoints, orderMultiplier } from "#lib/campaign/scoring.js";

export class ChoiceRound<T extends { formula: string; choices: readonly string[]; expected: string }> {
    readonly line: OrderLine<T>;
    #score = $state(0);
    #streak = $state(0);
    #correct = $state<boolean>();
    constructor(draw: () => T, readonly starScores: readonly number[]) {
        this.line = new OrderLine(
            draw,
            (q) => q.formula,
            150,
            45,
            () => (this.#streak = 0),
        );
    }
    get current() {
        return this.line.active.task;
    }

    get score() {
        return this.#score;
    }
    get streak() {
        return this.#streak;
    }
    get stars() {
        return this.starScores.filter((t) => this.score >= t).length;
    }
    get points() {
        return this.correct ? baseOrderPoints * this.multiplier : 0;
    }
    get multiplier() {
        return orderMultiplier(this.streak);
    }
    get choice() {
        return this.line.active.text;
    }
    get correct() {
        return this.#correct;
    }
    get finished() {
        return this.line.finished;
    }
    choose(value: string) {
        if (!this.finished && this.correct === undefined && this.current.choices.includes(value))
            this.line.active.text = value;
    }
    submit() {
        if (this.finished || this.correct !== undefined || !this.choice) return false;
        const correct = this.choice === this.current.expected;
        if (!this.line.accept(this.line.active.id, correct ? 1400 : 3300)) return false;
        this.#correct = correct;
        this.#streak = this.correct ? this.streak + 1 : 0;
        if (this.correct) this.#score += baseOrderPoints * this.multiplier;
        return true;
    }
    tick() {
        this.line.tick();
        if (!this.line.locked) this.#correct = undefined;
    }
}
