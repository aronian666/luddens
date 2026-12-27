import { displayFormula, plainSubscripts } from "#lib/chemistry/format.js";

export const lessons = [
    { id: "alcanos", title: "Alcanos lineales", clue: "Cuenta los carbonos y elige la raíz.",
      rule: "Cada carbono forma cuatro enlaces. En una cadena abierta con enlaces simples, une la raíz al sufijo -ano. De uno a diez carbonos usamos met-, et-, prop-, but-, pent-, hex-, hept-, oct-, non- y dec-." },
    { id: "insaturados", title: "Alquenos y alquinos", clue: "Localiza el enlace doble o triple.",
      rule: "Numera desde el extremo más cercano al enlace múltiple. Usa el número de su primer carbono antes de -eno para C=C o de -ino para C≡C. Omite el número si solo hay una posición posible." },
    { id: "ramas", title: "Cadenas ramificadas", clue: "Encuentra la cadena más larga y nombra sus ramas.",
      rule: "Elige la cadena continua más larga. Compara las dos listas de posiciones y elige la menor en el primer punto de diferencia. Repite los números y usa di- para dos ramas iguales. Ordena las ramas distintas alfabéticamente." },
    { id: "ciclos", title: "Ciclos y aromáticos", clue: "Distingue anillos saturados y derivados del benceno.",
      rule: "Cada vértice del anillo representa un carbono. Añade ciclo- al alcano para un anillo saturado. El hexágono con un círculo representa el benceno. Con un único sustituyente no hace falta escribir su posición." },
    { id: "halogenados", title: "Halogenuros de alquilo", clue: "Coloca fluoro-, cloro- o bromo- delante del alcano.",
      rule: "Numera la cadena para obtener la menor lista de posiciones. Si hay empate, asigna el número menor al prefijo que va antes alfabéticamente. Separa números con comas y números de palabras con guiones." },
    { id: "alcoholes", title: "Alcoholes y éteres", clue: "Diferencia un grupo –OH de un puente –O–.",
      rule: "En un alcohol, numera desde el extremo más cercano al –OH y usa -ol. En estos éteres, toma la cadena más larga como principal y nombra el lado corto unido por oxígeno como metoxi- o etoxi-." },
    { id: "carbonilos", title: "Aldehídos y cetonas", clue: "Busca la posición del carbonilo C=O.",
      rule: "El carbono de –CHO inicia la cadena del aldehído y el nombre termina en -al. En una cetona el carbonilo queda entre dos carbonos. Dale el número más bajo posible y usa -ona." },
    { id: "carboxilos", title: "Ácidos y ésteres", clue: "Compara –COOH y –COO– unido a otro carbono.",
      rule: "Cuenta el carbono del grupo carboxilo como C1. Para un ácido escribe «ácido» y usa la terminación -oico. En un éster, nombra primero la parte del ácido con -oato y después el grupo unido al oxígeno con «de metilo» o «de etilo»." },
    { id: "nitrogenados", title: "Aminas, amidas y nitrilos", clue: "Reconoce –NH₂, –CONH₂ y –C≡N.",
      rule: "En las aminas primarias de esta práctica el –NH₂ se une a un carbono saturado. Si está unido al carbonilo usa -amida. Para –C≡N usa -nitrilo. Cuenta el carbono del carbonilo o del nitrilo como C1." },
    { id: "repaso", title: "Repaso de orgánica", clue: "Combina todas las familias y escribe los nombres.",
      rule: "Identifica la familia, encuentra la cadena principal y numérala antes de elegir el nombre. Aquí se practica la conectividad, sin distinguir estereoisómeros." },
] as const;

export type Topic = typeof lessons[number]["id"];
type Family = Exclude<Topic, "repaso">;
const stage = (...ids: Topic[]) => ids.map(id => ({ id }));
export const stages = [
    { title: "Esqueleto de carbono", clue: "Lee enlaces, ramas y anillos.",
      branches: [
          { title: "Cadenas", lessons: stage("alcanos", "insaturados") },
          { title: "Otras formas", lessons: stage("ramas", "ciclos") },
      ] },
    { title: "Grupos funcionales", clue: "Observa qué átomos se unen a la cadena y cómo cambia el nombre.",
      branches: [
          { title: "Oxígeno", lessons: stage("alcoholes", "carbonilos", "carboxilos") },
          { title: "Halógenos y nitrógeno", lessons: stage("halogenados", "nitrogenados") },
      ], join: { id: "repaso" } },
];

type Branch = readonly [position: number, group: string, order?: 1 | 2 | 3];
type Skeleton = {
    branches?: readonly Branch[];
    multiple?: readonly [position: number, order: 2 | 3];
    ring?: "saturated" | "aromatic";
};
const roots = ["", "met", "et", "prop", "but", "pent", "hex", "hept", "oct", "non", "dec"];
const hydrogen = (n: number) => n === 0 ? "" : n === 1 ? "H" : "H" + n;
const bond = ["", "–", "=", "≡"];

export function normalize(value: string) {
    return plainSubscripts(value).trim().toLowerCase().normalize("NFD").replace(/\p{M}/gu, "")
        .replace(/[–−‐‑]/g, "-").replace(/\s*([,-])\s*/g, "$1").replace(/\s+/g, " ");
}

export class Compound {
    readonly chain: readonly { position: number; label: string; branches: readonly { group: string; order: number }[]; order: number }[];
    readonly formula;
    readonly description;
    readonly ring;
    constructor(
        readonly family: Family, readonly name: string, readonly length: number,
        readonly why: string, skeleton: Skeleton = {}, readonly aliases: readonly string[] = [],
    ) {
        this.ring = skeleton.ring;
        const atoms = new Map<string, number>();
        const count = (group: string) => {
            for (const [, symbol, quantity] of group.matchAll(/([A-Z][a-z]?)(\d*)/g))
                atoms.set(symbol, (atoms.get(symbol) ?? 0) + Number(quantity || 1));
        };
        const order = (i: number) => skeleton.multiple?.[0] === i ? skeleton.multiple[1] : 1;
        this.chain = Array.from({ length }, (_, index) => {
            const position = index + 1;
            const branches = (skeleton.branches ?? []).filter(([p]) => p === position)
                .map(([, group, order = 1]) => ({ group: displayFormula(group), order }));
            const backbone = this.ring ? (this.ring === "aromatic" ? 3 : 2)
                : (index ? order(index) : 0) + (position < length ? order(position) : 0);
            const h = 4 - backbone - branches.reduce((n, b) => n + b.order, 0);
            if (h < 0 || branches.length > 2) throw new Error("Valencia inválida en " + name);
            const label = "C" + hydrogen(h);
            count(label);
            return { position, label: displayFormula(label), branches, order: position < length ? order(position) : 0 };
        });
        for (const [, group] of skeleton.branches ?? []) count(group);
        this.formula = displayFormula([...atoms].sort(([a], [b]) => {
            const rank = (s: string) => s === "C" ? 0 : s === "H" ? 1 : 2;
            return rank(a) - rank(b) || a.localeCompare(b);
        }).map(([s, n]) => s + (n === 1 ? "" : n)).join(""));
        const prefix = this.ring === "aromatic" ? "Anillo aromático de seis carbonos" : this.ring ? "Anillo saturado de " + length + " carbonos" : "";
        this.description = this.ring ? prefix + (this.chain[0].branches[0] ? " con " + this.chain[0].branches[0].group : "")
            : this.chain.map(c => c.label + c.branches.map(b => "(" + bond[b.order] + b.group + ")").join("") + bond[c.order]).join("");
    }
    accepts(value: string) {
        return [this.name, ...this.aliases].some(name => normalize(name) === normalize(value));
    }
}

function buildCatalog(): readonly Compound[] {
    const samples: Compound[] = [];
    function add(...args: ConstructorParameters<typeof Compound>) { samples.push(new Compound(...args)); }
    for (let n = 1; n <= 10; n++) {
        const root = roots[n];
        add("alcanos", root + "ano", n, `La raíz ${root}- indica ${n} ${n === 1 ? "carbono" : "carbonos"}. Todos los enlaces son simples.`);
        if (n >= 2 && n <= 6) {
            for (const order of [2, 3] as const) {
                for (let p = 1; p <= Math.floor(n / 2); p++) {
                    const suffix = order === 2 ? "eno" : "ino";
                    add("insaturados", root + (n > 3 ? "-" + p + "-" : "") + suffix, n,
                        `El enlace ${order === 2 ? "doble" : "triple"} une C${p} con C${p + 1}. ` +
                        (n > 3 ? `Su posición es ${p}.` : "Solo hay una posición posible."),
                        { multiple: [p, order] }, [p + "-" + root + suffix, root + "-" + p + "-" + suffix]);
                }
            }
        }
        if (n >= 3 && n <= 8) {
            add("ciclos", "ciclo" + root + "ano", n, `El anillo tiene ${n} carbonos unidos por enlaces simples.`, { ring: "saturated" });
        }
        if (n > 5) continue;
        const stem = root + "an";
        for (let p = 1; p <= Math.ceil(n / 2); p++) {
            const locant = n > 2 ? "-" + p + "-" : "";
            const aliases = (end: string) => [p + "-" + stem + end, stem + "-" + p + "-" + end];
            add("alcoholes", stem + locant + "ol", n, `El grupo –OH está en C${p}. La cadena tiene ${n} C.`,
                { branches: [[p, "OH"]] }, aliases("ol"));
            add("nitrogenados", stem + locant + "amina", n, `El –NH₂ se une a C${p} sin carbonilo. Usa -amina.`,
                { branches: [[p, "NH2"]] }, aliases("amina"));
            if (p > 1) add("carbonilos", stem + (n > 4 ? locant : "") + "ona", n,
                `El carbonilo interno está en C${p}. ` + (n > 4 ? "Indica su posición." : "Es la única posición posible."),
                { branches: [[p, "O", 2]] }, aliases("ona"));
        }
        add("carbonilos", stem + "al", n, "El carbono del grupo –CHO es C1 y cuenta para la raíz.", { branches: [[1, "O", 2]] });
        add("carboxilos", "ácido " + stem + "oico", n, "El grupo –COOH determina el inicio de la cadena y la terminación -oico.",
            { branches: [[1, "O", 2], [1, "OH"]] });
        add("nitrogenados", stem + "amida", n, "El –NH₂ está unido directamente al carbono del C=O.",
            { branches: [[1, "O", 2], [1, "NH2"]] });
        if (n > 1) add("nitrogenados", stem + "onitrilo", n, "El carbono del grupo –C≡N se incluye en la raíz.", { branches: [[1, "N", 3]] });
        if (n <= 3) {
            for (const [group, radical] of [["OCH3", "metilo"], ["OCH2CH3", "etilo"]])
                add("carboxilos", stem + "oato de " + radical, n, `La parte del ácido tiene ${n} C. El grupo unido al oxígeno es ${radical}.`,
                    { branches: [[1, "O", 2], [1, group]] });
        }
    }
    for (const [n, name, branches] of [
        [3, "2-metilpropano", [[2, "CH3"]]], [4, "2-metilbutano", [[2, "CH3"]]],
        [5, "2-metilpentano", [[2, "CH3"]]], [5, "3-metilpentano", [[3, "CH3"]]],
        [3, "2,2-dimetilpropano", [[2, "CH3"], [2, "CH3"]]], [4, "2,3-dimetilbutano", [[2, "CH3"], [3, "CH3"]]],
        [5, "3-etilpentano", [[3, "CH2CH3"]]], [5, "3-etil-2-metilpentano", [[2, "CH3"], [3, "CH2CH3"]]],
    ] as const) add("ramas", name, n, `Cadena de ${n} C. ` + branches.map(([p, g]) => `C${p} lleva un ${g === "CH3" ? "metilo" : "etilo"}.`).join(" "), { branches });
    for (const [n, name, branches] of [
        [1, "clorometano", [[1, "Cl"]]], [1, "diclorometano", [[1, "Cl"], [1, "Cl"]]],
        [2, "bromoetano", [[1, "Br"]]], [3, "1-fluoropropano", [[1, "F"]]],
        [3, "1-cloropropano", [[1, "Cl"]]], [3, "2-cloropropano", [[2, "Cl"]]],
        [4, "2-bromobutano", [[2, "Br"]]], [2, "1,2-dicloroetano", [[1, "Cl"], [2, "Cl"]]],
        [3, "1-bromo-3-cloropropano", [[1, "Br"], [3, "Cl"]]],
    ] as const) add("halogenados", name, n, branches.map(([p,g]) => `${g} en C${p}.`).join(" ") + " La cadena base es " + roots[n] + "ano.", { branches });
    for (const [n, name, group, p] of [
        [1, "metoximetano", "OCH3", 1], [2, "metoxietano", "OCH3", 1], [2, "etoxietano", "OCH2CH3", 1],
        [3, "1-metoxipropano", "OCH3", 1], [3, "2-metoxipropano", "OCH3", 2],
    ] as const) add("alcoholes", name, n, `El grupo –${displayFormula(group)} en C${p} se nombra ${group === "OCH3" ? "metoxi" : "etoxi"}-.`, { branches: [[p, group]] });
    add("ciclos", "benceno", 6, "El círculo indica los electrones deslocalizados del anillo aromático.", { ring: "aromatic" });
    for (const [name, group] of [["metilbenceno", "CH3"], ["clorobenceno", "Cl"], ["etilbenceno", "CH2CH3"]])
        add("ciclos", name, 6, `El benceno tiene un único sustituyente –${displayFormula(group)}.`, { ring: "aromatic", branches: [[1, group]] });
    return samples;
}
export const catalog = buildCatalog();
