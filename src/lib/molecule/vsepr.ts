const shapesByDomains: Readonly<Partial<Record<number, readonly string[]>>> = {
	2: ['Lineal'],
	3: ['Angular', 'Trigonal plana'],
	4: ['Angular', 'Piramidal trigonal', 'Tetraédrica'],
	5: ['Lineal', 'En T', 'Balancín', 'Bipiramidal trigonal'],
	6: ['Lineal', 'En T', 'Cuadrada plana', 'Piramidal cuadrada', 'Octaédrica']
};

export const idealTetrahedralAngle = Math.acos(-1 / 3) * 180 / Math.PI;
export const waterBondAngle = 104.5;
export const ammoniaBondAngle = 107.3;

export function molecularShape(neighbors: number, lonePairs: number) {
	return neighbors <= 1 ? 'Lineal' : shapesByDomains[neighbors + lonePairs]?.[neighbors - 2] ?? 'Tetraédrica';
}
