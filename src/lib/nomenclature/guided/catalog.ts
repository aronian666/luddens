import { displayFormula } from "#lib/chemistry/format.js";

const elements = {
    C: "carbono",
    N: "nitrógeno",
    S: "azufre",
    Fe: "hierro",
    Cu: "cobre",
    Sn: "estaño",
    Na: "sodio",
    K: "potasio",
    Ca: "calcio",
    Mg: "magnesio",
    Al: "aluminio",
    Li: "litio",
    H: "hidrógeno",
};
const groups = {
    O: ["óxido", 2, "Óxidos"],
    Cl: ["cloruro", 1, "Sales binarias"],
    F: ["fluoruro", 1, "Sales binarias"],
    Br: ["bromuro", 1, "Sales binarias"],
    S: ["sulfuro", 2, "Sales binarias"],
    H: ["hidruro", 1, "Hidruros"],
    OH: ["hidróxido", 1, "Hidróxidos"],
    SO4: ["sulfato", 2, "Oxosales"],
    NO3: ["nitrato", 1, "Oxosales"],
    CO3: ["carbonato", 2, "Oxosales"],
    PO4: ["fosfato", 3, "Oxosales"],
    NO2: ["nitrito", 1, "Ácidos"],
    SO3: ["sulfito", 2, "Ácidos"],
    ClO: ["hipoclorito", 1, "Ácidos"],
    ClO2: ["clorito", 1, "Ácidos"],
    ClO3: ["clorato", 1, "Ácidos"],
    ClO4: ["perclorato", 1, "Ácidos"],
} as const;
type ElementSymbol = keyof typeof elements;
type Group = keyof typeof groups;
const adjectives: Partial<Record<ElementSymbol, Record<number, string>>> = {
    Fe: { 2: "ferroso", 3: "férrico" },
    Cu: { 1: "cuproso", 2: "cúprico" },
    Sn: { 2: "estañoso", 4: "estánnico" },
};
export const romans = ["I", "II", "III", "IV"];
export function quantity(symbol: string, n: number, group = false) {
    const body = group && n > 1 ? "(" + symbol + ")" : symbol;
    return displayFormula(body + (n > 1 ? n : ""));
}

export class Compound {
    readonly left: number;
    readonly right: number;
    constructor(
        readonly symbol: ElementSymbol,
        readonly state: number,
        readonly group: Group,
        readonly acidName?: string,
    ) {
        // Smallest whole-number ratio with zero overall charge.
        let divisor = Math.min(state, this.charge);
        while (state % divisor || this.charge % divisor) divisor--;
        this.left = this.charge / divisor;
        this.right = state / divisor;
    }
    get element() {
        return elements[this.symbol];
    }
    get anion() {
        return groups[this.group][0];
    }
    get charge() {
        return groups[this.group][1];
    }
    get family() {
        return this.acidName ? "Ácidos" : groups[this.group][2];
    }
    get complex() {
        return /[A-Z]/.test(this.group.slice(1));
    }
    get phase() {
        return this.acidName && !this.complex ? "(ac)" : "";
    }
    get first() {
        return quantity(this.symbol, this.left);
    }
    get second() {
        return quantity(this.group, this.right, this.complex);
    }
    get formula() {
        return this.first + this.second + this.phase;
    }
    get roman() {
        return adjectives[this.symbol] ? "(" + romans[this.state - 1] + ")" : "";
    }
    get nonmetalOxide() {
        return this.group === "O" && ["C", "S", "N"].includes(this.symbol);
    }
    get stock() {
        return this.acidName || this.nonmetalOxide ? undefined : this.anion + " de " + this.element + this.roman;
    }
    get classic() {
        if (this.acidName) return "ácido " + this.acidName;
        const adjective = adjectives[this.symbol]?.[this.state];
        return adjective ? this.anion + " " + adjective : undefined;
    }
    get systematic() {
        if (this.acidName || this.complex) return;
        const prefix = ["", "mono", "di", "tri", "tetra"];
        const first = this.right === 1 && this.group === "O" ? "monóxido" : prefix[this.right] + this.anion;
        return first + " de " + (this.left === 1 ? "" : prefix[this.left]) + this.element;
    }
    get equation() {
        return this.left + " × (+" + this.state + ") + " + this.right + " × (−" + this.charge + ") = 0";
    }
    get acidHint() {
        if (this.phase) return "En agua, el nombre de este hidrácido termina en «-hídrico».";
        if (this.group.startsWith("Cl"))
            return "Con 1, 2, 3 y 4 oxígenos se nombran hipocloroso, cloroso, clórico y perclórico, respectivamente.";
        return this.anion + " → " + this.acidName + ". Cambia «-ito» por «-oso» o «-ato» por «-ico».";
    }
    get traditionalHint() {
        const low = this.symbol === "Cu" ? 1 : 2;
        const high = this.symbol === "Sn" ? 4 : low + 1;
        const pair = adjectives[this.symbol]!;
        return this.element + " en +" + low + " → " + pair[low] + " · en +" + high + " → " + pair[high];
    }
}
function series(element: ElementSymbol, state: number, ...anions: Group[]) {
    return anions.map((g) => new Compound(element, state, g));
}
const acids: [Group, string][] = [
    ["Cl", "clorhídrico"],
    ["Br", "bromhídrico"],
    ["F", "fluorhídrico"],
    ["S", "sulfhídrico"],
    ["NO2", "nitroso"],
    ["NO3", "nítrico"],
    ["SO3", "sulfuroso"],
    ["SO4", "sulfúrico"],
    ["CO3", "carbónico"],
    ["PO4", "fosfórico"],
    ["ClO", "hipocloroso"],
    ["ClO2", "cloroso"],
    ["ClO3", "clórico"],
    ["ClO4", "perclórico"],
];
export const catalog: readonly Compound[] = [
    ...series("Fe", 3, "O", "Cl", "F", "OH", "SO4", "NO3", "PO4"),
    ...series("Fe", 2, "O", "Cl", "S", "OH", "SO4", "CO3"),
    ...series("Cu", 1, "O", "Cl", "Br", "S"),
    ...series("Cu", 2, "O", "Cl", "F", "S", "OH", "SO4", "NO3"),
    ...series("Sn", 2, "O", "Cl", "S"),
    ...series("Sn", 4, "O", "Cl", "S"),
    ...series("Na", 1, "O", "Cl", "H", "OH", "SO4", "CO3", "PO4"),
    ...series("K", 1, "O", "Br", "OH", "NO3", "SO4"),
    ...series("Ca", 2, "O", "F", "H", "OH", "CO3", "PO4", "NO3"),
    ...series("Mg", 2, "O", "Cl", "H", "OH", "SO4"),
    ...series("Al", 3, "O", "Cl", "S", "OH", "SO4", "NO3"),
    ...series("Li", 1, "O", "F", "H", "OH", "CO3"),
    ...series("C", 2, "O"),
    ...series("C", 4, "O"),
    ...series("S", 4, "O"),
    ...series("S", 6, "O"),
    ...series("N", 1, "O"),
    ...series("N", 2, "O"),
    ...series("N", 3, "O"),
    ...series("N", 4, "O"),
    ...acids.map(([group, name]) => new Compound("H", 1, group, name)),
];
