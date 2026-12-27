export function clockLabel(seconds: number) {
    return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}

export type Ticket = Readonly<{ id: number; label: string; seconds?: number; fraction?: number }>;

class Order<T> {
    #text = $state("");
    #values = $state<string[]>([]);
    constructor(
        readonly id: number,
        readonly task: T,
        readonly start: number,
        readonly life: number,
    ) {}
    get text() {
        return this.#text;
    }
    set text(value: string) {
        this.#text = value;
    }
    value(i: number) {
        return this.#values[i] ?? "";
    }
    choose(i: number, value: string) {
        this.#values[i] = value;
    }
}

// Three live tickets. A board can opt out of individual deadlines while retaining the shift clock.
export class OrderLine<T> {
    readonly #deadline: number;
    #now = $state(0);
    #serial = 0;
    #orders = $state.raw<readonly Order<T>[]>([]);
    #selected = $state(1);
    #release = $state(0);
    #lost = $state(0);
    #notice = $state("");
    #clearAt = 0;

    constructor(
        private readonly draw: () => T,
        private readonly describe: (task: T) => string,
        readonly duration: number,
        private readonly life = 0,
        private readonly onMiss?: () => void,
        now = performance.now(),
    ) {
        this.#now = now;
        this.#deadline = now + duration * 1000;
        this.#orders = [0, 1, 2].map((i) => this.#next(life ? i * 15 : 0));
    }
    #next(extra = 0) {
        return new Order(++this.#serial, this.draw(), this.#now, (this.life + extra) * 1000);
    }
    get seconds() {
        return Math.max(0, Math.ceil((this.#deadline - this.#now) / 1000));
    }
    get timeLabel() {
        return clockLabel(this.seconds);
    }
    #finished = $derived(this.seconds === 0);
    get finished() {
        return this.#finished;
    }
    get lost() {
        return this.#lost;
    }
    get notice() {
        return this.#notice;
    }
    get locked() {
        return !!this.#release || this.finished;
    }
    get active() {
        return this.#orders.find((o) => o.id === this.#selected)!;
    }
    get tickets(): Ticket[] {
        return this.#orders.map((o) => {
            const left = o.start + o.life - this.#now;
            return {
                id: o.id,
                label: this.describe(o.task),
                seconds: o.life ? Math.max(0, Math.ceil(left / 1000)) : undefined,
                fraction: o.life ? Math.max(0, left / o.life) : undefined,
            };
        });
    }
    select(id: number) {
        this.tick();
        if (!this.locked && this.#orders.some((o) => o.id === id)) this.#selected = id;
    }
    // Accept only the ticket that was visible when the player submitted.
    accept(id: number, delay: number, now = performance.now()) {
        this.tick(now);
        if (this.locked || id !== this.#selected) return false;
        this.#release = now + delay;
        return true;
    }
    replace() {
        this.#orders = [...this.#orders.filter((o) => o.id !== this.#selected), this.#next()];
        this.#selected = this.#orders[0].id;
        this.#release = 0;
    }
    tick(now = performance.now()) {
        if (this.finished) return;
        this.#now = now;
        if (this.finished) return;
        if (now >= this.#clearAt) this.#notice = "";
        if (this.#release && now >= this.#release) this.replace();
        if (!this.life) return;
        const expired = this.#orders.filter(
            (o) => now >= o.start + o.life && !(this.#release && o.id === this.#selected),
        );
        if (!expired.length) return;
        this.#lost += expired.length;
        this.onMiss?.();
        this.#notice = "Tiempo agotado · " + expired.map((o) => "#" + o.id).join(", ");
        this.#clearAt = now + 2300;
        this.#orders = [
            ...this.#orders.filter((o) => !expired.includes(o)),
            ...expired.map((_, i) => this.#next(i * 15)),
        ];
        if (expired.some((o) => o.id === this.#selected)) this.#selected = this.#orders[0].id;
    }
}
