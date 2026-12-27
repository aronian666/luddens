import { QuestionDeck } from "#lib/campaign/deck.js";
import { OrderLine } from "#lib/campaign/orders.svelte.js";
import { baseOrderPoints, orderMultiplier } from "#lib/campaign/scoring.js";
import { ReactionBalancer, reactionEquation } from "./reaction.js";

export const media = [
    { id: "acido", title: "Balanceo en medio ácido", clue: "Ajusta oxígeno con H₂O, hidrógeno con H⁺ y carga con electrones." },
    { id: "basico", title: "Balanceo en medio básico", clue: "Neutraliza cada H⁺ con OH⁻ en ambos lados y simplifica el agua." },
] as const;
export type Medium = typeof media[number]["id"];
export const balanceScores = [200, 500, 1000] as const;

const solver = new ReactionBalancer();
function solve(equation: string) {
    const [reactants, products] = equation.split(" → ");
    const result = solver.analyze({ reactants, products });
    if (!result.ok) throw new Error(equation + " · " + result.message);
    return result.reaction;
}

class Challenge {
    readonly reaction;
    readonly halves;
    readonly terms;
    readonly label;
    constructor(net: string, oxidation: string, reduction: string) {
        this.reaction = solve(net);
        const donor = solve(oxidation);
        const receiver = solve(reduction);
        const released = donor.products.find(item => item.formula === "e")!.coefficient;
        const accepted = receiver.reactants.find(item => item.formula === "e")!.coefficient;
        let total = released;
        while (total % accepted) total += released;
        this.halves = [reactionEquation(donor, total / released), reactionEquation(receiver, total / accepted)];
        this.terms = [...this.reaction.reactants, ...this.reaction.products];
        this.label = this.reaction.reactants.slice(0, 2).map(item => item.display).join(" + ");
    }

    check(values: number[]) {
        if (this.terms.every((item, i) => values[i] === item.coefficient)) return "";
        const difference = (counts: number[]) => counts.reduce((sum, n, i) =>
            sum + n * values[i] * (i < this.reaction.reactants.length ? 1 : -1), 0);
        for (const { label } of this.reaction.counts) {
            const delta = difference(this.terms.map(item => label === "Carga" ? item.charge : Number(item.atoms.get(label) ?? 0n)));
            if (delta) return label === "Carga" ? "Las cargas totales no coinciden." : "Revisa los átomos de " + label + ".";
        }
        return "Divide los coeficientes por su factor común.";
    }
}

const iron = "Fe^2+ → Fe^3+ + e^-";
const iodide = "I^- → I2 + e^-";
const permanganate = "MnO4^- + H^+ + e^- → Mn^2+ + H2O";
const sulfite = "SO3^2- + OH^- → SO4^2- + H2O + e^-";
const hypochlorite = "ClO^- + H2O + e^- → Cl^- + OH^-";
const manganese = "MnO4^- + H2O + e^- → MnO2 + OH^-";
const bank = {
    acido: [
        new Challenge("MnO4^- + Fe^2+ + H^+ → Mn^2+ + Fe^3+ + H2O", iron, permanganate),
        new Challenge("Cr2O7^2- + Fe^2+ + H^+ → Cr^3+ + Fe^3+ + H2O", iron, "Cr2O7^2- + H^+ + e^- → Cr^3+ + H2O"),
        new Challenge("H2O2 + I^- + H^+ → H2O + I2", iodide, "H2O2 + H^+ + e^- → H2O"),
        new Challenge("MnO4^- + C2O4^2- + H^+ → Mn^2+ + CO2 + H2O", "C2O4^2- → CO2 + e^-", permanganate),
        new Challenge("NO3^- + Cu + H^+ → NO + Cu^2+ + H2O", "Cu → Cu^2+ + e^-", "NO3^- + H^+ + e^- → NO + H2O"),
    ],
    basico: [
        new Challenge("MnO4^- + SO3^2- + H2O → MnO2 + SO4^2- + OH^-", sulfite, manganese),
        new Challenge("MnO4^- + I^- + H2O → MnO2 + IO3^- + OH^-", "I^- + OH^- → IO3^- + H2O + e^-", manganese),
        new Challenge("ClO^- + Cr(OH)3 + OH^- → Cl^- + CrO4^2- + H2O", "Cr(OH)3 + OH^- → CrO4^2- + H2O + e^-", hypochlorite),
        new Challenge("Cl2 + OH^- → Cl^- + ClO^- + H2O", "Cl2 + OH^- → ClO^- + H2O + e^-", "Cl2 + e^- → Cl^-"),
        new Challenge("Br2 + OH^- → Br^- + BrO3^- + H2O", "Br2 + OH^- → BrO3^- + H2O + e^-", "Br2 + e^- → Br^-"),
    ],
};

export class BalanceRound {
    readonly line: OrderLine<Challenge>;
    readonly starScores = balanceScores;
    #score = $state(0);
    #streak = $state(0);
    #feedback = $state<{ correct: boolean; points: number; message: string }>();
    constructor(medium: Medium, private readonly record: (score: number) => void) {
        const deck = new QuestionDeck();
        this.line = new OrderLine(() => deck.draw(medium, bank[medium]), q => q.label, 300);
    }
    get score() { return this.#score; }
    get streak() { return this.#streak; }
    get multiplier() { return orderMultiplier(this.streak); }
    get feedback() { return this.#feedback; }
    get stars() { return balanceScores.filter(n => this.score >= n).length; }
    edit(id: number, index: number, value: string) {
        if (!this.line.locked && id === this.line.active.id) this.line.active.choose(index, value);
    }
    submit(id: number) {
        const order = this.line.active;
        const values = order.task.terms.map((_, i) => Number(order.value(i)));
        if (order.id !== id || values.some(n => !Number.isInteger(n) || n < 1 || n > 99)) return;
        const error = order.task.check(values);
        if (!this.line.accept(id, error ? 5000 : 1600)) return;
        this.#streak = error ? 0 : this.#streak + 1;
        const points = error ? 0 : baseOrderPoints * this.multiplier;
        this.#score += points;
        this.record(this.score);
        this.#feedback = { correct: !error, points, message: (error || "¡Balance correcto!") + " " + reactionEquation(order.task.reaction) };
    }
    tick() {
        this.line.tick();
        if (!this.line.locked) this.#feedback = undefined;
    }
}
