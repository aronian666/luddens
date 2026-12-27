import { OrderLine } from "#lib/campaign/orders.svelte.js";
import { plainSubscripts } from "#lib/chemistry/format.js";
import { shuffle } from "#lib/campaign/deck.js";
import { baseOrderPoints, orderMultiplier } from "#lib/campaign/scoring.js";
import {
    assignments,
    thresholds,
    modules,
    families,
    systems,
    examSystems,
    comparisons,
    formula,
    type Pair,
    type Family,
} from "./curriculum.js";
import type { WrittenTopic } from "./unit.svelte.js";

type Skill = Family | (typeof systems)[number];
export type Review = Readonly<{ skill: Skill; index: number; reverse: boolean }>;
const skills: readonly Skill[] = [...families, ...systems];
const numeric = (skill: Skill) => skill === "valencia" || skill === "reglas";
const reversibleSkill = (skill: Skill) => !numeric(skill) && skill !== "radicales";
const isFamily = (skill: Skill): skill is Family => Object.hasOwn(modules, skill);
function bank(skill: Skill): readonly Pair[] {
    return isFamily(skill) ? modules[skill].exam : examSystems[systems.indexOf(skill)];
}
export function validReview(value: unknown): value is Review {
    if (!value || typeof value !== "object") return false;
    const r = value as Review;
    return (
        skills.includes(r.skill) &&
        Number.isInteger(r.index) &&
        r.index >= 0 &&
        r.index < bank(r.skill).length &&
        typeof r.reverse === "boolean"
    );
}

function normalizeName(value: string) {
    return value
        .toLowerCase()
        .normalize("NFD")
        .replace(/\p{M}/gu, "")
        .trim()
        .replace(/\s*\(\s*([ivx]+)\s*\)/g, "($1)")
        .replace(/[-\s]+/g, " ")
        .replace(/hidrato$/, "hidratado")
        .replace(/^(ion|anion|cation) /, "");
}
function normalizeFormula(value: string) {
    return plainSubscripts(value)
        .replace(/\s/g, "")
        .replace(/[.*×]/g, "·")
        .replace(/\(aq\)$/, "(ac)")
        .replace(/\(OH\)$/, "OH")
        .replace(/(Cl|Br)OH$/, "OH$1");
}
export class WrittenQuestion {
    readonly source: string;
    readonly answer: string;
    readonly prompt: string;
    readonly reason: string;
    readonly label: string;
    readonly numeric: boolean;
    readonly alternatives: readonly string[];
    constructor(
        readonly skill: Skill,
        pair: Pair,
        readonly reverse: boolean,
        readonly review?: Review,
        readonly classification?: string,
    ) {
        const [raw, name, ...aliases] = pair;
        const item = isFamily(skill) ? modules[skill] : undefined;
        const system = item ? item.system : skill;
        this.label = item?.title ?? skill;
        this.source = reverse ? name : formula(raw);
        this.answer = reverse ? formula(raw) : name;
        this.numeric = numeric(skill);
        this.prompt = classification ?? (this.numeric
            ? "Escribe el valor"
            : skill === "radicales"
              ? "Nombra el ion"
              : reverse
                ? "Escribe la fórmula"
                : system
                  ? "Escribe el nombre · " + system
                  : "Escribe el nombre");
        this.reason =
            assignments[raw] ?? item?.rule ??
            (skill === "Stock"
                ? "El romano indica el número de oxidación del metal."
                : skill === "Tradicional"
                  ? "El estado menor usa -oso y el mayor usa -ico."
                  : "Los prefijos indican cuántos átomos hay de cada elemento.");
        this.alternatives = [name, ...aliases];
        if (skill === "dobles") {
            const [salt, metals] = name.split(" doble de ");
            const other = metals.split(" y ").reverse().join(" y ");
            this.alternatives = [name, salt + " doble de " + other, salt + " de " + metals, salt + " de " + other];
        }
    }
    explain(value: string) {
        if (
            this.numeric &&
            Math.abs(Number(value.replace("−", "-"))) === Math.abs(Number(this.answer.replace("−", "-")))
        )
            return "Revisa el signo. La valencia cuenta enlaces y el número de oxidación puede ser negativo.";
        if (this.reverse) {
            const given = normalizeFormula(value);
            const expected = normalizeFormula(this.answer);
            if (given.toLowerCase() === expected.toLowerCase())
                return "Revisa las mayúsculas. Solo la primera letra de cada símbolo es mayúscula.";
            if (expected.includes("·") && !given.includes("·"))
                return "Separa la sal del agua con un punto y escribe la cantidad de moléculas de agua antes de H₂O.";
            if (expected.includes("(") && !given.includes("("))
                return this.skill === "hidracidos"
                    ? "Indica (ac) para la disolución o (g) para el gas."
                    : "Usa paréntesis para que el subíndice se aplique al grupo entero.";
            if (given.replace(/\d/g, "") === expected.replace(/\d/g, ""))
                return "Los símbolos coinciden. Revisa las cantidades de cada elemento o grupo.";
        } else if (/\([IV]+\)/.test(this.answer) && !/\([ivx]+\)/i.test(value)) {
            return "Falta el número de oxidación del metal en números romanos entre paréntesis.";
        }
        return this.reason;
    }
    accepts(value: string) {
        if (this.numeric) {
            const n = value.trim().replace("−", "-");
            return /^[+-]?\d+$/.test(n) && Number(n) === Number(this.answer.replace("−", "-"));
        }
        if (this.reverse) return normalizeFormula(value) === normalizeFormula(this.answer);
        return this.alternatives.some((name) => normalizeName(name) === normalizeName(value));
    }
}
function examQuestion(r: Review) {
    return new WrittenQuestion(r.skill, bank(r.skill)[r.index], r.reverse, r);
}
function exam(attempt: number) {
    const directions = shuffle(Array.from({ length: 15 }, (_, i) => i < 7));
    return shuffle(
        // Alternate the single numeric slot while keeping the 17-order grading scale.
        skills.filter((s) => s !== (attempt % 2 ? "valencia" : "reglas")).map((skill, i) =>
            examQuestion({
                skill,
                index: (attempt + i) % bank(skill).length,
                reverse: reversibleSkill(skill) ? directions.pop()! : false,
            }),
        ),
    );
}
function practice(topic: Exclude<WrittenTopic, "examen">) {
    if (topic === "sistemas")
        return shuffle(comparisons)
            .slice(0, 3)
            .flatMap((c) => systems.map((skill, i) => new WrittenQuestion(skill, [c.formula, c.names[i]], false)));
    const list = topic === "mixto" ? shuffle(families).slice(0, 10) : [topic];
    const reversible = list.filter(reversibleSkill);
    const formulaTasks = new Set<Family>(shuffle(reversible).slice(0, 5));
    const questions = list.flatMap((skill) => {
        const examples = shuffle(modules[skill].examples);
        const twoWays = reversibleSkill(skill);
        const size = topic === "mixto" ? 1 : 10;
        return Array.from(
            { length: size },
            (_, i) =>
                new WrittenQuestion(
                    skill,
                    examples[i % examples.length],
                    twoWays && (topic === "mixto" ? formulaTasks.has(skill) : i >= 5),
                ),
        );
    });
    if (topic === "oxidos") {
        const prompt = "¿Óxido metálico o no metálico?";
        for (const [raw, kind] of [["CaO", "metálico"], ["Al2O3", "metálico"], ["CO2", "no metálico"], ["SO3", "no metálico"]])
            questions.push(new WrittenQuestion(topic, [raw, kind, "óxido " + kind], false, undefined, prompt));
    }
    return questions;
}

type Result = Readonly<{
    question: WrittenQuestion;
    response: string;
    correct: boolean;
    points: number;
    multiplier: number;
}>;

function grade(answers: readonly Result[]) {
    const hits = answers.filter((r) => r.correct);
    const formulas = hits.filter((r) => r.question.reverse).length;
    const names = hits.filter((r) => !r.question.reverse && !r.question.numeric).length;
    return {
        hits: hits.length,
        formulas,
        names,
        passed: answers.length === 17 && hits.length >= 14 && formulas >= 5 && names >= 7,
    };
}

export class WrittenRound {
    readonly line?: OrderLine<WrittenQuestion>;
    readonly starScores = thresholds;
    readonly #review: readonly WrittenQuestion[];
    #results = $state.raw<readonly Result[]>([]);
    #feedback = $state.raw<Result>();
    #streak = $state(0);
    #score = $state(0);
    #answer = $state("");
    #reviewIndex = $state(0);

    constructor(
        readonly topic: WrittenTopic | "repaso",
        attempt: number,
        review: readonly Review[],
    ) {
        this.#review = topic === "repaso" ? review.map(examQuestion) : [];
        if (topic === "repaso") return;
        let backlog: WrittenQuestion[] = [];
        this.line = new OrderLine(
            () => {
                if (!backlog.length) backlog = topic === "examen" ? exam(attempt++) : shuffle(practice(topic));
                return backlog.pop()!;
            },
            (q) => (topic === "sistemas" ? q.source + " · " + q.skill : q.source),
            topic === "examen" ? 360 : 180,
            topic === "examen" ? 0 : 60,
            () => (this.#streak = 0),
        );
    }
    get current() {
        return this.line?.active.task ?? this.#review[this.#reviewIndex];
    }
    get index() {
        return this.line ? this.#results.length : this.#reviewIndex;
    }
    get total() {
        return this.line ? this.#results.length : this.#review.length;
    }
    get finished() {
        return this.line?.finished ?? this.#reviewIndex >= this.#review.length;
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
    get answer() {
        return this.line?.active.text ?? this.#answer;
    }
    set answer(value: string) {
        if (this.feedback || this.finished) return;
        if (this.line) this.line.active.text = value;
        else this.#answer = value;
    }
    get feedback() {
        return this.#feedback;
    }
    get last() {
        return this.#results.at(-1);
    }
    get hits() {
        return this.#results.filter((r) => r.correct).length;
    }
    get mistakes() {
        return this.#results.filter((r) => !r.correct);
    }
    get pending() {
        const errors = new Map<string, Review>();
        for (const result of this.#results) {
            const item = result.question.review;
            if (!item) continue;
            const key = JSON.stringify(item);
            if (result.correct) errors.delete(key);
            else errors.set(key, item);
        }
        return [...errors.values()];
    }
    get best() {
        let best = grade([]);
        for (let i = 0; i + 17 <= this.total; i += 17) {
            const block = grade(this.#results.slice(i, i + 17));
            if (block.passed !== best.passed ? block.passed : block.hits > best.hits) best = block;
        }
        return best;
    }
    get ready() {
        return !this.finished && !this.feedback && this.answer.trim().length > 0;
    }
    submit() {
        if (!this.ready) return false;
        const question = this.current;
        const correct = question.accepts(this.answer);
        if (this.line && !this.line.accept(this.line.active.id, correct ? 1100 : 3500)) return false;
        this.#streak = correct ? this.streak + 1 : 0;
        const points = correct ? baseOrderPoints * this.multiplier : 0;
        const result = { question, response: this.answer, correct, points, multiplier: this.multiplier };
        this.#results = [...this.#results, result];
        this.#score += points;
        if (this.topic === "examen") this.line!.replace();
        else this.#feedback = result;
        return true;
    }
    tick() {
        this.line?.tick();
        if (this.line && !this.line.locked) this.#feedback = undefined;
    }
    advanceReview() {
        if (this.line || !this.feedback) return;
        this.#reviewIndex++;
        this.#answer = "";
        this.#feedback = undefined;
    }
}
