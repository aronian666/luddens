import { displayFormula } from "#lib/chemistry/format.js";
import { catalog } from "./catalog.js";

export const thresholds = [300, 800, 1700] as const;
export type Pair = readonly [formula: string, name: string, ...alternatives: string[]];
type Module = {
    title: string;
    clue: string;
    rule: string;
    examples: readonly Pair[];
    exam: readonly Pair[];
    system?: string;
};
function family(title: string, clue: string, rule: string, examples: Pair[], exam: Pair[], system?: string): Module {
    return { title, clue, rule, examples, exam, system };
}

export const modules = {
    valencia: family(
        "Valencia y oxidación",
        "Distingue el número de enlaces del signo de oxidación.",
        "En estas moléculas, la valencia covalente cuenta enlaces, con un doble que vale dos. El número de oxidación lleva signo y asigna los electrones al átomo más electronegativo. En CH₄, el C tiene valencia 4 y oxidación −4. En CO₂, 4 y +4. En un elemento libre el número de oxidación es cero.",
        [
            ["Valencia del C en CH₄", "4"],
            ["Oxidación del C en CH₄", "−4"],
            ["Valencia del O en H₂O", "2"],
            ["Oxidación del O en H₂O", "−2"],
            ["Valencia del N en NH₃", "3"],
            ["Oxidación del N en NH₃", "−3"],
            ["Valencia del C en CO₂", "4"],
            ["Oxidación del C en CO₂", "+4"],
            ["Valencia del H en H₂", "1"],
            ["Oxidación del H en H₂", "0"],
        ],
        [
            ["Oxidación del S en H₂S", "−2"],
            ["Valencia del Si en SiH₄", "4"],
            ["Oxidación del N en NF₃", "+3"],
        ],
    ),
    reglas: family(
        "Reglas de asignación",
        "Calcula números de oxidación en elementos, compuestos e iones.",
        "Un elemento libre vale 0. En un ion monoatómico usa su carga. En un compuesto, los metales del grupo 1 valen +1, los del 2 valen +2 y el F vale −1. El H suele valer +1 y en hidruros metálicos vale −1. El O suele valer −2, pero en peróxidos vale −1 y con flúor puede ser positivo. Multiplica cada valor por su subíndice. La suma debe dar la carga total, que es 0 si la especie es neutra.",
        [
            ["O en O₂", "0"],
            ["Fe en Fe³⁺", "+3"],
            ["Na en NaCl", "+1"],
            ["Ca en CaO", "+2"],
            ["H en H₂O", "+1"],
            ["H en NaH", "−1"],
            ["O en H₂O₂", "−1"],
            ["O en OF₂", "+2"],
            ["S en SO₄²⁻", "+6"],
            ["N en NH₄⁺", "−3"],
        ],
        [
            ["N en NO₃⁻", "+5"],
            ["H en CaH₂", "−1"],
            ["O en Na₂O₂", "−1"],
        ],
    ),
    radicales: family(
        "Iones y radicales",
        "Reconoce los iones poliatómicos y sus cargas.",
        "Un ion poliatómico se conserva como grupo al formular una sal. Aprende su nombre y carga juntos. Nitrato y nitrito tienen la misma carga, pero el nitrito tiene un oxígeno menos. En algunos textos escolares estos grupos se llaman radicales.",
        [
            ["NO₃⁻", "nitrato"],
            ["NO₂⁻", "nitrito"],
            ["SO₄²⁻", "sulfato"],
            ["SO₃²⁻", "sulfito"],
            ["OH⁻", "hidróxido"],
            ["CO₃²⁻", "carbonato"],
            ["PO₄³⁻", "fosfato"],
            ["NH₄⁺", "amonio"],
            ["ClO⁻", "hipoclorito"],
            ["ClO₄⁻", "perclorato"],
        ],
        [
            ["ClO₂⁻", "clorito"],
            ["ClO₃⁻", "clorato"],
            ["HCO₃⁻", "hidrogenocarbonato", "bicarbonato"],
        ],
    ),
    oxidos: family(
        "Óxidos metálicos y no metálicos",
        "Compara óxidos de metales y no metales.",
        "Si el otro elemento es un metal, el óxido es metálico. Si es un no metal, es no metálico. En estos óxidos el oxígeno vale −2. Na₂O y CaO son básicos y forman hidróxidos con agua. CO₂ y SO₃ son ácidos y forman oxoácidos con agua. Usa Stock para los metales y prefijos para los no metales. Hay excepciones como el óxido anfótero Al₂O₃.",
        [
            ["Na2O", "óxido de sodio"],
            ["CaO", "óxido de calcio"],
            ["CO2", "dióxido de carbono"],
            ["SO3", "trióxido de azufre"],
            ["Fe2O3", "óxido de hierro(III)"],
            ["SO2", "dióxido de azufre"],
            ["N2O5", "pentóxido de dinitrógeno", "pentaóxido de dinitrógeno"],
        ],
        [
            ["BaO", "óxido de bario"],
            ["SrO", "óxido de estroncio"],
            ["Cl2O7", "heptóxido de dicloro", "heptaóxido de dicloro"],
        ],
    ),
    peroxidos: family(
        "Peróxidos y superóxidos",
        "Distingue O²⁻, O₂²⁻ y O₂⁻.",
        "Conserva el grupo O₂. En un peróxido suma −2 y cada O vale −1. En un superóxido suma −1 y el promedio por O es −½. Compara Na₂O₂ con NaO₂. El litio y el rubidio, como el sodio, aportan +1. El bario y el estroncio aportan +2. El subíndice 2 por sí solo no identifica un peróxido.",
        [
            ["Na2O2", "peróxido de sodio"],
            ["NaO2", "superóxido de sodio"],
            ["KO2", "superóxido de potasio"],
            ["CaO2", "peróxido de calcio"],
            ["H2O2", "peróxido de hidrógeno", "agua oxigenada"],
        ],
        [
            ["Li2O2", "peróxido de litio"],
            ["RbO2", "superóxido de rubidio"],
            ["BaO2", "peróxido de bario"],
        ],
    ),
    hidruros: family(
        "Hidruros",
        "Diferencia hidruros metálicos y covalentes.",
        "En los hidruros metálicos H vale −1. En los covalentes de esta lista, cuenta los H con prefijos o aprende el nombre común. Escribe el elemento central primero.",
        [
            ["NaH", "hidruro de sodio"],
            ["CaH2", "hidruro de calcio"],
            ["MgH2", "hidruro de magnesio"],
            ["NH3", "trihidruro de nitrógeno", "amoníaco"],
            ["CH4", "tetrahidruro de carbono", "metano"],
            ["PH3", "trihidruro de fósforo", "fosfano", "fosfina"],
        ],
        [
            ["KH", "hidruro de potasio"],
            ["BaH2", "hidruro de bario"],
            ["GeH4", "tetrahidruro de germanio", "germano"],
        ],
    ),
    hidroxidos: family(
        "Bases e hidróxidos",
        "Reconoce una base y equilibra el metal con grupos OH⁻.",
        "Una base puede aceptar H⁺. Al disolverse, NaOH libera OH⁻, que acepta H⁺ y forma agua. El amoníaco (NH₃) acepta H⁺ y forma NH₄⁺ aunque no contiene OH. En cambio, HCl y HNO₃ son ácidos que donan H⁺ al agua. En los hidróxidos cada OH aporta −1. Para Fe³⁺ necesitas tres grupos y escribes Fe(OH)₃. Indica el estado del metal con un romano si tiene varios estados habituales.",
        [
            ["KOH", "hidróxido de potasio"],
            ["Ca(OH)2", "hidróxido de calcio"],
            ["Al(OH)3", "hidróxido de aluminio"],
            ["Fe(OH)2", "hidróxido de hierro(II)"],
            ["Fe(OH)3", "hidróxido de hierro(III)"],
        ],
        [
            ["Ba(OH)2", "hidróxido de bario"],
            ["Ni(OH)2", "hidróxido de níquel(II)"],
            ["Sr(OH)2", "hidróxido de estroncio"],
        ],
        "Stock",
    ),
    hidracidos: family(
        "Hidrácidos",
        "Distingue el gas de su disolución acuosa.",
        "HCl(g) se llama cloruro de hidrógeno. Al disolverlo en agua se escribe HCl(ac) y se llama ácido clorhídrico. Para el ácido usa la raíz del no metal y la terminación -hídrico.",
        [
            ["HCl(g)", "cloruro de hidrógeno"],
            ["HCl(ac)", "ácido clorhídrico"],
            ["HBr(ac)", "ácido bromhídrico"],
            ["HF(ac)", "ácido fluorhídrico"],
            ["H2S(ac)", "ácido sulfhídrico"],
        ],
        [
            ["HI(ac)", "ácido yodhídrico", "ácido iodhídrico"],
            ["H2Se(ac)", "ácido selenhídrico"],
            ["HBr(g)", "bromuro de hidrógeno"],
        ],
    ),
    oxoacidos: family(
        "Oxácidos u oxoácidos",
        "Convierte -ito en -oso y -ato en -ico.",
        "Añade tantos H⁺ como cargas negativas tenga el oxoanión. Conserva hipo- y per-. En la serie del cloro, al aumentar el oxígeno, pasa de hipocloroso a cloroso, clórico y perclórico.",
        [
            ["HClO", "ácido hipocloroso"],
            ["HClO2", "ácido cloroso"],
            ["HClO3", "ácido clórico"],
            ["HClO4", "ácido perclórico"],
            ["H2SO3", "ácido sulfuroso"],
            ["H2SO4", "ácido sulfúrico"],
            ["HNO3", "ácido nítrico"],
            ["H3PO4", "ácido fosfórico"],
        ],
        [
            ["HBrO3", "ácido brómico"],
            ["HBrO", "ácido hipobromoso"],
            ["HIO3", "ácido yódico", "ácido iódico"],
        ],
    ),
    binarias: family(
        "Sales binarias",
        "Combina un metal y un anión terminado en -uro.",
        "El cloruro, bromuro y fluoruro valen −1. El sulfuro vale −2. Compensa la carga con el metal y reduce los subíndices a la menor proporción entera.",
        [
            ["NaCl", "cloruro de sodio"],
            ["CaF2", "fluoruro de calcio"],
            ["Al2S3", "sulfuro de aluminio"],
            ["CuBr", "bromuro de cobre(I)"],
            ["FeCl3", "cloruro de hierro(III)"],
        ],
        [
            ["MgBr2", "bromuro de magnesio"],
            ["FeBr3", "bromuro de hierro(III)"],
            ["ZnS", "sulfuro de zinc", "sulfuro de cinc"],
        ],
        "Stock",
    ),
    oxisales: family(
        "Oxisales",
        "Relaciona cada oxoácido con su sal.",
        "Sustituye los H ácidos por cationes. De ácido sulfúrico se obtiene sulfato y de ácido sulfuroso, sulfito. Mantén la carga del grupo y usa paréntesis cuando se repita.",
        [
            ["Na2SO4", "sulfato de sodio"],
            ["Na2SO3", "sulfito de sodio"],
            ["Al2(SO4)3", "sulfato de aluminio"],
            ["Ca3(PO4)2", "fosfato de calcio"],
            ["Fe(NO3)2", "nitrato de hierro(II)"],
        ],
        [
            ["K2CO3", "carbonato de potasio"],
            ["Mg3(PO4)2", "fosfato de magnesio"],
            ["Cu3(PO4)2", "fosfato de cobre(II)"],
        ],
        "Stock",
    ),
    acidas: family(
        "Sales ácidas",
        "Identifica el hidrógeno que conserva el anión.",
        "Si el anión conserva H ionizable, usa hidrogeno- o dihidrogeno-. HSO₄⁻ y H₂PO₄⁻ tienen carga −1. HPO₄²⁻ tiene carga −2.",
        [
            ["NaHCO3", "hidrogenocarbonato de sodio", "bicarbonato de sodio"],
            ["KHSO4", "hidrogenosulfato de potasio", "bisulfato de potasio"],
            ["NaH2PO4", "dihidrogenofosfato de sodio"],
            ["Na2HPO4", "hidrogenofosfato de sodio", "hidrogenofosfato de disodio"],
            ["Ca(HCO3)2", "hidrogenocarbonato de calcio", "bicarbonato de calcio"],
        ],
        [
            ["KHCO3", "hidrogenocarbonato de potasio", "bicarbonato de potasio"],
            ["NaHSO4", "hidrogenosulfato de sodio", "bisulfato de sodio"],
            ["KH2PO4", "dihidrogenofosfato de potasio"],
        ],
    ),
    basicas: family(
        "Sales básicas",
        "Reconoce OH⁻ junto a otro anión.",
        "Cuenta ambos aniones. En MgCl(OH), un cloruro y un hidróxido compensan el +2 del magnesio. Nombra ambos grupos. También se admite la forma tradicional con hidroxi-.",
        [
            ["MgCl(OH)", "cloruro hidróxido de magnesio", "hidroxicloruro de magnesio", "cloruro básico de magnesio"],
            ["CaCl(OH)", "cloruro hidróxido de calcio", "hidroxicloruro de calcio"],
            ["Cu2Cl(OH)3", "cloruro trihidróxido de dicobre", "trihidroxicloruro de dicobre"],
            ["AlCl(OH)2", "cloruro dihidróxido de aluminio", "dihidroxicloruro de aluminio"],
            ["Cu2Br(OH)3", "bromuro trihidróxido de dicobre", "trihidroxibromuro de dicobre"],
        ],
        [
            ["PbCl(OH)", "cloruro hidróxido de plomo(II)", "hidroxicloruro de plomo(II)"],
            ["MgBr(OH)", "bromuro hidróxido de magnesio", "hidroxibromuro de magnesio"],
            ["AlCl2(OH)", "dicloruro hidróxido de aluminio", "hidroxidicloruro de aluminio"],
        ],
    ),
    dobles: family(
        "Sales dobles",
        "Equilibra dos cationes con un mismo anión.",
        "Suma las cargas positivas de los dos cationes. K⁺ y Al³⁺ requieren dos SO₄²⁻. Escribe primero el catión alcalino y omite el agua de cristalización.",
        [
            ["KAl(SO4)2", "sulfato doble de aluminio y potasio"],
            ["NaAl(SO4)2", "sulfato doble de aluminio y sodio"],
            ["KCr(SO4)2", "sulfato doble de cromo(III) y potasio"],
            ["KMgCl3", "cloruro doble de magnesio y potasio"],
            ["K2Ca(SO4)2", "sulfato doble de calcio y potasio"],
        ],
        [
            ["KFe(SO4)2", "sulfato doble de hierro(III) y potasio"],
            ["K2Mg(SO4)2", "sulfato doble de magnesio y potasio"],
            ["NaFe(SO4)2", "sulfato doble de hierro(III) y sodio"],
        ],
    ),
    hidratos: family(
        "Hidratos",
        "Lee el agua de cristalización después del punto.",
        "El número después de · cuenta moléculas de agua por unidad de sal. Usa mono-, di-, tri-, tetra-, penta-, hexa-, hepta-, octa-, nona- y deca- para las cantidades del 1 al 10.",
        [
            ["CuSO4·5H2O", "sulfato de cobre(II) pentahidratado", "sulfato cúprico pentahidratado"],
            ["CaSO4·2H2O", "sulfato de calcio dihidratado"],
            ["MgSO4·7H2O", "sulfato de magnesio heptahidratado"],
            ["Na2CO3·10H2O", "carbonato de sodio decahidratado"],
            ["CoCl2·6H2O", "cloruro de cobalto(II) hexahidratado"],
        ],
        [
            ["FeSO4·7H2O", "sulfato de hierro(II) heptahidratado", "sulfato ferroso heptahidratado"],
            ["CaCl2·2H2O", "cloruro de calcio dihidratado"],
            ["MgCl2·6H2O", "cloruro de magnesio hexahidratado"],
        ],
    ),
} as const;
export type Family = keyof typeof modules;
export const families = Object.keys(modules) as Family[];
export const systems = ["Sistemática", "Stock", "Tradicional"] as const;
export const comparisons = catalog
    .filter((c) => c.systematic && c.stock && c.classic)
    .map((c) => ({
        formula: c.formula,
        names: [c.systematic!, c.stock!, c.classic!],
    }));
export const examSystems = [
    [
        ["PCl5", "pentacloruro de fósforo"],
        ["SF6", "hexafluoruro de azufre"],
        ["PCl3", "tricloruro de fósforo"],
    ],
    [
        ["SnBr4", "bromuro de estaño(IV)"],
        ["CuBr2", "bromuro de cobre(II)"],
        ["FeF2", "fluoruro de hierro(II)"],
    ],
    [
        ["FeBr2", "bromuro ferroso"],
        ["CuI", "yoduro cuproso", "ioduro cuproso"],
        ["SnBr2", "bromuro estañoso"],
    ],
] as const;
export function formula(text: string) {
    return text.includes(" ") ? text : displayFormula(text);
}

export const assignments: Record<string, string> = {
    "O en O₂": "Es oxígeno elemental. El subíndice 2 cuenta átomos.",
    "Fe en Fe³⁺": "Un solo átomo lleva toda la carga del ion, +3.",
    "Na en NaCl": "El sodio pertenece al grupo 1.",
    "Ca en CaO": "El calcio pertenece al grupo 2.",
    "H en H₂O": "2x − 2 = 0. Los dos H compensan al O.",
    "H en NaH": "Es un hidruro metálico. +1 + x = 0.",
    "O en H₂O₂": "Es un peróxido. 2(+1) + 2x = 0.",
    "O en OF₂": "El flúor vale −1. x + 2(−1) = 0.",
    "S en SO₄²⁻": "La suma es −2. x + 4(−2) = −2.",
    "N en NH₄⁺": "La suma es +1. x + 4(+1) = +1.",
    "N en NO₃⁻": "La suma es −1. x + 3(−2) = −1.",
    "H en CaH₂": "Es un hidruro metálico. +2 + 2x = 0.",
    "O en Na₂O₂": "Es un peróxido. 2(+1) + 2x = 0.",
};
