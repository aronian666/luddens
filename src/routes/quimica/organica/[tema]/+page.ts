import { error } from "@sveltejs/kit";
import { lessons } from "#lib/organic/catalog.js";
import type { PageLoad } from "./$types";

export const load: PageLoad = ({ params }) => {
    const lesson = lessons.find(item => item.id === params.tema);
    if (!lesson) error(404, "Tema de orgánica no encontrado");
    return { lesson };
};
