import {
    Color,
    Group,
    MathUtils,
    Matrix4,
    MeshToonMaterial,
    OrthographicCamera,
    Scene,
    Vector3,
    WebGLRenderer,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { type Atom } from "./atom.js";
import { periodicCatalog } from "./elements.js";
import { AtomModelVisual, OrbitalSceneResources, type OrbitalRepresentation } from "./model-visual.js";
import { addAtomLighting } from "./scene-lighting.js";

export type GuidedFocus = "atom" | "nucleus" | "protons" | "neutrons" | "electrons";

export function electronShells(atom: Atom, visibleKeys?: readonly string[]) {
    const counts: number[] = [];
    const sample = periodicCatalog[atom.protons - 1].withComposition(atom.mass, atom.charge);
    for (const orbital of sample.occupiedOrbitals) {
        if (visibleKeys && !visibleKeys.includes(orbital.key)) continue;
        counts[orbital.n] = (counts[orbital.n] ?? 0) + orbital.electrons;
    }
    return counts.flatMap((count, n) =>
        count
            ? [
                  {
                      radius: 0.62 + 0.65 * n,
                      angles: Array.from({ length: count }, (_, i) => (i * 2 * Math.PI) / count + n * 0.72),
                  },
              ]
            : [],
    );
}

const proton = 0xffaa66;
const duration = 5.2;
const { smoothstep, lerp } = MathUtils;

export class GuidedVisual {
    readonly #scene = new Scene();
    readonly #camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 1000);
    readonly #controls: OrbitControls;
    readonly #observer: ResizeObserver;
    readonly #motion = matchMedia("(prefers-reduced-motion: no-preference)");
    readonly #resources = new OrbitalSceneResources();
    readonly #toon = new MeshToonMaterial();
    readonly #matrix = new Matrix4();
    readonly #position = new Vector3();
    readonly #color = new Color();
    #models: ReturnType<GuidedVisual["build"]>[] = [];
    #exploring = false;
    #focus: GuidedFocus = "atom";
    #playing = false;
    #cue?: string;
    #elapsed?: number;
    #lastAtom?: Atom;
    #addedNeutron = false;
    #frame = 0;
    #observation?: number;
    #aspect = 1;
    #stageHeight = 1;

    static create(canvas: HTMLCanvasElement, stage: HTMLElement) {
        let renderer: WebGLRenderer;
        try {
            const context = canvas.getContext("webgl2", { alpha: true, antialias: true });
            if (!context) return;
            renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true });
        } catch {
            return;
        }
        return new GuidedVisual(renderer, stage);
    }

    private constructor(
        private readonly renderer: WebGLRenderer,
        stage: HTMLElement,
    ) {
        const canvas = renderer.domElement;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.#camera.position.z = 500;
        this.#controls = new OrbitControls(this.#camera, canvas);
        this.#controls.enablePan = this.#controls.enableZoom = false;
        this.#controls.rotateSpeed = 0.65;
        this.#controls.addEventListener("change", this.#render);
        this.#motion.addEventListener("change", this.#playback);
        addAtomLighting(this.#scene);
        this.#observer = new ResizeObserver(() => {
            const { clientWidth: width, clientHeight: height } = stage;
            if (!width || !height) return;
            this.#aspect = width / height;
            this.#stageHeight = height;
            // Keep the model between the two control strips, even when they wrap.
            renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
            renderer.setViewport(stage.offsetLeft, canvas.clientHeight - stage.offsetTop - height, width, height);
            this.#render();
        });
        this.#observer.observe(canvas);
        this.#observer.observe(stage);
    }

    private build(atom: Atom) {
        const root = new Group();
        const sample = periodicCatalog[atom.protons - 1].withComposition(atom.mass, atom.charge);
        const orbitals = sample.occupiedOrbitals;
        const model = new AtomModelVisual(this.#resources, true);
        model.update(sample, orbitals, "surface");
        const nucleus = model.nucleus!;
        const material = nucleus.material;
        // Always pose the real instances from their original lab coordinates, never from the previous frame.
        const particles = Array.from({ length: atom.mass }, (_, i) => {
            const color = new Color();
            nucleus.getColorAt(i, color);
            nucleus.getMatrixAt(i, this.#matrix);
            const position = new Vector3().setFromMatrixPosition(this.#matrix);
            const kind = color.getHex() === proton ? "protons" : "neutrons";
            return { color, kind, position, radius: this.#matrix.elements[0] };
        });
        const incoming = particles
            .filter((p) => p.kind === "neutrons")
            .sort((a, b) => b.position.y + b.position.z - a.position.y - a.position.z)[0];
        root.add(model.object);
        this.#scene.add(root);
        const families = {
            all: orbitals,
            s: orbitals.filter((o) => o.l === 0),
            p: orbitals.filter((o) => o.l === 1),
        };
        return { atom, sample, families, model, root, nucleus, particles, incoming, material };
    }

    show(
        samples: readonly Atom[],
        focus: GuidedFocus,
        exploring: boolean,
        mode: OrbitalRepresentation,
        family: "all" | "s" | "p",
        playing: boolean,
        cue: string,
        visibleKeys?: readonly string[],
        referenceKeys?: readonly string[],
    ) {
        if (cue !== this.#cue) {
            this.#cue = cue;
            this.#elapsed = undefined;
        }
        this.#playing = playing;
        this.#focus = focus;
        if (!exploring) {
            const atom = samples.at(-1)!;
            const previous = samples.length === 2 ? samples[0] : this.#lastAtom;
            // Retain the transition for replays, ignoring changes in the exploration sandbox.
            if (previous && (previous.protons !== atom.protons || previous.neutrons !== atom.neutrons)) {
                this.#addedNeutron = previous.protons === atom.protons && previous.neutrons + 1 === atom.neutrons;
            }
            this.#lastAtom = atom;
        }
        if (exploring !== this.#exploring) {
            if (exploring) this.#controls.saveState();
            else this.#controls.reset();
            this.#exploring = exploring;
        }
        if (samples.length !== this.#models.length || samples.some((atom, i) => atom !== this.#models[i].atom)) {
            this.#clear();
            this.#models = samples.map((atom) => this.build(atom));
        }
        for (const { model, sample, families, nucleus, material } of this.#models) {
            const keys = model === this.#models.at(-1)?.model ? visibleKeys : referenceKeys;
            const orbitals = keys ? families.all.filter((o) => keys.includes(o.key)) : families[family];
            model.update(sample, orbitals, mode);
            model.fitVisibleOrbitals(!!keys);
            nucleus.material = mode === "surface" ? this.#toon : material;
        }
        this.#playback();
    }

    showObservation(frame: number | undefined) {
        if (this.#observation === frame) return;
        this.#observation = frame;
        this.#render();
    }

    #playback = () => {
        cancelAnimationFrame(this.#frame);
        if (!this.#motion.matches) this.#elapsed = duration;
        const run = this.#playing && !this.#exploring && this.#elapsed !== duration;
        // A cue that hasn't played yet has a fully visible, static preview.
        if (run) this.#elapsed ??= 0;
        this.#render();
        if (!run) return;

        const start = performance.now() - this.#elapsed! * 1000;
        const tick = (now: number) => {
            this.#elapsed = MathUtils.clamp((now - start) / 1000, 0, duration);
            this.#render();
            if (this.#elapsed < duration) this.#frame = requestAnimationFrame(tick);
        };
        this.#frame = requestAnimationFrame(tick);
    };

    #poseNucleus(index: number, time: number, assemble: boolean) {
        const { particles, nucleus, incoming } = this.#models[index];
        const highlight = this.#focus === "protons" || this.#focus === "neutrons";
        const emphasis = smoothstep(time, 1.1, 2.3);
        const pulse = emphasis * (1 - smoothstep(time, 2.6, 4.3));
        const insert =
            this.#addedNeutron &&
            index === this.#models.length - 1 &&
            (this.#focus === "neutrons" || this.#focus === "nucleus");
        particles.forEach((particle, i) => {
            const { color, kind, position, radius } = particle;
            const selected = kind === this.#focus;
            const delay = (i / particles.length) * 0.65;
            const placing = assemble && selected;
            let scale = placing ? smoothstep(time, delay * 3, delay * 3 + 0.65) : 1;
            this.#position.copy(position);
            if (insert && particle === incoming) {
                // Bring one of the target's neutrons into place without adding a duplicate.
                const travel = smoothstep(time, 1.7, 3.6);
                this.#position.set(0.4, 0.4, 0.28).lerp(position, travel);
                this.#position.z += 0.1 * Math.sin(Math.PI * travel);
                scale = smoothstep(time, 1.25, 1.85) * (1.15 - 0.15 * travel);
            }
            if (selected) scale *= 1 + 0.17 * pulse;
            const size = radius * scale;
            nucleus.setMatrixAt(i, this.#matrix.makeScale(size, size, size).setPosition(this.#position));
            const brightness = highlight && !selected ? lerp(1, 0.13, emphasis) : 1;
            nucleus.setColorAt(i, this.#color.copy(color).multiplyScalar(brightness));
        });
        nucleus.instanceMatrix.needsUpdate = true;
        if (nucleus.instanceColor) nucleus.instanceColor.needsUpdate = true;
    }

    #render = () => {
        const camera = this.#camera;
        const count = this.#models.length;
        if (!count) return;
        const time = this.#exploring ? duration : (this.#elapsed ?? duration);
        const electrons = this.#focus === "electrons";
        const full = this.#focus === "atom" || electrons;
        const compare = count > 1;
        const reveal = !compare && this.#focus === "atom";
        const approach = !compare && !full && (this.#focus === "protons" || this.#addedNeutron);
        const inner = Math.max(...this.#models.map(({ model }) => model.nucleusRadius)) * 1.12;
        const outer = Math.max(inner, ...this.#models.map(({ model }) => model.visibleRadiusPm * 1.12));
        let wide = full ? 1 : 0;
        if (reveal) wide = smoothstep(time, 0.9, 2.8);
        if (approach) wide = 1 - smoothstep(time, 0, 1.45);
        const radius = inner * (outer / inner) ** wide;
        const height = radius * Math.max(1, count / this.#aspect);
        camera.position.setLength(Math.max(500, outer * 2));
        camera.far = camera.position.length() * 2;
        camera.top = height;
        camera.bottom = -height;
        camera.right = height * this.#aspect;
        camera.left = -camera.right;
        camera.updateProjectionMatrix();

        const separation = smoothstep(time, 0, 2.1);
        const turn = smoothstep(time, 0, duration);
        const envelope = electrons && !compare ? smoothstep(time, 0, 1.35) : (wide * radius) / outer;
        // Each lab frame is a new observation, not a trajectory between positions.
        const sampleTime = time - 2.1;
        const sampleFrame =
            electrons && sampleTime >= 0 ? (this.#observation ?? Math.floor(sampleTime / 0.4)) : undefined;
        this.#resources.sampleMaterial.opacity = 0.96 * smoothstep(sampleTime, 0, 0.5);
        const markerPixels = this.#observation === undefined ? 2.45 : 3.6;
        const markerRadius = Math.min((markerPixels * 2 * height) / this.#stageHeight, 0.023 * radius);
        this.#models.forEach(({ root, model }, i) => {
            // Offset along the camera's horizontal axis so rotation never swaps the samples.
            root.position.set((2 * i + 1 - count) * radius * separation, 0, 0).applyQuaternion(camera.quaternion);
            // The reference moves at full size; reveal its partner once there is room beside it.
            const appearance = i === 0 ? 1 : smoothstep(time, 1.05, 2.1);
            root.visible = appearance > 0;
            root.scale.setScalar(appearance);
            root.rotation.y = 1.05 * Math.sin(Math.PI * turn);
            model.orbitalLayer.visible = envelope > 0;
            model.orbitalLayer.scale.setScalar(envelope);
            model.showSamples(sampleFrame, markerRadius);
            this.#poseNucleus(i, time, !compare && !this.#models[i].atom.electrons);
        });
        this.renderer.render(this.#scene, camera);
    };

    #clear() {
        for (const { root, model } of this.#models) {
            this.#scene.remove(root);
            model.dispose();
        }
        this.#models = [];
    }

    dispose() {
        cancelAnimationFrame(this.#frame);
        this.#observer.disconnect();
        this.#motion.removeEventListener("change", this.#playback);
        this.#controls.removeEventListener("change", this.#render);
        this.#controls.dispose();
        this.#clear();
        this.#resources.dispose();
        this.#toon.dispose();
        this.renderer.dispose();
    }
}
