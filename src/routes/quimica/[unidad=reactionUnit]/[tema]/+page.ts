import { error } from "@sveltejs/kit";
import { lessons } from "#lib/chemistry/reaction-course.svelte.js";
import type { PageLoad } from "./$types";

export const load: PageLoad = ({ params }) => {
    const lesson = lessons(params.unidad).find(level => level.id === params.tema);
    if (!lesson) error(404, "Tema no encontrado");
    return { lesson, course: params.unidad } as const;
};
