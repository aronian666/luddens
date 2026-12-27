import { OrderLine } from './orders.svelte.js';
import { shuffle } from './deck.js';
import { baseOrderPoints, orderMultiplier } from '#lib/campaign/scoring.js';
import { readDecimal } from '#lib/chemistry/format.js';

const starScores = [400, 800, 1400] as const;

type Feedback = Readonly<{ correct: boolean; points: number }>;
type Submission = 'accepted' | 'invalid' | 'ignored';

export type NumericQuestion = Readonly<{
    // In a selection task the answer is the one-based position of the correct option.
    choices?: readonly string[];
    ticket?: string;
    variant?: string;
    prompt?: string;
    label?: string;
    unit?: string;
    answer: number; roundedAnswer?: number; formula?: string; measurements?: readonly (readonly [string,string])[] }>;

export class NumericRound<Question extends NumericQuestion> {
	readonly starScores = starScores;
	readonly maxStars = starScores.length;

	#index = $state(0);
	#score = $state(0);
	#streak = $state(0);
	#bestStreak = $state(0);
	#correct = $state(0);
	#feedback = $state.raw<Feedback>();
	readonly line: OrderLine<Question>;

	constructor(
		makeQuestions: () => readonly Question[],
		private readonly recordStars: (stars: number) => void,
		private readonly extraFeedbackTime: (question: Question) => number
	) {
        const label = (q: Question) => q.ticket ?? q.measurements?.slice(0,2).map(m => m[1]).join(" · ") ?? q.formula ?? "Cálculo";
        let backlog: Question[] = [];
        const recent: Question[] = [];
        this.line = new OrderLine(() => {
            if (!backlog.length) backlog = shuffle(makeQuestions());
            // Rotate exercise types as long as the remaining deck allows it.
            const fresh = (q: Question) => !recent.some(previous => label(previous) === label(q));
            let i = backlog.findIndex(q => fresh(q) && (!q.variant || !recent.some(p => p.variant === q.variant)));
            if (i < 0) i = backlog.findIndex(q => fresh(q) && q.variant !== recent.at(-1)?.variant);
            if (i < 0) i = backlog.findIndex(fresh);
            const [question] = backlog.splice(Math.max(0, i), 1);
            recent.push(question);
            if (recent.length > 2) recent.shift();
            return question;
        }, label,
        240, 75, () => this.#streak = 0);
    }

    get running() { return !this.line.finished; }
    get question(): Question | undefined { return this.running ? this.line.active.task : undefined; }
    get answeredCount() { return this.#index; }
	get feedback() { return this.#feedback; }
	get score() { return this.#score; }
	get streak() { return this.#streak; }
	get bestStreak() { return this.#bestStreak; }
	get correct() { return this.#correct; }
	get multiplier() { return orderMultiplier(this.#streak); }
	get stars() { return this.starScores.filter(threshold => this.#score >= threshold).length; }

	choose(question: Question, position: number) {
		if (!this.line.locked && question === this.question && question.choices?.[position - 1])
			this.line.active.text = String(position);
	}

	submit(question: Question, answer: string, now = performance.now()): Submission {
		this.tick(now);
		if (!this.running || this.#feedback || this.question !== question) return 'ignored';
		const value = readDecimal(answer);
		if (value === undefined || (question.choices &&
            (!Number.isInteger(value) || value < 1 || value > question.choices.length))) return 'invalid';
		const correct = Math.abs(value - question.answer) < 1e-9 ||
			(question.roundedAnswer !== undefined && Math.abs(value - question.roundedAnswer) < 1e-9);
		if (!this.line.accept(this.line.active.id, (correct ? 1200 : 2800) + this.extraFeedbackTime(question), now)) return 'ignored';
        this.#index++;
        this.#streak = correct ? this.#streak + 1 : 0;
		this.#bestStreak = Math.max(this.#bestStreak, this.#streak);
		if (correct) this.#correct++;
		const points = correct ? baseOrderPoints * this.multiplier : 0;
		this.#score += points;
		this.recordStars(this.stars);
		
		this.#feedback = { correct, points };
		return 'accepted';
	}

	tick(now: number) {
		this.line.tick(now);
        if (!this.line.locked) this.#feedback = undefined;
	}
}

export class NumericTrials<Level extends { id: string }, Question extends NumericQuestion> {
	readonly maxStars = starScores.length;
	#ready = $state(false);
	#stars = $state.raw<Readonly<Partial<Record<string, number>>>>({});
	#rounds = $state.raw<Readonly<Partial<Record<string, NumericRound<Question>>>>>({});

	constructor(
		private readonly catalog: readonly Level[],
		private readonly makeQuestions: (id: Level['id']) => readonly Question[],
		private readonly extraFeedbackTime: (question: Question) => number
	) {}

	get ready() { return this.#ready; }
	get ladder() {
		return this.catalog.map(level => ({
			...level,
			stars: this.bestStars(level.id),
			active: this.round(level.id)?.running ?? false
		}));
	}
	get completed() { return this.catalog.filter(level => this.bestStars(level.id) > 0).length; }
	get totalStars() { return this.catalog.reduce((total, { id }) => total + this.bestStars(id), 0); }
	get snapshot() { return { version: 2, stars: this.#stars } as const; }
	get running() { return this.catalog.some(({ id }) => this.round(id)?.running); }

	bestStars(id: Level['id']) { return this.#stars[id] ?? 0; }
	round(id: Level['id']) { return this.#rounds[id]; }

	restore(snapshot: unknown) {
		if (snapshot && typeof snapshot === 'object' && 'version' in snapshot && 'stars' in snapshot) {
			if (snapshot.version === 2 && snapshot.stars && typeof snapshot.stars === 'object') {
				const stars = snapshot.stars as Record<string, unknown>;
				for (const { id } of this.catalog) this.#recordStars(id, stars[id]);
			}
		}
		this.#ready = true;
	}

	enter(id: Level['id']) {
		if (!this.round(id)) this.start(id);
	}

	start(id: Level['id']) {
		if (!this.#ready || this.round(id)?.running) return;
		const round = new NumericRound(() => this.makeQuestions(id), stars => this.#recordStars(id, stars), this.extraFeedbackTime);
		this.#rounds = { ...this.#rounds, [id]: round };
	}

	tick(now = performance.now()) {
		for (const { id } of this.catalog) this.round(id)?.tick(now);
	}

	#recordStars(id: Level['id'], stars: unknown) {
		if (typeof stars !== 'number' || !Number.isInteger(stars)) return;
		const capped = Math.min(this.maxStars, stars);
		if (capped > this.bestStars(id)) this.#stars = { ...this.#stars, [id]: capped };
	}
}
