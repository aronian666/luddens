import { interactionKinds, interactionStyles, type InteractionKind } from "#lib/chemistry/interaction-kinds.js";
import type { QuestionDeck } from "#lib/campaign/deck.js";

export const forces = interactionKinds.map(kind => ({ kind, ...interactionStyles[kind] }));
type Particle = "H₂O" | "HF" | "HCl" | "HBr" | "O₂" | "N₂" | "Na⁺" | "Cl⁻";
type Pair = readonly [Particle, Particle];

const cases: Record<InteractionKind, { pairs: readonly Pair[]; rule: string; hint: string }> = {
    hydrogen: {
        pairs: [["H₂O","H₂O"], ["HF","HF"], ["H₂O","HF"]],
        rule: "Un H unido a O, N o F se atrae con un par libre de otra molécula. Es un caso especial de atracción entre dipolos.",
        hint: "Busca un H unido a un átomo muy electronegativo y un par libre en la otra molécula.",
    },
    dipole: {
        pairs: [["HCl","HCl"], ["HBr","HBr"], ["HCl","HBr"]],
        rule: "Las dos moléculas tienen dipolos permanentes. Sus extremos de signo opuesto se atraen. Aquí el H está unido a Cl o Br.",
        hint: "Ambas moléculas conservan sus polos incluso cuando se separan.",
    },
    induced: {
        pairs: [["HCl","O₂"], ["H₂O","N₂"], ["HBr","O₂"]],
        rule: "Una molécula polar deforma la nube electrónica de una apolar cercana. Al separarlas, el dipolo que provocó se debilita.",
        hint: "Una molécula tiene polos permanentes y la otra se polariza al acercarse.",
    },
    dispersion: {
        pairs: [["O₂","O₂"], ["N₂","N₂"], ["O₂","N₂"]],
        rule: "Una fluctuación de electrones crea un dipolo instantáneo que induce otro en la vecina. London actúa también en moléculas polares.",
        hint: "Ninguna de las dos moléculas tiene un dipolo permanente.",
    },
    hydration: {
        pairs: [["Na⁺","H₂O"], ["Cl⁻","H₂O"]],
        rule: "Un ion atrae al extremo de signo opuesto de una molécula polar. El oxígeno del agua se orienta hacia Na⁺ y los hidrógenos hacia Cl⁻.",
        hint: "Una partícula tiene carga neta y la otra tiene cargas parciales.",
    },
};

export class ForcePair {
    readonly left: Particle;
    readonly right: Particle;
    readonly formula: string;
    readonly style;
    readonly rule;
    constructor(readonly kind: InteractionKind, pair: Pair) {
        [this.left, this.right] = pair;
        this.formula = pair.join(" · ");
        this.style = interactionStyles[kind];
        this.rule = cases[kind].rule;
    }
    get negativeIon() { return this.left === "Cl⁻"; }
    get contact() {
        if (this.kind === "hydration") return this.negativeIon ? "Cl⁻ ⋯ Hδ+" : "Na⁺ ⋯ Oδ−";
        if (this.kind === "hydrogen") return this.right === "HF" ? "Hδ+ ⋯ Fδ−" : "Hδ+ ⋯ Oδ−";
        if (this.kind === "dipole") return this.right === "HCl" ? "Hδ+ ⋯ Clδ−" : "Hδ+ ⋯ Brδ−";
        return this.kind === "induced" ? "Permanente ⋯ inducido" : "Instantáneo ⋯ inducido";
    }
}

export const examples = forces.map(({kind}) => cases[kind].pairs.map(pair => new ForcePair(kind, pair)));

const checks = [
    ["hydrogen", "¿Qué atracción se forma entre el H de un grupo N–H y el par libre de otro N en el amoníaco?", "NH₃ · NH₃"],
    ["dispersion", "¿Qué fuerza comparten todas las moléculas, incluso las que forman puentes de hidrógeno?", "Todas las moléculas"],
    ["dipole", "¿Qué atracción explica la orientación de dos moléculas polares sin H unido a O, N o F?", "Dos polos permanentes"],
    ["induced", "¿Cómo se llama la atracción cuando el dipolo permanente del agua polariza un átomo de argón?", "H₂O · Ar"],
    ["hydration", "¿Qué interacción orienta el oxígeno del agua hacia un catión al disolver una sal?", "Disolución de una sal"],
] as const;

export class ForceQuestions {
    static draw(deck: QuestionDeck) {
        const choices = forces.map(force => force.label);
        const variant = deck.draw("format", ["pair", "pair", "mechanism", "orientation"]);
        if (variant === "mechanism") {
            const [kind, prompt, formula] = deck.draw("mechanism", checks);
            return { formula, prompt, choices, details: "", expected: interactionStyles[kind].label, explanation: cases[kind].rule };
        }
        if (variant === "orientation") {
            const ion = deck.draw("ions", ["Na⁺", "Cl⁻"] as const);
            const ends = ["El oxígeno (δ−)", "Los hidrógenos (δ+)"];
            return { formula: ion + " · H₂O", prompt: "¿Qué parte del agua se orienta hacia " + ion + "?",
                choices: ends, details: "El agua es polar.", expected: ends[ion === "Na⁺" ? 0 : 1], explanation: cases.hydration.rule };
        }
        const kind = deck.draw("forces", interactionKinds);
        const pair = new ForcePair(kind, deck.draw(kind, cases[kind].pairs));
        return { formula: pair.formula, pair, choices, prompt: "¿Qué interacción específica destaca en esta pareja?",
            details: cases[kind].hint, expected: pair.style.label, explanation: pair.rule };
    }
}
