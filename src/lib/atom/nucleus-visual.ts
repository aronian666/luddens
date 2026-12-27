import { Color, InstancedMesh, Matrix4, MeshStandardMaterial, SphereGeometry } from "three";
import type { PeriodicAtom } from "./elements.js";

const protonColor = new Color("#ffaa66");
const neutronColor = new Color("#73bcdf");
const spread = 0.56;

function particleRadius(mass: number) {
    return Math.min(0.18, 0.44 / Math.cbrt(mass));
}

export function nucleusRadius(mass: number) {
    return particleRadius(mass) + (mass === 1 ? 0 : spread * Math.cbrt((mass - 0.5) / mass));
}

export class NucleusResources {
    readonly #geometry = new SphereGeometry(1, 16, 12);
    readonly #material = new MeshStandardMaterial({ roughness: 0.45 });

    create(atom: Pick<PeriodicAtom, "mass" | "protons">) {
        const nucleus = new InstancedMesh(this.#geometry, this.#material, atom.mass);
        const radius = particleRadius(atom.mass);
        const matrix = new Matrix4().makeScale(radius, radius, radius);
        for (let i = 0; i < atom.mass; i++) {
            const fraction = (i + 0.5) / atom.mass;
            const y = 1 - 2 * fraction;
            const angle = i * 2.39996;
            const distance = atom.mass === 1 ? 0 : spread * Math.cbrt(fraction);
            const radial = Math.sqrt(1 - y * y);
            const proton =
                Math.floor(((i + 1) * atom.protons) / atom.mass) !== Math.floor((i * atom.protons) / atom.mass);
            nucleus.setMatrixAt(
                i,
                matrix.setPosition(
                    Math.cos(angle) * radial * distance,
                    y * distance,
                    Math.sin(angle) * radial * distance,
                ),
            );
            nucleus.setColorAt(i, proton ? protonColor : neutronColor);
        }
        return nucleus;
    }

    dispose() {
        this.#geometry.dispose();
        this.#material.dispose();
    }
}
