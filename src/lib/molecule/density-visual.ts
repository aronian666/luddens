import {
	BackSide, Box3, BoxGeometry, Color, Data3DTexture, GLSL3, Group, LinearFilter, Mesh,
	RGBAFormat, ShaderMaterial, Sphere, Vector3
} from 'three';
import { densityGrid } from './density-grid.js';
import { densityContributions, type DensityContribution, type DensityLayer, type MolecularElectronDensity } from './electron-density.js';

export const densityColors: Readonly<Record<DensityContribution, string>> = {
	sigma: '#7bdbef', pi: '#bf99ff', pairs: '#ffc27a'
};
const colors = densityContributions.map(layer => new Color(densityColors[layer]));

export class ElectronDensityVisual {
	readonly group = new Group();
	readonly #geometry = new BoxGeometry(1, 1, 1);
	readonly #volumes: Mesh<BoxGeometry, ShaderMaterial>[] = [];
	#radius = 0.5;

	get radius() { return this.#radius; }

	setModel(model: MolecularElectronDensity) {
		this.clear();
		for (const orbitals of model.components) {
			const { density, grid, center, size } = densityGrid(orbitals);
			const data = new Uint8Array(grid[0] * grid[1] * grid[2] * 4);
			for (let i = 0, voxel = 0; i < data.length; i += 4, voxel += 3) {
				for (let channel = 0; channel < 3; channel++) {
					const value = density[voxel + channel];
					data[i + channel] = Math.round(255 * value / (1 + value));
				}
			}
			const texture = new Data3DTexture(data, ...grid);
			texture.format = RGBAFormat;
			texture.minFilter = texture.magFilter = LinearFilter;
			texture.needsUpdate = true;

			const volume = new Mesh(this.#geometry, densityMaterial(texture, size));
			volume.position.copy(center);
			volume.scale.copy(size);
			this.group.add(volume);
			this.#volumes.push(volume);
		}
		if (!this.#volumes.length) return;
		const bounds = new Box3().setFromObject(this.group).getBoundingSphere(new Sphere());
		this.group.position.copy(bounds.center).negate();
		// The outer grid margin holds faint tails. Frame the region with appreciable density.
		this.#radius = Math.max(0.5, bounds.radius * 0.8);
	}

	setLayer(layer: DensityLayer) {
		const channel = layer === 'total' ? -1 : densityContributions.indexOf(layer);
		for (const volume of this.#volumes) {
			const mask = volume.material.uniforms.mask.value as Vector3;
			if (channel < 0) mask.setScalar(1);
			else mask.setScalar(0).setComponent(channel, 1);
		}
	}

	clear() {
		this.group.clear();
		this.group.position.set(0, 0, 0);
		this.#radius = 0.5;
		for (const volume of this.#volumes) {
			volume.material.uniforms.density.value.dispose();
			volume.material.dispose();
		}
		this.#volumes.length = 0;
	}

	dispose() {
		this.clear();
		this.#geometry.dispose();
	}
}

function densityMaterial(density: Data3DTexture, size: Vector3) {
	return new ShaderMaterial({
		glslVersion: GLSL3,
		side: BackSide,
		transparent: true,
		depthWrite: false,
		uniforms: {
			density: { value: density }, size: { value: size }, mask: { value: new Vector3(1, 1, 1) },
			colors: { value: colors }
		},
		vertexShader: `
			uniform vec3 size;
			out vec3 boxPosition;
			out vec3 towardCamera;
			out vec3 lightStep;
			void main() {
				boxPosition = position;
				// Transform the orthographic view direction into the nonuniformly scaled box.
				mat3 viewToBox = transpose(mat3(modelViewMatrix));
				towardCamera = viewToBox * vec3(0.0, 0.0, 1.0) / (size * size);
				lightStep = viewToBox * vec3(-0.10, 0.14, 0.05) / (size * size);
				gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
			}
		`,
		fragmentShader: `
			precision highp sampler3D;
			uniform sampler3D density;
			uniform vec3 mask;
			uniform vec3 colors[3];
			in vec3 boxPosition;
			in vec3 towardCamera;
			in vec3 lightStep;
			out vec4 volumeColor;

			vec3 readDensity(vec3 point) {
				vec3 encoded = texture(density, point).rgb;
				return mask * encoded / max(1.0 - encoded, vec3(0.004));
			}

			void main() {
				vec3 signs = 2.0 * step(vec3(0.0), towardCamera) - 1.0;
				vec3 exitAt = (0.5 * signs - boxPosition) / (signs * max(abs(towardCamera), vec3(0.000001)));
				float distance = max(0.0, min(exitAt.x, min(exitAt.y, exitAt.z)));
				float stride = distance / 64.0;
				vec3 color = vec3(0.0);
				float opacity = 0.0;
				for (int i = 0; i < 64; i++) {
					vec3 point = boxPosition + (distance - (float(i) + 0.5) * stride) * towardCamera + 0.5;
					vec3 parts = readDensity(point);
					float amount = dot(parts, vec3(1.0));
					float alpha = 1.0 - exp(-2.9 * min(amount, 6.0) * stride);
					vec3 tint = (colors[0] * parts.r + colors[1] * parts.g + colors[2] * parts.b) / max(amount, 0.00001);
					float slope = amount - dot(readDensity(point + lightStep), vec3(1.0));
					float illumination = smoothstep(-0.3, 1.0, slope);
					vec3 shaded = mix(tint * 0.28, mix(tint, vec3(1.0), 0.55), illumination);
					tint = mix(tint * 0.62, shaded, smoothstep(0.12, 1.2, amount));
					color += (1.0 - opacity) * alpha * tint;
					opacity += (1.0 - opacity) * alpha;
					if (opacity > 0.995) break;
				}
				volumeColor = linearToOutputTexel(vec4(color / max(opacity, 0.00001), opacity));
			}
		`
	});
}
