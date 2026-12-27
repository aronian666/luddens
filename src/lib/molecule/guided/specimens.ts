import { bondingPiece } from "#lib/atom/bonding.js";
import { LewisBoard } from "../lewis-board.js";
import { MolecularElectronDensity } from "../electron-density.js";
import { MoleculeGeometry, type MolecularGeometry } from "../geometry.js";
import { neutralStructures, molecularIons } from "../catalog.js";

const lewisLessons = [
    { id: "simples", title: "Enlaces simples", clue: "Cuenta electrones y construye tu primera estructura de Lewis." },
    { id: "multiples", title: "Enlaces múltiples", clue: "Convierte pares libres en enlaces dobles y triples." },
    { id: "iones", title: "Iones poliatómicos", clue: "Ajusta la carga y comprueba la hibridación." },
] as const;
export type Topic = (typeof lewisLessons)[number]["id"];

export const conceptLessons = [
    { id: "resonancia", title: "Resonancia", clue: "Redistribuye electrones sin mover los núcleos." },
    { id: "geometria", title: "Geometría molecular", clue: "Predice la forma a partir de los enlaces y pares libres." },
    { id: "polaridad", title: "Polaridad molecular", clue: "Descubre cuándo se cancelan los dipolos." },
    { id: "interacciones", title: "Fuerzas intermoleculares", clue: "Compara cinco formas de atracción entre partículas." },
] as const;
export type Concept = (typeof conceptLessons)[number]["id"];
export const lessons = [...lewisLessons, ...conceptLessons];
type Structure = {
    formula: string;
    name: string;
    atoms: readonly number[];
    bonds: readonly (readonly [number, number, 1 | 2 | 3])[];
    formalCharges?: readonly number[];
};
export const colors: Record<string, string> = {
    H: "#eef6ff",
    C: "#879bb2",
    O: "#ff686e",
    N: "#679aff",
    F: "#78edd1",
    Cl: "#86df69",
    S: "#ffce62",
};
// Bondi radii in ångströms for the space-filling model.
const radii: Record<string, number> = { H: 1.2, C: 1.7, N: 1.55, O: 1.52, F: 1.47, Cl: 1.75, S: 1.8 };

function centered(
    formula: string,
    name: string,
    center: number,
    ends: number[],
    order: 1 | 2 = 1,
    charge = 0,
): Structure {
    return {
        formula,
        name,
        atoms: [center, ...ends],
        bonds: ends.map((_, i) => [0, i + 1, order]),
        formalCharges: [charge],
    };
}

export class Specimen {
    readonly atoms;
    readonly bonds;
    readonly geometry: MolecularGeometry;
    readonly hybrids;
    readonly pairs;
    readonly orders;
    readonly positions;
    readonly total;
    readonly charge;
    readonly sum;
    readonly formula;
    readonly name;
    readonly symbols;
    readonly space: MolecularGeometry;

    constructor(
        data: Structure,
        readonly topic?: Topic,
    ) {
        this.name = data.name;
        this.formula = data.formula;
        const board = new LewisBoard();
        for (const [i, z] of data.atoms.entries()) {
            const charge = data.formalCharges?.[i] ?? 0;
            board.addAtom(z, bondingPiece(z).valenceElectrons - charge);
        }
        for (const [a, b, order] of data.bonds) {
            const result = board.setBond(a + 1, b + 1, order);
            if (!result.ok) throw new Error(data.formula + " " + result.reason);
        }
        this.atoms = board.atoms;
        this.bonds = board.bonds;
        this.charge = board.charge;
        this.orders = this.bonds.map((b) => b.order);
        this.pairs = this.atoms.map((a) => a.specimen.freeElectrons / 2);
        const elements = this.atoms.map((a) => a.specimen.element);
        this.symbols = elements.map((e) => e.symbol);
        this.total = elements.reduce((sum, e) => sum + e.valenceElectrons, 0) - this.charge;
        this.sum =
            elements.map((e) => e.valenceElectrons).join(" + ") +
            (this.charge ? (this.charge < 0 ? " + 1" : " − 1") : "") +
            " = " +
            this.total;
        const geometry = MoleculeGeometry.fromLewis(this.atoms, this.bonds, this.formula);
        if (!geometry.ok) throw new Error(data.formula + " " + geometry.reason);
        this.geometry = geometry.model;
        this.space = {
            ...this.geometry,
            bonds: [],
            lonePairs: [],
            atoms: this.geometry.atoms.map((a) => ({ ...a, radius: radii[this.symbols[a.id - 1]] })),
        };
        this.hybrids = MolecularElectronDensity.fromGeometry(
            {
                title: this.name,
                atoms: this.atoms,
                groups: [],
                reserve: [],
                covalent: [{ formula: this.formula, atoms: this.atoms, bonds: this.bonds }],
            },
            this.geometry,
        ).hybridSites;
        this.positions = layout(this);
    }
    get center() {
        return this.symbols[0];
    }
    get type() {
        return this.hybrids[0].type;
    }
    get pi() {
        return this.orders.reduce((sum, n) => sum + n - 1, 0);
    }
    get domains() {
        return this.bonds.length + this.pairs[0];
    }
    get angle() {
        return this.geometry.angle?.toLocaleString("es", { maximumFractionDigits: 1 });
    }
    color(id: number) {
        return colors[this.symbols[id - 1]];
    }
    // Intermediate structures after drawing single bonds and filling the terminals.
    get singles() {
        return this.orders.map(() => 1);
    }
    get outerPairs() {
        return this.atoms.map((a, i) => (i === 0 ? this.pairs[0] : a.specimen.element.atomicNumber === 1 ? 0 : 3));
    }
}

type Point = readonly [number, number];
function layout(m: Specimen): readonly Point[] {
    switch (m.formula) {
        case "C₂H₄":
            return [
                [-55, 0],
                [55, 0],
                [-133, -70],
                [-133, 70],
                [133, -70],
                [133, 70],
            ];
        case "C₂H₂":
            return [
                [-50, 0],
                [50, 0],
                [-145, 0],
                [145, 0],
            ];
        case "CH₃OH":
            return [
                [-44, 0],
                [65, 0],
                [-143, 0],
                [-44, -90],
                [-44, 90],
                [148, 52],
            ];
        case "H₂O₂":
            return [
                [-48, 0],
                [48, 0],
                [-137, 58],
                [137, -58],
            ];
    }
    if (m.bonds.length === 2)
        return m.pairs[0]
            ? [
                  [0, -26],
                  [-109, 43],
                  [109, 43],
              ]
            : [
                  [0, 0],
                  [-124, 0],
                  [124, 0],
              ];
    if (m.bonds.length === 3)
        return [
            [0, 0],
            [0, -94],
            [-108, 64],
            [108, 64],
        ];
    return [
        [0, 0],
        [-108, 0],
        [0, -94],
        [108, 0],
        [0, 94],
    ];
}

const structures: [Structure, Topic?][] = [
    [centered("H₂O", "Agua", 8, [1, 1]), "simples"],
    [centered("NH₃", "Amoníaco", 7, [1, 1, 1]), "simples"],
    [centered("CH₄", "Metano", 6, [1, 1, 1, 1]), "simples"],
    [centered("CH₃Cl", "Clorometano", 6, [17, 1, 1, 1]), "simples"],
    [centered("CF₄", "Tetrafluorometano", 6, [9, 9, 9, 9]), "simples"],
    [centered("OF₂", "Difluoruro de oxígeno", 8, [9, 9]), "simples"],
    [centered("CO₂", "Dióxido de carbono", 6, [8, 8], 2), "multiples"],
    [neutralStructures.formaldehyde, "multiples"],
    [neutralStructures.hydrogenCyanide, "multiples"],
    [centered("CS₂", "Disulfuro de carbono", 6, [16, 16], 2), "multiples"],
    [neutralStructures.phosgene, "multiples"],
    [centered("[H₃O]⁺", "Hidronio", 8, [1, 1, 1], 1, 1), "iones"],
    [centered("[NH₄]⁺", "Amonio", 7, [1, 1, 1, 1], 1, 1), "iones"],
    [molecularIons.find((m) => m.formula === "[NH₂]⁻")!, "iones"],
    [molecularIons.find((m) => m.formula === "[CH₃]⁻")!, "iones"],
    [neutralStructures.ethene],
    [neutralStructures.ethyne],
    [neutralStructures.methanol],
    [neutralStructures.hydrogenPeroxide],
];
export const gallery = structures.map(([data, topic]) => new Specimen(data, topic));
