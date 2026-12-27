import {
	BackSide, Color, Data3DTexture, GLSL3, LinearFilter, RGBAFormat, ShaderMaterial
} from 'three';
import type { Orbital } from './elements.js';
import { orbitalFamilies } from './orbital-colors.js';
import { angularAmplitude, type OrbitalRadialModel } from './orbital-cloud.js';

const gridSize = 40;
const radialSteps = 256;
type DensityOrbital = { orbital: Orbital; charge: number };
const familyColors = orbitalFamilies.map(family => new Color(family.color));

export function orbitalDensityTexture(radial: OrbitalRadialModel, orbitals: readonly DensityOrbital[], radius: number) {
	const distributions = new Map<string, { values: Float32Array; orbitals: Orbital[]; family: number }>();
	for (const { orbital, charge } of orbitals) {
		const key = orbital.n + ':' + orbital.l;
		let distribution = distributions.get(key);
		if (!distribution) {
			const weight = charge ** 3 * (2 * orbital.l + 1) / (4 * Math.PI);
			const values = Float32Array.from({ length: radialSteps + 1 }, (_, i) =>
				weight * radial.probabilityDensity(orbital, i / radialSteps * radius * charge));
			distribution = { values, orbitals: [], family: orbital.l };
			distributions.set(key, distribution);
		}
		distribution.orbitals.push(orbital);
	}
	const groups = [...distributions.values()];
	const coordinates = Array.from({ length: gridSize }, (_, i) => (i + .5) * 2 / gridSize - 1);
	const density = new Float32Array(gridSize ** 3 * 4);
	let peak = 0;
	let voxel = 0;
	for (const z of coordinates) {
		for (const y of coordinates) {
			for (const x of coordinates) {
				const distance = Math.sqrt(x * x + y * y + z * z);
				if (distance >= 1) { voxel++; continue; }

				const direction = distance || 1;
				const radialIndex = distance * radialSteps;
				const low = Math.floor(radialIndex);
				const fraction = radialIndex - low;
				const base = 4 * voxel++;
				const feather = Math.min(1, (1 - distance) * 8);
				let total = 0;
				for (const group of groups) {
					const radialDensity = group.values[low] * (1 - fraction) + group.values[low + 1] * fraction;
					let groupDensity = 0;
					for (const orbital of group.orbitals) {
						const angular = angularAmplitude(orbital, x / direction, y / direction, z / direction);
						groupDensity += orbital.electrons * radialDensity * angular ** 2;
					}
					const contribution = groupDensity * feather;
					density[base + group.family] += contribution;
					total += contribution;
				}
				peak = Math.max(peak, total);
			}
		}
	}

	// Strong compression keeps valence shells visible alongside dense s cores.
	// Directional orbitals alone need less compression to retain their nodal gaps.
	const contrast = orbitals.some(({ orbital }) => orbital.l === 0) ? 50_000 : 280;
	const exposure = contrast / (peak || 1);
	const logarithmicRange = Math.log1p(contrast);
	// Preserve each family's part of the compressed density through interpolation.
	const data = new Uint8Array(density.length);
	for (let i = 0; i < density.length; i += 4) {
		const total = density[i] + density[i + 1] + density[i + 2] + density[i + 3];
		if (!total) continue;
		const weight = 255 * Math.log1p(total * exposure) / (total * logarithmicRange);
		for (let family = 0; family < 4; family++) data[i + family] = Math.round(density[i + family] * weight);
	}
	const texture = new Data3DTexture(data, gridSize, gridSize, gridSize);
	texture.format = RGBAFormat;
	texture.minFilter = LinearFilter;
	texture.magFilter = LinearFilter;
	texture.needsUpdate = true;
	return texture;
}

export function orbitalDensityMaterial() {
	return new ShaderMaterial({
		glslVersion: GLSL3,
		side: BackSide,
		transparent: true,
		depthTest: false,
		depthWrite: false,
		uniforms: { density: { value: null }, familyColors: { value: familyColors } },
		vertexShader: `
			out vec3 boxPosition;
			out vec3 towardCamera;
			void main() {
				boxPosition = position;
				towardCamera = normalize(transpose(mat3(modelViewMatrix)) * vec3(0.0, 0.0, 1.0));
				gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
			}
		`,
		fragmentShader: `
			precision highp sampler3D;
			uniform sampler3D density;
			uniform vec3 familyColors[4];
			in vec3 boxPosition;
			in vec3 towardCamera;
			out vec4 volumeColor;

			void main() {
				vec3 ray = normalize(towardCamera);
				vec3 signRay = 2.0 * step(vec3(0.0), ray) - 1.0;
				vec3 safeRay = signRay * max(abs(ray), vec3(0.00001));
				vec3 exitAt = (0.5 * signRay - boxPosition) / safeRay;
				float distance = max(0.0, min(exitAt.x, min(exitAt.y, exitAt.z)));
				float stride = distance / 48.0;
				vec4 familyDepth = vec4(0.0);

				for (int i = 0; i < 48; i++) {
					vec3 point = boxPosition + (float(i) + 0.5) * stride * ray + 0.5;
					vec4 sampleValue = texture(density, point);
					familyDepth += sampleValue * sqrt(dot(sampleValue, vec4(1.0)));
				}

				float opticalDepth = dot(familyDepth, vec4(1.0));
				float opacity = 1.0 - exp(-5.4 * opticalDepth * stride);
				// Emphasize the dominant family while the opacity continues to use the total density.
				vec4 weights = pow(familyDepth / max(opticalDepth, 0.00001), vec4(4.0));
				vec3 color = (weights.x * familyColors[0] + weights.y * familyColors[1]
					+ weights.z * familyColors[2] + weights.w * familyColors[3]) / max(dot(weights, vec4(1.0)), 0.00001);
				volumeColor = linearToOutputTexel(vec4(color, opacity));
			}
		`
	});
}
