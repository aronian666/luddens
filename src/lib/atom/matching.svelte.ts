import { QuestionDeck, shuffle } from '../campaign/deck.js';
import type { Atom } from './atom.js';
import { atomMatchKinds, atomMatchRules, matchAtomPool, type AtomMatchKind } from './match-atoms.js';

export type AtomMatchQuestion = Readonly<{
	kind: AtomMatchKind;
	reference: Atom;
	options: readonly Atom[];
	correctIndex: number;
}>;

type MatchDeck = ReturnType<typeof matchAtomPool>;

export class AtomMatchRound {
	#limit: number;
	readonly #draws: QuestionDeck;
	#decks: Partial<Record<AtomMatchKind, MatchDeck>> = {};
	#question: AtomMatchQuestion;
    #next = $state.raw<readonly AtomMatchQuestion[]>([]);
    get upcoming() { return [this.question, ...this.#next]; }
    #draw() { return this.#drawQuestion(this.#draws.draw('kinds', atomMatchKinds)); }
	#selectedIndex = $state<number>();

	constructor(limit: number, draws = new QuestionDeck(), preview = false) {
		this.#draws = draws;
		this.#limit = limit;
		this.#question = $state.raw(this.#draw());
        if (preview) this.#next = [this.#draw(), this.#draw()];
	}

	get question() { return this.#question; }
	get selectedIndex() { return this.#selectedIndex; }

	setLimit(limit: number) {
		this.#limit = limit;
		this.#decks = {};
        this.#next = this.#next.map(q => q.reference.protons > limit || q.options.some(a => a.protons > limit) ? this.#drawQuestion(q.kind) : q);
		const { kind, reference, options } = this.question;
		if (this.selectedIndex === undefined && (reference.protons > limit || options.some(atom => atom.protons > limit))) {
			this.#question = this.#drawQuestion(kind);
		}
	}

	answer(question: AtomMatchQuestion, index: number) {
		if (this.selectedIndex !== undefined || question !== this.question || !question.options[index]) return;
		this.#selectedIndex = index;
		return index === question.correctIndex;
	}

	advance() {
		this.#question = this.#next[0] ?? this.#draw();
        if (this.#next.length) this.#next = [...this.#next.slice(1), this.#draw()];
		this.#selectedIndex = undefined;
	}

	#drawQuestion(kind: AtomMatchKind): AtomMatchQuestion {
		const deck = this.#decks[kind] ??= matchAtomPool(kind, this.#limit);
		const [reference, partner] = shuffle(this.#draws.draw(kind + this.#limit, deck.groups));
		const { property } = atomMatchRules[kind];
		const distractors = shuffle(deck.specimens.filter(atom => atom[property] !== reference[property])).slice(0, 2);
		const options = shuffle([partner, ...distractors]);
		return { kind, reference, options, correctIndex: options.indexOf(partner) };
	}
}
