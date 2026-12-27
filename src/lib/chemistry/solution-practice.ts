import { shuffle } from "#lib/campaign/deck.js";
import { formatDecimal as fmt, formatQuantity, superscripts } from "./format.js";
import type { ChemistryQuestion } from "./trials.js";

function choice(expected: string, options: readonly string[]) {
    const choices = shuffle(options);
    return { choices, answer: choices.indexOf(expected) + 1 };
}

const systems = ["Solución", "Coloide", "Suspensión"] as const;
const observations = [
    ["Agua con sal disuelta", 0], ["Agua con azúcar disuelta", 0],
    ["Leche homogeneizada", 1], ["Emulsión estable de aceite en agua", 1],
    ["Arena agitada en agua", 2], ["Tiza en polvo agitada en agua", 2],
] as const;

const reagents = [
    { name: "HCl", factor: 1, equation: "HCl + NaOH → NaCl + H₂O" },
    { name: "H₂SO₄", factor: 2, equation: "H₂SO₄ + 2 NaOH → Na₂SO₄ + 2 H₂O" },
    { name: "H₃PO₄", factor: 3, equation: "H₃PO₄ + 3 NaOH → Na₃PO₄ + 3 H₂O" },
    { name: "NaOH", factor: 1, equation: "NaOH + HCl → NaCl + H₂O" },
    { name: "Ba(OH)₂", factor: 2, equation: "Ba(OH)₂ + 2 HCl → BaCl₂ + 2 H₂O" },
    { name: "H₃PO₄", factor: 1, equation: "H₃PO₄ + NaOH → NaH₂PO₄ + H₂O" },
] as const;

const inWater = [
    ["HCl", "HCl + H₂O → H₃O⁺ + Cl⁻", "Ácido fuerte"],
    ["HNO₃", "HNO₃ + H₂O → H₃O⁺ + NO₃⁻", "Ácido fuerte"],
    ["HF", "HF + H₂O ⇌ H₃O⁺ + F⁻", "Ácido débil"],
    ["CH₃COOH", "CH₃COOH + H₂O ⇌ H₃O⁺ + CH₃COO⁻", "Ácido débil"],
    ["NaOH", "NaOH(s) → Na⁺(ac) + OH⁻(ac)", "Base fuerte"],
    ["KOH", "KOH(s) → K⁺(ac) + OH⁻(ac)", "Base fuerte"],
    ["NH₃", "NH₃ + H₂O ⇌ NH₄⁺ + OH⁻", "Base débil"],
    ["CH₃NH₂", "CH₃NH₂ + H₂O ⇌ CH₃NH₃⁺ + OH⁻", "Base débil"],
] as const;

export class SolutionPractice {
    static mixtures(): ChemistryQuestion[] {
        const tasks: ChemistryQuestion[] = observations.map(([sample, index]) => ({
            variant: "sistema", ticket: sample, formula: sample, dispersion: index,
            prompt: "¿Qué sistema observas después de dejarlo reposar?",
            measurements: [["Haz de luz", index === 0 ? "Trayecto invisible" : "Se dispersa"],
                ["Sedimento", index === 2 ? "Sí" : "No"]],
            ...choice(systems[index], systems),
            solution: [
                "El soluto está disperso a escala molecular o iónica y no sedimenta.",
                "Las partículas dispersan la luz y permanecen repartidas durante la observación.",
                "Las partículas grandes sedimentan y se pueden separar por filtración.",
            ][index],
        }));
        for (const [solute, solvent, amount] of [["Azúcar", "Agua", 8], ["Sal", "Agua", 5], ["Etanol", "Agua", 12], ["Yodo", "Etanol", 2]] as const) {
            for (const askSolute of [true, false]) {
                tasks.push({
                    variant: "componentes", ticket: (askSolute ? "Soluto" : "Disolvente") + " · " + amount + " g",
                    prompt: askSolute ? "¿Cuál es el soluto?" : "¿Qué sustancia actúa como disolvente?",
                    formula: "Se obtiene una sola fase líquida.",
                    measurements: shuffle([[solute, amount + " g"], [solvent, "100 g"]] as const),
                    ...choice(askSolute ? solute : solvent, [solute, solvent]),
                    hint: "En estas muestras, el componente líquido mayoritario disuelve al minoritario.",
                    solution: `${solute} es el soluto. ${solvent} es el disolvente.`,
                });
            }
        }
        for (const [limit, water, mass] of [[30, 200, 70], [40, 50, 20], [24, 150, 30], [16, 250, 48], [20, 75, 18], [12, 200, 19]]) {
            const capacity = limit * water / 100;
            const remaining = Math.max(0, mass - capacity);
            const measurements = [["Solubilidad", limit + " g por 100 g de agua"], ["Agua", water + " g"], ["Sólido añadido", mass + " g"]] as const;
            const common = {
                variant: "solubilidad", measurements, formula: "En equilibrio a 20 °C",
                hint: "Multiplica la solubilidad por la masa de agua y divide entre 100. Compara ese máximo con la masa añadida.",
                solution: `Se disuelven hasta ${limit} × ${water} ÷ 100 = ${capacity} g. Quedan ${remaining} g de sólido sin disolver.`,
            };
            tasks.push({ ...common, ticket: "Saturación · " + water + " g", prompt: "¿Cómo queda la muestra?",
                ...choice(mass < capacity ? "Insaturada" : remaining ? "Saturada con sólido" : "Justo saturada",
                    ["Insaturada", "Justo saturada", "Saturada con sólido"]) });
            tasks.push({ ...common, ticket: "Masa · " + mass + " g", prompt: "¿Cuántos gramos quedan sin disolver?", answer: remaining });
        }
        return tasks;
    }

    static percentages(): ChemistryQuestion[] {
        const tasks: ChemistryQuestion[] = [];
        for (const [type, substance, numerator, denominator] of [
            ["m/m", "Azúcar", "g", "g"], ["m/v", "Glucosa", "g", "mL"], ["v/v", "Etanol", "mL", "mL"],
        ]) {
            for (const [total, percent] of [[100, 6], [250, 8], [200, 12], [500, 4], [150, 10]]) {
                const part = total * percent / 100;
                const formula = `${substance} en agua · % ${type}`;
                const final = ["Solución final", total + " " + denominator] as const;
                const sum = type === "m/m" && total !== 100;
                tasks.push({
                    variant: type, formula, ticket: type + " · " + part + " " + numerator, prompt: "¿Cuál es la concentración porcentual?",
                    measurements: [["Soluto", part + " " + numerator], sum ? ["Agua", total - part + " g"] : final],
                    answer: percent, label: "Concentración (% " + type + ")", unit: "% " + type,
                    hint: sum ? "Suma las masas del soluto y del agua antes de calcular el porcentaje en masa." : undefined,
                    solution: (sum ? `Masa total = ${part} + ${total - part} = ${total} g. ` : "") + `${part} ÷ ${total} × 100 = ${percent} % ${type}.`,
                }, {
                    variant: type, formula, ticket: type + " · " + percent + " %", prompt: "¿Cuánto soluto necesitas para preparar la solución?",
                    measurements: [["Concentración", percent + " % " + type], final],
                    answer: part, label: "Soluto (" + numerator + ")", unit: numerator,
                    hint: "Multiplica la cantidad final de solución por el porcentaje y divide entre 100.",
                    solution: `${percent} × ${total} ÷ 100 = ${part} ${numerator} de soluto.`,
                });
            }
        }
        return tasks;
    }

    static equivalents(): ChemistryQuestion[] {
        const tasks: ChemistryQuestion[] = [];
        for (const { name, equation, factor } of reagents) {
            for (const [moles, volume] of [[0.025, 250], [0.1, 500], [0.03, 200]]) {
                const eq = moles * factor;
                const normality = eq * 1000 / volume;
                const amount = [name, fmt(moles) + " mol"] as const;
                const why = `Cada mol de ${name} aporta ${factor} eq en esta reacción. ${fmt(moles)} × ${factor} = ${fmt(eq)} eq.`;
                tasks.push({
                    variant: "eq", ticket: name + " · " + fmt(moles) + " mol", formula: equation, prompt: `¿Cuántos equivalentes de ${name} reaccionan?`,
                    measurements: [amount], label: "Equivalentes (eq)", answer: eq, unit: "eq", solution: why,
                }, {
                    variant: "normalidad", ticket: name + " · " + volume + " mL", formula: equation,
                    prompt: `¿Cuál es la normalidad de la solución de ${name} para esta reacción?`,
                    measurements: [amount, ["Solución", volume + " mL"]], answer: normality,
                    solution: why + ` N = ${fmt(eq)} ÷ ${fmt(volume / 1000)} = ${fmt(normality)} eq/L.`,
                });
            }
        }
        return tasks;
    }

    static ions(): ChemistryQuestion[] {
        const tasks: ChemistryQuestion[] = [];
        for (const [name, formula, kind] of inWater) {
            const base = kind.startsWith("Base");
            const weak = kind.endsWith("débil");
            const ionic = base && !weak;
            const ion = base ? "OH⁻" : "H₃O⁺";
            tasks.push({
                variant: "fuerza", formula, ticket: name + " · Fuerza", prompt: "¿Cómo se comporta el soluto en agua diluida?",
                ...choice(kind, ["Ácido fuerte", "Ácido débil", "Base fuerte", "Base débil"]),
                hint: "Busca H₃O⁺ u OH⁻. La doble flecha indica una transformación parcial en estos ejemplos.",
                solution: `${name} aumenta la concentración de ${ion}. La transformación es ${weak ? "parcial" : "prácticamente completa"}.`,
            }, {
                variant: "proceso", formula, ticket: name + " · Proceso", prompt: "¿Cómo aparecen los iones en esta muestra?",
                ...choice(ionic ? "Disociación" : "Ionización", ["Disociación", "Ionización"]),
                hint: "Distingue una red de iones que se separan de una molécula que reacciona con agua y forma iones.",
                solution: ionic ? "El sólido iónico libera los iones que ya formaban su red." : "Las moléculas neutras reaccionan con el agua y forman iones.",
            });
            if (!base || ionic) tasks.push({
                variant: "Arrhenius", formula: name + " en agua", ticket: name + " · Arrhenius",
                prompt: "Según Arrhenius, ¿qué ion aumenta al añadir el soluto al agua pura?",
                ...choice(ion, ["H₃O⁺", "OH⁻"]),
                hint: "Un ácido aumenta la concentración de hidronio y una base aumenta la de hidróxido.",
                solution: formula,
            });
        }
        return tasks;
    }

    static water(): ChemistryQuestion[] {
        const tasks: ChemistryQuestion[] = [];
        const formula = "2 H₂O ⇌ H₃O⁺ + OH⁻ · 25 °C";
        for (const concentration of [0.01, 0.005, 0.003, 0.0001, 0.0002, 2e-5, 5e-6, 1e-7]) {
            const poh = -Math.log10(concentration);
            const value = formatQuantity(concentration);
            for (const askPH of [true, false]) {
                const answer = askPH ? 14 - poh : poh;
                tasks.push({
                    variant: askPH ? "pH" : "pOH", ticket: (askPH ? "pH" : "pOH") + " · " + value, formula,
                    prompt: askPH ? "¿Cuál es el pH de la solución?" : "¿Cuál es el pOH de la solución?",
                    measurements: [["Concentración de OH⁻", value + " mol/L"]], label: askPH ? "pH" : "pOH",
                    answer, roundedAnswer: Math.round(answer * 100) / 100,
                    solution: `pOH ≈ −log₁₀(${value}) ≈ ${fmt(Math.round(poh * 100) / 100)}.` + (askPH ? ` pH ≈ 14 − pOH ≈ ${fmt(Math.round(answer * 100) / 100)}.` : ""),
                });
            }
        }
        for (const ph of [2, 4, 5, 7, 9, 11, 12]) {
            const hydrogen = "10" + power(-ph);
            const hydroxide = "10" + power(ph - 14);
            const hint = "A 25 °C, Kw ≈ [H₃O⁺][OH⁻] ≈ 10⁻¹⁴. En agua pura ambas concentraciones son iguales.";
            tasks.push({
                variant: "conversión", formula, ticket: "pH " + ph, prompt: "¿Qué pOH corresponde a este pH?",
                measurements: [["pH", String(ph)]], label: "pOH", answer: 14 - ph,
                hint: "A 25 °C, pH + pOH ≈ 14.",
                solution: `pOH ≈ 14 − ${ph} = ${14 - ph}.`,
            }, {
                variant: "Kw", formula, hint, ticket: "Kw · " + hydrogen, prompt: "¿Cuál es la concentración de OH⁻ en mol/L?",
                measurements: [["H₃O⁺", hydrogen + " mol/L"]],
                ...choice(hydroxide, [hydroxide, "10" + power(ph - 15), "10" + power(ph - 13)]),
                solution: `[OH⁻] ≈ 10⁻¹⁴ ÷ ${hydrogen} = ${hydroxide} mol/L.`,
            });
        }
        tasks.push({
            variant: "Kw", formula, ticket: "Agua pura", prompt: "En agua pura, ¿cuánto vale la concentración de cada ion en mol/L?",
            ...choice("10⁻⁷", ["10⁻⁷", "10⁻¹⁴", "0"]), hint: "Cada molécula que dona un protón produce un ion de cada tipo.",
            solution: "[H₃O⁺] = [OH⁻] ≈ √Kw ≈ 10⁻⁷ mol/L.",
        });
        return tasks;
    }
}

function power(exponent: number) {
    return "⁻" + String(-exponent).replace(/\d/g, d => superscripts[Number(d)]);
}
