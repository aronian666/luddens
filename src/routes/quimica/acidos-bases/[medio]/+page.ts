import { error } from "@sveltejs/kit";
import { media } from "#lib/chemistry/medium-balance.svelte.js";
import type { PageLoad } from "./$types";

export const load: PageLoad = ({ params }) => {
    const medium = media.find(m => m.id === params.medio);
    if (!medium) error(404, "Medio desconocido");
    return { medium };
};
