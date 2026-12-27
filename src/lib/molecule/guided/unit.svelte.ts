import { gallery, lessons, type Topic, type Concept, type Specimen } from "./specimens.js";

export const thresholds = [400, 1000, 1800];
export class MoleculeUnit {
    #records = $state<Record<Topic | Concept, number>>({
        simples: 0, multiples: 0, iones: 0, resonancia: 0, geometria: 0, polaridad: 0, interacciones: 0,
    });
    get path() {
        return lessons.map((lesson) => {
            const best = this.#records[lesson.id];
            return { ...lesson, best, stars: thresholds.filter((t) => best >= t).length };
        });
    }
    score(id: Topic | Concept, score: number) {
        if (Number.isSafeInteger(score) && score > this.#records[id]) this.#records[id] = score;
    }
    get snapshot() {
        return { ...this.#records };
    }
    restore(records: unknown) {
        if (!records || typeof records !== "object") return;
        for (const { id } of lessons) {
            const value = (records as Record<string, unknown>)[id];
            if (typeof value === "number") this.score(id, value);
        }
    }
}

export class MoleculeGallery {
    #sample = $state.raw(gallery[0]);
    #mode = $state<"lewis" | "learn" | "real">("learn");
    #hybrid = $state(false);
    #site = $state(0);
    #orbital = $state<number>();
    get sample() {
        return this.#sample;
    }
    get mode() {
        return this.#mode;
    }
    get hybrid() {
        return this.#hybrid;
    }
    get site() {
        return this.#site;
    }
    get orbital() {
        return this.#orbital;
    }
    select(sample: Specimen) {
        this.#sample = sample;
        this.selectSite(0);
    }
    view(mode: typeof this.mode) {
        this.#mode = mode;
        this.#hybrid = false;
    }
    toggleHybrid() {
        this.#mode = "learn";
        this.#hybrid = !this.hybrid;
        this.#orbital = undefined;
    }
    selectSite(index: number) {
        if (this.sample.hybrids[index]) {
            this.#site = index;
            this.#orbital = undefined;
        }
    }
    isolate(index?: number) {
        this.#orbital = index;
    }
}
