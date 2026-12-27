import { error } from "@sveltejs/kit";
import { path } from "#lib/nomenclature/guided/unit.svelte.js";
import type { PageLoad } from "./$types";

export const load: PageLoad = ({ params }) => {
    const lesson = path.find((item) => item.id === params.tema);
    if (!lesson) error(404, "Tema de nomenclatura no encontrado");
    return { lesson };
};
