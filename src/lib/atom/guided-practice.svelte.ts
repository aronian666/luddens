import { OrderLine } from "#lib/campaign/orders.svelte.js";
import { nearbyIsotopeMasses } from "./isotope-status.js";
import { periodicCatalog, periodicRows, periodicPositionLabel } from "./elements.js";
import { QuestionDeck } from "#lib/campaign/deck.js";
import { baseOrderPoints, orderMultiplier } from "#lib/campaign/scoring.js";
import { Atom, neutralCatalog, type Particle } from "./atom.js";
import type { TopicId } from "./atomic-unit.svelte.js";
import { atomMatchRules } from "./match-atoms.js";
import { AtomMatchRound, type AtomMatchQuestion } from "./matching.svelte.js";
import { QuantumQuestion } from "./quantum-question.svelte.js";
import { Configuration } from "./configuration.js";
import { kernelCores, roundSeconds, starScores } from "./rounds.js";

const limits = { protons: [5, 8], neutrons: [5, 10], electrons: [5, 8] } as const;

const buildTargets = periodicCatalog.slice(limits.protons[0] - 1, limits.protons[1]).flatMap((element) =>
    nearbyIsotopeMasses(element, 10).flatMap((mass) => {
        const n = mass - element.protons;
        return n >= limits.neutrons[0] && n <= limits.neutrons[1]
            ? [new Atom(element.protons, n, element.protons)]
            : [];
    }),
);

type BuildQuestion = Readonly<{ target: Atom }>;

// The two detached rows are displayed after period 7, but the deck is indexed by Z.
export const tableCells = periodicRows
    .flatMap((row, r) =>
        row.atoms.flatMap((atom, column) =>
            atom
                ? [
                      {
                          atom,
                          row: r,
                          column,
                          location: periodicPositionLabel(row, column),
                      },
                  ]
                : [],
        ),
    )
    .sort((a, b) => a.atom.protons - b.atom.protons);

type LocationQuestion = {
    cell: (typeof tableCells)[number];
    prompt: "number" | "position" | "configuration" | "kernel";
};
type Question = QuantumQuestion | LocationQuestion | BuildQuestion | AtomMatchQuestion;
type Feedback = Readonly<{ index?: number; points: number; explanation: string }>;

export class GuidedPracticeRound {
    readonly starScores = starScores;
    readonly line: OrderLine<AtomicOrder>;
    #advanceAt = 0;

    #score = $state(0);
    #streak = $state(0);
    #feedback = $state.raw<Feedback>();

    constructor(topic: TopicId, draws = new QuestionDeck()) {
        const seconds = roundSeconds[topic];
        this.line = new OrderLine(
            () => new AtomicOrder(topic, draws),
            (order) => order.label,
            seconds,
        );
    }
    get question() {
        return this.line.active.task.question;
    }
    get atom() {
        return this.line.active.task.atom;
    }
    get feedback() {
        return this.#feedback;
    }
    get seconds() {
        return this.line.seconds;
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
    get stars() {
        return starScores.filter((target) => this.score >= target).length;
    }
    get finished() {
        return this.line.finished;
    }

    update(now = performance.now()) {
        if (this.finished) return;
        this.line.tick(now);
        if (this.seconds && this.feedback && now >= this.#advanceAt) {
            this.line.replace();
            this.#feedback = undefined;
        }
    }

    canChange(kind: Particle, delta: -1 | 1) {
        if (!this.atom || this.finished || this.feedback) return false;
        const [min, max] = limits[kind];
        const count = this.atom[kind] + delta;
        return count >= min && count <= max;
    }

    change(question: BuildQuestion, kind: Particle, delta: -1 | 1) {
        this.update();
        if (question !== this.question || !this.atom || !this.canChange(kind, delta)) return;
        const next = this.atom.withParticleCount(kind, this.atom[kind] + delta);
        if (typeof next !== "string") this.line.active.task.atom = next;
    }

    get entry() {
        return this.line.active.task.entry;
    }
    get canUndo() {
        return this.line.active.task.history.length > 0;
    }

    editKernel(question: LocationQuestion, choice: number | string) {
        this.update();
        if (question !== this.question || question.prompt !== "kernel" || this.finished || this.feedback) return;
        if (choice === "undo") {
            if (!this.canUndo) return;
            this.line.active.task.entry = this.line.active.task.history.at(-1)!;
            this.line.active.task.history = this.line.active.task.history.slice(0, -1);
            return;
        }
        let next: Configuration;
        if (typeof choice === "number") {
            if (this.entry.core !== undefined || (choice !== 0 && !kernelCores.some((g) => g.protons === choice)))
                return;
            next = new Configuration(choice === 0 ? null : neutralCatalog[choice - 1]);
        } else next = this.entry.choose(choice);
        if (next === this.entry) return;
        this.line.active.task.history = [...this.line.active.task.history, this.entry];
        this.line.active.task.entry = next;
    }

    answer(question: Question, index?: number) {
        const now = performance.now();
        this.update(now);
        if (this.finished || this.feedback || question !== this.question) return;

        let correct: boolean;
        let explanation: string;
        if (question instanceof QuantumQuestion) {
            if (index !== undefined || !question.complete) return;
            correct = question.correct;
            explanation = question.explanation;
        } else if ("cell" in question && question.prompt === "kernel") {
            if (index !== undefined || !this.entry.complete) return;
            const z = question.cell.atom.protons;
            const core = kernelCores.findLast((gas) => gas.protons <= z);
            const target = neutralCatalog[z - 1];
            correct = this.entry.core?.protons === core?.protons && this.entry.matches(target);
            const rest = target.configuration.split(" ").slice(core?.configuration.split(" ").length ?? 0);
            explanation = [core ? `[${core.symbol}]` : "", ...rest].join(" ").trim() + ` · ${z} electrones.`;
        } else if ("cell" in question) {
            if (!index || !Number.isInteger(index) || !tableCells[index - 1]) return;
            const { atom, location } = question.cell;
            correct = index === atom.protons;
            if (question.prompt === "configuration") {
                const rows = neutralCatalog[atom.protons - 1].iguanoConfiguration;
                const sum = rows.map((row) => row.reduce((total, term) => total + term.electrons, 0)).join(" + ");
                explanation = `${atom.name} (${atom.symbol}) · Z = ${atom.protons}. Por filas, ${sum} = ${atom.protons} electrones.`;
            } else {
                explanation = `${atom.name} (${atom.symbol}) · Z = ${atom.protons} · ${location}.`;
            }
        } else if ("target" in question) {
            if (index !== undefined || !this.atom) return;
            const { protons: z, mass: a, neutrons: n } = question.target;
            const corrections: string[] = [];
            if (this.atom.protons !== z) corrections.push(`Z = ${z}: ${z} protones`);
            if (this.atom.neutrons !== n) corrections.push(`${a} − ${z} = ${n} neutrones`);
            if (this.atom.electrons !== z) corrections.push(`Carga 0: ${z} electrones`);
            correct = corrections.length === 0;
            explanation = correct ? `A = ${z} + ${n} = ${a}. Carga 0.` : corrections.join(" · ");
        } else {
            if (index === undefined) return;
            const result = this.line.active.task.matches?.answer(question, index);
            if (result === undefined) return;
            correct = result;
            const partner = question.options[question.correctIndex];
            const charge = partner.charge ? ` (carga ${partner.chargeLabel})` : "";
            explanation = `${partner.name}-${partner.mass}${charge}. ${atomMatchRules[question.kind].explanation}`;
        }

        this.#streak = correct ? this.streak + 1 : 0;
        const points = correct ? baseOrderPoints * this.multiplier : 0;
        this.#score += points;
        this.#feedback = { index, points, explanation };
        this.#advanceAt =
            now +
            (question instanceof QuantumQuestion ||
            ("cell" in question &&
                (question.prompt === "kernel" ||
                    (question.prompt === "configuration" && question.cell.atom.protons > 18)))
                ? correct
                    ? 1800
                    : 3500
                : correct
                  ? 1200
                  : 2500);
        if (correct) return this.score;
    }
}

class AtomicOrder {
    readonly question: Question;
    readonly matches?: AtomMatchRound;
    readonly label: string;
    atom = $state.raw<Atom>();
    entry = $state.raw(new Configuration());
    history = $state.raw<readonly Configuration[]>([]);

    constructor(topic: TopicId, draws: QuestionDeck) {
        if (topic === "variantes") {
            this.matches = new AtomMatchRound(20, draws);
            this.question = this.matches.question;
            this.label = this.question.reference.symbol + " · " + this.question.kind;
        } else if (topic === "cuanticos") {
            this.question = new QuantumQuestion(draws.draw("elements", neutralCatalog));
            this.label = this.question.electron.subshell + " · " + this.question.count + " e⁻";
        } else if (topic === "configuracion" || topic === "tabla" || topic === "kernel") {
            const cell = draws.draw("elements", tableCells);
            const prompt =
                topic === "kernel"
                    ? "kernel"
                    : topic === "configuracion"
                      ? "configuration"
                      : Math.random() < 0.5
                        ? "number"
                        : "position";
            this.question = { cell, prompt };
            this.label =
                prompt === "kernel"
                    ? cell.atom.symbol
                    : prompt === "position"
                      ? cell.location
                      : prompt === "number"
                        ? "Z = " + cell.atom.protons
                        : "Configuración";
        } else {
            const target = draws.draw("isotopes", buildTargets);
            this.question = { target };
            this.label = target.symbol + "-" + target.mass;
            const start = (kind: Particle) => {
                const [min, max] = limits[kind];
                return min + Math.floor(Math.random() * (max - min + 1));
            };
            const p = start("protons"),
                n = start("neutrons");
            let e = start("electrons");
            if (p === target.protons && n === target.neutrons && e === p) e += e === limits.electrons[1] ? -1 : 1;
            this.atom = new Atom(p, n, e);
        }
    }
}
