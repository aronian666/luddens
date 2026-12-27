import { resolve } from "$app/paths";

// Suggested connections between units. A learner can enter any branch directly.
export function chemistryMap() {
    const units = [
        { id: "atomo", title: "Dentro del átomo", href: resolve("/quimica/atomo"), from: [] },
        { id: "molecula", title: "Moléculas", href: resolve("/quimica/molecula"), from: ["atomo"] },
        { id: "organica", title: "Nomenclatura orgánica", href: resolve("/quimica/organica"), from: ["molecula"] },
        { id: "nomenclatura", title: "Nomenclatura inorgánica", href: resolve("/quimica/nomenclatura"), from: ["molecula"] },
        { id: "reacciones", title: "Reacciones", href: resolve("/quimica/[unidad=reactionUnit]", { unidad: "reacciones" }), from: ["molecula"] },
        { id: "moles", title: "Moles", href: resolve("/quimica/moles"), from: ["molecula"] },
        { id: "acidos", title: "Ácidos y bases", href: resolve("/quimica/acidos-bases"), from: ["nomenclatura", "reacciones"] },
        { id: "estequiometria", title: "Estequiometría", href: resolve("/quimica/[unidad=reactionUnit]", { unidad: "estequiometria" }), from: ["reacciones", "moles"] },
        { id: "soluciones", title: "Mezclas y soluciones", href: resolve("/quimica/soluciones"), from: ["moles", "molecula"] },
        { id: "gases", title: "Gases ideales", href: resolve("/quimica/gases"), from: ["moles"] },
        { id: "neutralizacion", title: "Neutralización", href: resolve("/quimica/neutralizacion"), from: ["acidos", "estequiometria", "soluciones"] },
    ] as const;
    return units.map(unit => ({
        ...unit,
        sources: unit.from.map(id => units.find(item => item.id === id)!),
    }));
}
export type UnitId = ReturnType<typeof chemistryMap>[number]["id"];
