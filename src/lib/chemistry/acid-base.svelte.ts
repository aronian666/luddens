import { balanceScores, media, type Medium } from "./medium-balance.svelte.js";
import { ChoiceRound } from "#lib/campaign/choice-round.svelte.js";
import { QuestionDeck, shuffle } from "#lib/campaign/deck.js";

const thresholds = [400, 1000, 1800];

class Transfer {
    constructor(
        readonly solute: string,
        readonly conjugate: string,
        readonly donates: boolean,
        readonly arrow = "⇌",
    ) {}
    get waterProduct() {
        return this.donates ? "H₃O⁺" : "OH⁻";
    }
    get equation() {
        return `${this.solute} + H₂O ${this.arrow} ${this.conjugate} + ${this.waterProduct}`;
    }
    get explanation() {
        return this.donates
            ? `${this.solute} dona H⁺ y se convierte en ${this.conjugate}. El agua lo acepta y forma H₃O⁺.`
            : `${this.solute} acepta H⁺ y se convierte en ${this.conjugate}. El agua lo dona y forma OH⁻.`;
    }
    challenge(task: number) {
        const { solute, conjugate, donates, waterProduct } = this;
        const [prompt, expected, choices] = ([
            ["¿Qué reactivo actúa como ácido?", donates ? solute : "H₂O", [solute, "H₂O"]],
            ["¿Qué reactivo actúa como base?", donates ? "H₂O" : solute, [solute, "H₂O"]],
            ["¿Qué papel tiene el agua?", donates ? "Base" : "Ácido", ["Ácido", "Base"]],
            ["¿Qué especie forma el agua?", waterProduct, ["OH⁻", "H₃O⁺"]],
            ["¿Cuál es la especie conjugada de " + solute + "?", conjugate, [waterProduct, conjugate]],
            ["¿Cuál es la base conjugada del ácido inicial?", donates ? conjugate : waterProduct, [waterProduct, conjugate]],
            ["¿Cuál es el ácido conjugado de la base inicial?", donates ? waterProduct : conjugate, [waterProduct, conjugate]],
        ] as const)[task];
        return { formula: solute, equation: this.equation, prompt, expected, choices: shuffle(choices), explanation: this.explanation };
    }
}

export const transfers = [
    new Transfer("HCl", "Cl⁻", true, "→"),
    new Transfer("NH₃", "NH₄⁺", false),
    new Transfer("HNO₃", "NO₃⁻", true, "→"),
    new Transfer("CO₃²⁻", "HCO₃⁻", false),
    new Transfer("NH₄⁺", "NH₃", true),
    new Transfer("F⁻", "HF", false),
    new Transfer("HF", "F⁻", true),
    new Transfer("CH₃COO⁻", "CH₃COOH", false),
];

export class AcidBaseRound extends ChoiceRound<ReturnType<Transfer["challenge"]>> {
    constructor() {
        const deck = new QuestionDeck();
        super(() => deck.draw("transfer", transfers).challenge(deck.draw("task", [0, 1, 2, 3, 4, 5, 6])), thresholds);
    }
}

export class AcidBaseUnit {
    #best = $state(0);
    #balances = $state({ acido: 0, basico: 0 });
    get snapshot() { return { protones: this.#best, ...this.#balances }; }
    get progress() { return [this.stars, ...media.map(m => this.balanceStars(m.id))]; }
    balanceStars(id: Medium) { return balanceScores.filter(value => this.#balances[id] >= value).length; }
    record(id: Medium, score: unknown) {
        if (typeof score === "number" && Number.isSafeInteger(score) && score > this.#balances[id]) this.#balances[id] = score;
    }
    get stars() { return thresholds.filter((value) => this.#best >= value).length; }
    restore(score: unknown) {
        if (score && typeof score === "object") {
            const data = score as Record<string, unknown>;
            for (const { id } of media) this.record(id, data[id]);
            score = data.protones;
        }
        if (typeof score === "number" && Number.isSafeInteger(score) && score > this.#best) this.#best = score;
    }
}
