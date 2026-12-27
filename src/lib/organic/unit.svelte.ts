import { catalog, lessons, normalize, type Compound, type Topic } from "./catalog.js";

export const thresholds = [400, 900, 1600] as const;

export class OrganicUnit {
    #scores = $state<Partial<Record<Topic, number>>>({});
    get path() {
        return lessons.map(lesson => {
            const best = this.#scores[lesson.id] ?? 0;
            return { ...lesson, best, stars: thresholds.filter(n => best >= n).length };
        });
    }
    get totalStars() { return this.path.reduce((sum, topic) => sum + topic.stars, 0); }
    get snapshot() { return { version: 1, scores: { ...this.#scores } } as const; }
    record(id: Topic, score: number) {
        if (Number.isSafeInteger(score) && score > (this.#scores[id] ?? 0)) this.#scores[id] = score;
    }
    restore(saved: unknown) {
        if (!saved || typeof saved !== "object" || !("version" in saved) || saved.version !== 1 ||
            !("scores" in saved) || !saved.scores || typeof saved.scores !== "object") return;
        for (const { id } of lessons) {
            const score = (saved.scores as Record<string, unknown>)[id];
            if (typeof score === "number") this.record(id, score);
        }
    }
}

export class OrganicLab {
    #sample = $state.raw(catalog.find(c => c.name === "2-metilbutano")!);
    #family = $state("");
    #query = $state("");
    #numbered = $state(true);
    #reverse = $state(false);
    get sample() { return this.#sample; }
    get lesson() { return lessons.find(l => l.id === this.sample.family)!; }
    get family() { return this.#family; }
    set family(value: string) { this.#family = value; }
    get query() { return this.#query; }
    set query(value: string) { this.#query = value; }
    get numbered() { return this.#numbered; }
    get reverse() { return this.#reverse; }
    get matches() {
        const query = normalize(this.query);
        return catalog.filter(c => (!this.family || this.family === c.family) &&
            normalize(c.name + " " + c.formula).includes(query));
    }
    get isomers() { return catalog.filter(c => c !== this.sample && c.formula === this.sample.formula); }
    select(sample: Compound) {
        this.#sample = sample;
        this.#reverse = false;
    }
    flip() { this.#reverse = !this.#reverse; }
    toggleNumbers() { this.#numbered = !this.#numbered; }
}
