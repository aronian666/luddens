import { ForceQuestions, type ForcePair } from "./forces.js";
import { ChoiceRound } from "#lib/campaign/choice-round.svelte.js";
import { QuestionDeck, shuffle } from "#lib/campaign/deck.js";
import { geometryChoices, geometryQuestions, polarityQuestions } from "../questions.js";
import { gallery, type Concept } from "./specimens.js";
import { thresholds } from "./unit.svelte.js";

export class Resonance {
    constructor(
        readonly formula: string,
        readonly center: string,
        readonly count: 2 | 3,
        readonly positive: boolean,
    ) {}
    get order() {
        return this.count === 2 ? "1,5" : "1⅓";
    }
    get positions() {
        return this.count === 2 ? ["izquierda", "derecha"] : ["arriba", "izquierda", "derecha"];
    }
    get centerPairs() {
        return this.count === 2 ? 1 : 0;
    }
    form(double: number | null) {
        return this.positions.map((position, i) => ({
            position,
            double: i === double,
            negative: double !== null && i !== double,
            pairs: double === null ? 0 : i === double ? 2 : 3,
        }));
    }
}

export const resonance = [
    new Resonance("O₃", "O", 2, true),
    new Resonance("[NO₂]⁻", "N", 2, false),
    new Resonance("[CO₃]²⁻", "C", 3, false),
    new Resonance("[NO₃]⁻", "N", 3, true),
];

export const models = gallery.filter((m) => ["CO₂", "H₂O", "CH₂O", "NH₃", "CH₄"].includes(m.formula));
const hcn = {
    formula: "HCN",
    expected: "Sí",
    details: "Geometría lineal",
    explanation: "Los dipolos H→C y C→N apuntan hacia el mismo lado. Una molécula lineal también puede ser polar.",
};
export const dipoles = [...polarityQuestions.filter((q) => ["CO₂", "H₂O", "BF₃", "HF"].includes(q.formula)), hcn];

type Challenge = {
    formula: string;
    prompt: string;
    details: string;
    choices: readonly string[];
    expected: string;
    explanation: string;
    pair?: ForcePair;
    ion?: Resonance;
    double?: number;
};

function resonanceChallenge(ion: Resonance, step: number): Challenge {
    const { formula, center, count, positions, order } = ion;
    const double = Math.floor(Math.random() * count);
    const base = { formula, ion, double, details: "Observa los oxígenos terminales." };
    switch (step) {
        case 0:
        case 5: {
            const target = (double + 1 + Math.floor(Math.random() * (count - 1))) % count;
            const unchanged = positions.find((_, i) => i !== target && i !== double);
            return {
                ...base,
                prompt: "¿Qué O debe aportar un par para dibujar otra forma?",
                details: unchanged
                    ? "Mantén el enlace simple con el O de " + unchanged + "."
                    : "Cambia el doble enlace de posición.",
                choices: positions,
                expected: positions[target],
                explanation: "Ese O aporta un par al enlace. El anterior recupera un par y queda con carga −1.",
            };
        }
        case 1:
        case 7:
            return {
                ...base,
                prompt: "¿Cuántas formas equivalentes con un doble enlace puedes dibujar?",
                choices: ["1", "2", "3", "4"],
                expected: String(count),
                explanation: "Cada uno de los " + count + " oxígenos terminales puede formar el doble enlace.",
            };
        case 2:
        case 8:
            return {
                ...base,
                prompt: "¿Cuál es el orden medio de cada enlace " + center + "–O?",
                choices: ["1", "1⅓", "1,5", "2"],
                expected: order,
                explanation:
                    "Hay un enlace simple por terminal y un enlace π compartido. 1 + 1/" + count + " = " + order + ".",
            };
        case 3:
            return {
                ...base,
                prompt: "¿Qué representa el híbrido de resonancia?",
                choices: shuffle(["Enlaces equivalentes", "Un doble enlace que salta", "Dos sustancias distintas"]),
                expected: "Enlaces equivalentes",
                explanation: "En esta especie los electrones π se distribuyen entre todos los enlaces al centro.",
            };
        case 4:
            return {
                ...base,
                prompt: "Si el doble enlace pasa a otro O, ¿qué carga tendrá el O de " + positions[double] + "?",
                choices: ["−2", "−1", "0", "+1"],
                expected: "−1",
                explanation: "El O que pierde el enlace π recupera el par de electrones y queda con carga formal −1.",
            };
        case 6:
            return {
                ...base,
                prompt: "Si un O terminal aporta un par para formar el enlace π, ¿cuántos pares libres le quedan?",
                choices: ["1", "2", "3", "4"],
                expected: "2",
                explanation: "De los tres pares libres del O con enlace simple, uno se convierte en par compartido.",
            };
        default:
            return {
                ...base,
                prompt: "Al dibujar otra forma, ¿qué debe permanecer igual?",
                choices: shuffle([
                    "La posición de los núcleos",
                    "El lugar del doble enlace",
                    "La carga de cada O terminal",
                ]),
                expected: "La posición de los núcleos",
                explanation: "Solo se redistribuyen los electrones. Se conservan la conectividad y la carga total.",
            };
    }
}

export class ConceptRound extends ChoiceRound<Challenge> {
    constructor(readonly topic: Concept) {
        const deck = new QuestionDeck();
        super(() => draw(topic, deck), thresholds);
    }
}

function draw(topic: Concept, deck: QuestionDeck): Challenge {
    if (topic === "interacciones") return ForceQuestions.draw(deck);
    if (topic === "resonancia")
        return resonanceChallenge(
            deck.draw("ions", resonance),
            deck.draw("tasks", [0, 1, 2, 3, 4, 6, 9]),
        );
    if (topic === "geometria")
        return { ...deck.draw("shape", geometryQuestions), choices: geometryChoices };
    const q = deck.draw("dipoles", [...polarityQuestions, hcn]);
    return {
        ...q,
        prompt: "¿Es polar " + q.formula + "?",
        details: q.details,
        expected: q.expected === "Sí" ? "Polar" : "Apolar",
        choices: ["Polar", "Apolar"],
    };
}
