export function shuffle<T>(items: readonly T[]) {
	const deck = [...items];
	for (let index = deck.length - 1; index > 0; index--) {
		const swap = Math.floor(Math.random() * (index + 1));
		[deck[index], deck[swap]] = [deck[swap], deck[index]];
	}
	return deck;
}

// Each pool has a stable order. Only indices are saved, never live question objects.
export class QuestionDeck {
	#seen = new Map<string, number[]>();

	constructor(private readonly storage?: Storage, private readonly prefix = '') {}

	draw<T>(name: string, pool: readonly T[]): T {
		if (!pool.length) throw new Error('Empty question pool');
		const key = this.prefix + name + '.' + pool.length;
		let seen = this.#seen.get(key) ?? this.#restore(key, pool.length);
		const previous = seen.at(-1);
		if (seen.length === pool.length) seen = [];
		const available = pool.map((_, index) => index).filter(index =>
			!seen.includes(index) && (seen.length || pool.length === 1 || index !== previous)
		);
		const index = available[Math.floor(Math.random() * available.length)];
		seen.push(index);
		this.#seen.set(key, seen);
		try {
			this.storage?.setItem(key, JSON.stringify(seen));
		} catch { /* The in-memory deck remains usable. */ }
		return pool[index];
	}

	#restore(key: string, size: number): number[] {
		try {
			const saved: unknown = JSON.parse(this.storage?.getItem(key) ?? 'null');
			if (Array.isArray(saved) && new Set(saved).size === saved.length &&
				saved.every(index => Number.isInteger(index) && index >= 0 && index < size)) return saved;
		} catch { /* Start a new cycle if storage is unavailable or corrupt. */ }
		return [];
	}
}
