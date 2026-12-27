import { SphereGeometry } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// For 2p, the magnitude of the wavefunction is proportional to
// |cos(theta)| * r * exp(-r) in units of the radial decay length.
const contourFraction = .2;
const contour = contourFraction / Math.E;

function contourRadius(cosine: number, outer: boolean) {
	let low = outer ? 1 : 0;
	let high = outer ? 9 : 1;
	for (let i = 0; i < 24; i++) {
		const radius = (low + high) / 2;
		const aboveContour = cosine * radius * Math.exp(-radius) > contour;
		if (aboveContour === outer) low = radius;
		else high = radius;
	}
	return (low + high) / 2;
}

export function pOrbitalSurface(axis: number) {
	const rows = 32;
	const columns = 48;
	const positive = new SphereGeometry(1, columns, rows);
	const positions = positive.getAttribute('position');
	const halfAngle = Math.acos(contourFraction);
	const tip = contourRadius(1, true);
	for (let row = 0; row <= rows; row++) {
		const theta = halfAngle * Math.sin(Math.PI * row / rows);
		const cos = Math.cos(theta);
		const radius = contourRadius(cos, row <= rows / 2) / tip;
		const ringRadius = radius * Math.sin(theta);
		for (let col = 0; col <= columns; col++) {
			const index = row * (columns + 1) + col;
			const phi = 2 * Math.PI * col / columns;
			positions.setXYZ(index, -ringRadius * Math.cos(phi), radius * cos, ringRadius * Math.sin(phi));
		}
	}

	positive.computeVertexNormals();
	const negative = positive.clone().rotateZ(Math.PI);
	const geometry = mergeGeometries([positive, negative])!;
	positive.dispose();
	negative.dispose();
	if (axis === 0) geometry.rotateZ(-Math.PI / 2);
	if (axis === 2) geometry.rotateX(Math.PI / 2);
	return geometry;
}
