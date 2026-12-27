import { Vector3 } from 'three';
import type { GaussianOrbital, OccupiedOrbital } from './electron-density.js';

const channels = { sigma: 0, pi: 1, pairs: 2 } as const;

// Overlap integral of normalized s/p Gaussian combinations. The product of
// their envelopes is itself a Gaussian, so the linear factors integrate via its moments.
function overlap(a: GaussianOrbital, b: GaussianOrbital) {
	const aa = a.width ** 2, bb = b.width ** 2;
	const sum = aa + bb;
	const delta = b.center.clone().sub(a.center);
	const aAtMean = a.s + a.p.dot(delta) * aa / sum;
	const bAtMean = b.s - b.p.dot(delta) * bb / sum;
	return (2 * a.width * b.width / sum) ** 1.5 * Math.exp(-delta.lengthSq() / (2 * sum))
		* (aAtMean * bAtMean + a.p.dot(b.p) * aa * bb / sum);
}

export function densityGrid(orbitals: readonly OccupiedOrbital[]) {
	const min = new Vector3(Infinity, Infinity, Infinity);
	const max = min.clone().negate();
	for (const { terms } of orbitals) {
		for (const { center, width } of terms) {
			min.min(center.clone().addScalar(-3.5 * width));
			max.max(center.clone().addScalar(3.5 * width));
		}
	}
	const size = max.sub(min);
	const center = min.clone().addScaledVector(size, 0.5);
	const step = Math.max(0.065, Math.max(size.x, size.y, size.z) / 88);
	const grid = size.toArray().map(axis => Math.max(2, Math.ceil(axis / step)));
	const [nx, ny, nz] = grid;
	const voxelSize = size.toArray().map((axis, index) => axis / grid[index]);
	const [dx, dy, dz] = voxelSize;
	const density = new Float32Array(nx * ny * nz * 3);

	for (const { terms, electrons, layer } of orbitals) {
		const [a, b] = terms;
		const minTerm = a.center.clone().addScalar(-3.5 * a.width);
		const maxTerm = a.center.clone().addScalar(3.5 * a.width);
		if (b) {
			minTerm.min(b.center.clone().addScalar(-3.5 * b.width));
			maxTerm.max(b.center.clone().addScalar(3.5 * b.width));
		}
		const [x0, y0, z0] = minTerm.sub(min).toArray().map((axis, index) => Math.max(0, Math.floor(axis / voxelSize[index])));
		const [x1, y1, z1] = maxTerm.sub(min).toArray().map((axis, index) => Math.min(grid[index], Math.ceil(axis / voxelSize[index])));
		const relativeA = a.center.clone().sub(min);
		const relativeB = b?.center.clone().sub(min);
		const norm = b ? a.coefficient ** 2 + b.coefficient ** 2 + 2 * a.coefficient * b.coefficient * overlap(a, b) : a.coefficient ** 2;
		const occupancy = electrons / norm;
		const xA = samples(relativeA.x, dx, nx, a.width, a.p.x);
		const yA = samples(relativeA.y, dy, ny, a.width, a.p.y);
		const zA = samples(relativeA.z, dz, nz, a.width, a.p.z);
		const xB = b && relativeB && samples(relativeB.x, dx, nx, b.width, b.p.x);
		const yB = b && relativeB && samples(relativeB.y, dy, ny, b.width, b.p.y);
		const zB = b && relativeB && samples(relativeB.z, dz, nz, b.width, b.p.z);
		for (let z = z0; z < z1; z++) {
			for (let y = y0; y < y1; y++) {
				const weightA = a.amplitude * yA.envelope[y] * zA.envelope[z];
				const offsetA = a.s + yA.linear[y] + zA.linear[z];
				const weightB = b && yB && zB ? b.amplitude * yB.envelope[y] * zB.envelope[z] : 0;
				const offsetB = b && yB && zB ? b.s + yB.linear[y] + zB.linear[z] : 0;
				let voxel = ((z * ny + y) * nx + x0) * 3 + channels[layer];
				for (let x = x0; x < x1; x++, voxel += 3) {
					const amplitude = weightA * xA.envelope[x] * (offsetA + xA.linear[x])
						+ (xB ? weightB * xB.envelope[x] * (offsetB + xB.linear[x]) : 0);
					density[voxel] += occupancy * amplitude ** 2;
				}
			}
		}
	}
	return { density, grid: [nx, ny, nz] as const, center, size };
}

function samples(center: number, step: number, count: number, width: number, p: number) {
	const envelope = new Float64Array(count), linear = new Float64Array(count);
	for (let index = 0; index < count; index++) {
		const offset = (index + 0.5) * step - center;
		envelope[index] = Math.exp(-0.5 * (offset / width) ** 2);
		linear[index] = p * offset;
	}
	return { envelope, linear };
}
