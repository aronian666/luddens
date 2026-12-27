import {
    BoxGeometry,
    Color,
    Group,
    InstancedMesh,
    Matrix4,
    Mesh,
    MeshBasicMaterial,
    MeshStandardMaterial,
    MeshToonMaterial,
    SphereGeometry,
    Vector3,
    type BufferGeometry,
    type Data3DTexture,
} from "three";
import { periodicCatalog, type Orbital, type PeriodicAtom } from "./elements.js";
import { orbitalFamilies } from "./orbital-colors.js";
import { NucleusResources, nucleusRadius } from "./nucleus-visual.js";
import { pOrbitalSurface } from "./p-orbital-surface.js";
import { angularAmplitude, effectiveCharge, lobeRadius, OrbitalRadialModel } from "./orbital-cloud.js";
import { orbitalDensityMaterial, orbitalDensityTexture } from "./orbital-density.js";

export type OrbitalRepresentation = "surface" | "density";

const nucleusDisplayScale = 12;
const defaultViewDirection = new Vector3(0.18, 0.24, 1).normalize();
const front = new Vector3(0, 0, 1);
const white = new Color("#fff");
const sampleColors = orbitalFamilies.map((family) => new Color(family.color).lerp(white, 0.55));

type ScreenedOrbital = { orbital: Orbital; charge: number };

export class OrbitalSceneResources {
    readonly nuclei = new NucleusResources();
    readonly volumeGeometry = new BoxGeometry(1, 1, 1);
    readonly sampleGeometry = new SphereGeometry(1, 10, 8);
    readonly sampleMaterial = new MeshBasicMaterial({
        color: "#fff",
        transparent: true,
        opacity: 0.96,
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
    });
    readonly radial = new OrbitalRadialModel();
    readonly #surfaces = new Map<string, BufferGeometry>();

    surface(orbital: Orbital) {
        const key = orbital.l + ":" + orbital.axis;
        const cached = this.#surfaces.get(key);
        if (cached) return cached;

        if (orbital.l === 1) {
            const geometry = pOrbitalSurface(orbital.axis);
            this.#surfaces.set(key, geometry);
            return geometry;
        }

        const geometry = new SphereGeometry(1, 48, 32);
        const positions = geometry.getAttribute("position");
        const amplitudes = Array.from({ length: positions.count }, (_, i) =>
            Math.abs(angularAmplitude(orbital, positions.getX(i), positions.getY(i), positions.getZ(i))),
        );
        const peak = Math.max(...amplitudes);
        for (let i = 0; i < positions.count; i++) {
            const scale = lobeRadius(amplitudes[i], peak);
            positions.setXYZ(i, positions.getX(i) * scale, positions.getY(i) * scale, positions.getZ(i) * scale);
        }
        geometry.computeVertexNormals();
        this.#surfaces.set(key, geometry);
        return geometry;
    }

    dispose() {
        for (const geometry of this.#surfaces.values()) geometry.dispose();
        this.nuclei.dispose();
        this.volumeGeometry.dispose();
        this.sampleGeometry.dispose();
        this.sampleMaterial.dispose();
    }
}

export class AtomModelVisual {
    readonly object = new Group();
    readonly #surfaces = new Group();
    readonly orbitalLayer = new Group();
    readonly #meshes = new Map<string, Mesh<BufferGeometry, MeshStandardMaterial | MeshToonMaterial>>();
    readonly #volumeMaterial = orbitalDensityMaterial();
    readonly #volume: Mesh;
    #texture?: Data3DTexture;
    #nucleus?: InstancedMesh;
    #composition?: PeriodicAtom;
    #visibleOrbitals?: readonly Orbital[];
    #screened: readonly ScreenedOrbital[] = [];
    #picometersPerUnit = 1;
    #radiusPm = 0;
    #sampleFrame?: number;
    #sampleRadius?: number;
    #markers?: InstancedMesh;

    constructor(
        readonly resources: OrbitalSceneResources,
        private readonly illustrated = false,
    ) {
        this.#volume = new Mesh(resources.volumeGeometry, this.#volumeMaterial);
        this.orbitalLayer.add(this.#surfaces, this.#volume);
        this.object.add(this.orbitalLayer);
        this.object.quaternion.setFromUnitVectors(defaultViewDirection, front);
    }

    get nucleus() {
        return this.#nucleus;
    }
    get radiusPm() {
        return this.#radiusPm;
    }
    #fitSelection = false;
    get visibleRadiusPm() {
        if (!this.#fitSelection) return this.radiusPm;
        return (
            this.#screened.reduce(
                (max, { orbital, charge }) => Math.max(max, this.resources.radial.extent(orbital) / charge),
                0,
            ) * this.#picometersPerUnit
        );
    }
    fitVisibleOrbitals(enabled: boolean) {
        this.#fitSelection = enabled;
        const radius = this.visibleRadiusPm;
        // A magnified inner orbital must remain visible around the illustrative nucleus.
        const scale = enabled && radius ? Math.min(nucleusDisplayScale, radius * 0.2) : nucleusDisplayScale;
        this.#nucleus?.scale.setScalar(scale);
    }
    get nucleusRadius() {
        return nucleusRadius(this.#composition?.mass ?? 1) * (this.#nucleus?.scale.x ?? nucleusDisplayScale);
    }

    update(atom: PeriodicAtom, orbitals: readonly Orbital[], representation: OrbitalRepresentation) {
        const elementChanged = this.#composition?.protons !== atom.protons;
        const electronsChanged = elementChanged || this.#composition?.charge !== atom.charge;
        if (this.#composition !== atom) this.#makeNucleus(atom);

        if (elementChanged) {
            const reference = periodicCatalog[atom.protons - 1];
            this.#picometersPerUnit = reference.covalentRadiusPm / this.resources.radial.atomExtent(reference);
        }
        if (electronsChanged) {
            this.#radiusPm = this.resources.radial.atomExtent(atom) * this.#picometersPerUnit;
        }
        if (electronsChanged || this.#visibleOrbitals !== orbitals) {
            this.#texture?.dispose();
            this.#texture = undefined;
            this.#visibleOrbitals = orbitals;
            this.#screened = orbitals.map((orbital) => ({ orbital, charge: effectiveCharge(atom, orbital) }));
            this.#sampleFrame = undefined;
        }
        this.#composition = atom;

        this.#surfaces.visible = representation === "surface";
        this.#volume.visible = representation === "density" && orbitals.length > 0;
        if (this.#surfaces.visible) this.#updateSurfaces(this.#screened);
        if (this.#volume.visible) {
            const outerExtent = this.#screened.reduce(
                (radius, { orbital, charge }) => Math.max(radius, this.resources.radial.extent(orbital) / charge),
                0,
            );
            const volumeRadius = 1.2 * outerExtent;
            this.#texture ??= orbitalDensityTexture(this.resources.radial, this.#screened, volumeRadius);
            this.#volume.scale.setScalar(2 * volumeRadius * this.#picometersPerUnit);
            this.#volumeMaterial.uniforms.density.value = this.#texture;
        }
    }

    showSamples(frame: number | undefined, radiusPm: number) {
        if (frame === undefined || !this.#screened.length) {
            if (this.#markers) this.#markers.visible = false;
            return;
        }
        if (this.#markers) this.#markers.visible = true;
        if (this.#sampleFrame === frame && this.#sampleRadius === radiusPm) return;
        this.#sampleFrame = frame;
        this.#sampleRadius = radiusPm;
        const count = this.#screened.reduce((sum, { orbital }) => sum + orbital.electrons, 0);
        if (!this.#markers || this.#markers.instanceMatrix.count < count) {
            this.#markers?.removeFromParent();
            this.#markers?.dispose();
            this.#markers = new InstancedMesh(this.resources.sampleGeometry, this.resources.sampleMaterial, count);
            this.#markers.frustumCulled = false;
            this.#markers.renderOrder = 10;
            this.object.add(this.#markers);
        }
        this.#markers.count = count;
        const matrix = new Matrix4().makeScale(radiusPm, radiusPm, radiusPm);
        let index = 0;
        for (const { orbital, charge } of this.#screened) {
            const scale = this.#picometersPerUnit / charge;
            const seed =
                Math.imul(frame + 1, 0x9e3779b9) ^
                Math.imul(this.#composition!.protons, 0x85ebca77) ^
                (orbital.n * 100 + orbital.l * 10 + orbital.axis);
            for (const position of this.resources.radial.positions(orbital, seed)) {
                matrix.setPosition(position.x * scale, position.y * scale, position.z * scale);
                this.#markers.setMatrixAt(index, matrix);
                this.#markers.setColorAt(index++, sampleColors[orbital.l]);
            }
        }
        this.#markers.instanceMatrix.needsUpdate = true;
        if (this.#markers.instanceColor) this.#markers.instanceColor.needsUpdate = true;
    }

    #updateSurfaces(orbitals: readonly ScreenedOrbital[]) {
        for (const mesh of this.#meshes.values()) mesh.visible = false;
        const sphericalOnly = orbitals.every(({ orbital }) => orbital.l === 0);
        const opacity = orbitals.length === 1 ? 0.86 : Math.max(0.26, 0.92 / Math.sqrt(orbitals.length));
        for (const { orbital, charge } of orbitals) {
            let mesh = this.#meshes.get(orbital.key);
            if (!mesh) {
                const color = orbitalFamilies[orbital.l].color;
                const shading = {
                    color,
                    emissive: color,
                    emissiveIntensity: 0.13,
                    transparent: true,
                    depthWrite: false,
                };
                const material = this.illustrated
                    ? new MeshToonMaterial(shading)
                    : new MeshStandardMaterial({ ...shading, roughness: 0.44 });
                mesh = new Mesh(this.resources.surface(orbital), material);
                mesh.renderOrder = orbital.l === 0 ? 0 : 1;
                this.#meshes.set(orbital.key, mesh);
                this.#surfaces.add(mesh);
            }
            mesh.visible = true;
            // A spherical contour can enclose the p lobes. Keep its envelope visible through them.
            mesh.material.opacity = orbital.l === 0 && !sphericalOnly ? 0.19 : opacity;
            mesh.scale.setScalar((this.resources.radial.extent(orbital) / charge) * this.#picometersPerUnit);
        }
    }

    #makeNucleus(atom: PeriodicAtom) {
        if (this.#nucleus) {
            this.#nucleus.removeFromParent();
            this.#nucleus.dispose();
        }
        const nucleus = this.resources.nuclei.create(atom);
        nucleus.scale.setScalar(nucleusDisplayScale);
        this.object.add(nucleus);
        this.#nucleus = nucleus;
    }

    dispose() {
        for (const mesh of this.#meshes.values()) mesh.material.dispose();
        this.#nucleus?.dispose();
        this.#markers?.dispose();
        this.#texture?.dispose();
        this.#volumeMaterial.dispose();
    }
}
