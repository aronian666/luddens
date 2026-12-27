import { neutralCatalog, type Atom } from "./atom.js";

export const quantumFields = [
    { key: "n", label: "n · Nivel", values: [1, 2, 3, 4, 5, 6, 7] },
    { key: "l", label: "ℓ · Subnivel", values: [0, 1, 2, 3] },
    { key: "ml", label: "mℓ · Orbital", values: [-3, -2, -1, 0, 1, 2, 3] },
    { key: "ms", label: "mₛ · Espín", values: [0.5, -0.5] },
] as const;
type Field = (typeof quantumFields)[number]["key"];

export class QuantumQuestion {
    readonly atom: Atom;
    readonly electron: NonNullable<ReturnType<Atom["quantumElectron"]>>;
    readonly count: number;
    #choices = $state<Partial<Record<Field, number>>>({});

    constructor(atom: Atom) {
        this.atom = atom;
        this.electron = atom.quantumElectron(neutralCatalog[atom.protons - 2])!;
        this.count = atom.iguanoConfiguration.flat().find((term) => term.name === this.electron.subshell)!.electrons;
    }

    get choices(): Readonly<Partial<Record<Field, number>>> {
        return this.#choices;
    }
    choose(key: Field, value: number) {
        if (quantumFields.some((field) => field.key === key && field.values.some((option) => option === value))) {
            this.#choices[key] = value;
        }
    }
    get complete() {
        return quantumFields.every(({ key }) => this.choices[key] !== undefined);
    }
    get correct() {
        return quantumFields.every(({ key }) => this.choices[key] === this.electron[key]);
    }
    get explanation() {
        const { n, l, ml, ms } = this.electron;
        return `n = ${n} · ℓ = ${l} · mℓ = ${ml} · mₛ = ${ms > 0 ? "+½" : "−½"}`;
    }
}
