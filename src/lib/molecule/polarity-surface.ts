import { Box3, BufferAttribute, BufferGeometry, Color, Float32BufferAttribute, Vector3, type Material } from 'three';
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js';
type EnvelopeSite = Readonly<{ position: readonly [number, number, number]; radius: number }>;
type PotentialSource = Pick<EnvelopeSite, 'position'> & Readonly<{ charge: number }>;

export const potentialColors = { positive: '#73aaf3', neutral: '#c4c7d4', negative: '#f17577' } as const;
const positive = new Color(potentialColors.positive);
const neutral = new Color(potentialColors.neutral);
const negative = new Color(potentialColors.negative);

export function colorPotentialSurface(geometry: BufferGeometry, sources: readonly PotentialSource[]) {
	const vertices = geometry.getAttribute('position');
	const colors = new Float32Array(vertices.count * 3);
	const tint = new Color();
	for (let index = 0; index < vertices.count; index++) {
		const x = vertices.getX(index), y = vertices.getY(index), z = vertices.getZ(index);
		let potential = 0;
		for (const { position: [sx, sy, sz], charge } of sources) {
			const distance = Math.sqrt((x - sx) ** 2 + (y - sy) ** 2 + (z - sz) ** 2 + 0.06);
			potential += charge / distance;
		}
		const strength = Math.tanh(potential * 12);
		tint.copy(neutral).lerp(strength < 0 ? negative : positive, Math.abs(strength)).toArray(colors, index * 3);
	}
	geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
	return geometry;
}

const fieldWidth = 3.7;

export function molecularEnvelope(sites: readonly EnvelopeSite[], material: Material) {
	const bounds = new Box3();
	for (const { position, radius } of sites) {
		bounds.expandByPoint(new Vector3(...position).addScalar(-radius - 0.24));
		bounds.expandByPoint(new Vector3(...position).addScalar(radius + 0.24));
	}
	const center = bounds.getCenter(new Vector3());
	const extent = bounds.getSize(new Vector3());
	const resolution = Math.min(72, Math.max(42, Math.ceil(Math.max(extent.x, extent.y, extent.z) / 0.075)));
	// MarchingCubes skips the outer cells. Leave clearance around the sampled surface.
	const halfSize = extent.multiplyScalar(0.5 * resolution / (resolution - 6));
	const strideZ = resolution ** 2;
	const field = new Float32Array(resolution ** 3);
	const spacing = halfSize.clone().multiplyScalar(2 / resolution);
	const corner = center.clone().sub(halfSize);
	for (const { position, radius } of sites) {
		const [x, y, z] = new Vector3(...position).sub(corner).divide(spacing).toArray();
		const [rx, ry, rz] = new Vector3().setScalar(radius).divide(spacing).toArray();
		// Contributions are accumulated only near each atom. At this cutoff the field is below 0.001.
		const reach = 1.8;
		const x0 = Math.max(0, Math.floor(x - rx * reach));
		const x1 = Math.min(resolution - 1, Math.ceil(x + rx * reach));
		const y0 = Math.max(0, Math.floor(y - ry * reach));
		const y1 = Math.min(resolution - 1, Math.ceil(y + ry * reach));
		const z0 = Math.max(0, Math.floor(z - rz * reach));
		const z1 = Math.min(resolution - 1, Math.ceil(z + rz * reach));
		const xs = Array.from({ length: x1 - x0 + 1 }, (_, i) => Math.exp(-fieldWidth * ((x0 + i - x) / rx) ** 2));
		const ys = Array.from({ length: y1 - y0 + 1 }, (_, i) => Math.exp(-fieldWidth * ((y0 + i - y) / ry) ** 2));
		for (let k = z0; k <= z1; k++) {
			const zWeight = Math.exp(fieldWidth * (1 - ((k - z) / rz) ** 2));
			for (let j = y0; j <= y1; j++) {
				const yzWeight = zWeight * ys[j - y0];
				const row = k * strideZ + j * resolution;
				for (let i = x0; i <= x1; i++) {
					field[row + i] += yzWeight * xs[i - x0];
				}
			}
		}
	}
	// A crossed cell produces at most five triangles. Size the buffer for the
	// actual field so separate lobes in larger structures cannot be truncated.
	const cubes = new MarchingCubes(resolution, material, false, false, 5 * crossedCells(field, resolution));
	cubes.isolation = 1;
	cubes.field.set(field);
	cubes.update();
	const geometry = new BufferGeometry();
	geometry.setAttribute('position', new BufferAttribute(cubes.positionArray.slice(0, 3 * cubes.count), 3));
	geometry.setAttribute('normal', new BufferAttribute(cubes.normalArray.slice(0, 3 * cubes.count), 3));
	geometry.scale(halfSize.x, halfSize.y, halfSize.z);
	geometry.translate(center.x, center.y, center.z);
	cubes.geometry.dispose();
	return geometry;
}

function crossedCells(field: Float32Array, side: number) {
	const plane = side ** 2;
	const offsets = [1, side, side + 1, plane, plane + 1, plane + side, plane + side + 1];
	let count = 0;
	for (let z = 1; z < side - 2; z++) {
		for (let y = 1; y < side - 2; y++) {
			for (let x = 1; x < side - 2; x++) {
				const index = z * plane + y * side + x;
				const inside = field[index] >= 1;
				if (offsets.some(offset => (field[index + offset] >= 1) !== inside)) count++;
			}
		}
	}
	return count;
}
