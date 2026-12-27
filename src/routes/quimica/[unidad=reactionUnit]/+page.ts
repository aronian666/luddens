import type { PageLoad } from "./$types";
export const load: PageLoad = ({ params }) => ({ unitId: params.unidad } as const);
