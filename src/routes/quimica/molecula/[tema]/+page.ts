import { error } from "@sveltejs/kit";
import { lessons } from "#lib/molecule/guided/specimens.js";
import type { PageLoad } from "./$types";

export const load: PageLoad = ({ params }) => {
    const lesson = lessons.find((item) => item.id === params.tema);
    if (!lesson) error(404, "Tema de moléculas no encontrado");
    return { lesson };
};
