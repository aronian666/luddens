export const acids = [
	{ id: 'hcl', formula: 'HCl', name: 'Ácido clorhídrico', anion: 'Cl', ka: undefined },
	{ id: 'acetic', formula: 'CH3COOH', name: 'Ácido acético', anion: 'C2H3O2', ka: 1.8e-5 },
	{ id: 'nitric', formula: 'HNO3', name: 'Ácido nítrico', anion: 'NO3', ka: undefined }
] as const;

export const bases = [
	{ id: 'sodium', formula: 'NaOH', name: 'Hidróxido de sodio', cation: 'Na' },
	{ id: 'potassium', formula: 'KOH', name: 'Hidróxido de potasio', cation: 'K' }
] as const;

export type Acid = typeof acids[number];
export type Base = typeof bases[number];
export const maximumVolumeMl = 1000;
export const maximumConcentration = 1;
const kw = 1e-14;

type TitrationSetup = Readonly<{
	acid: Acid;
	acidVolumeMl: number;
	acidConcentration: number;
	baseConcentration: number;
	waterVolumeMl?: number;
}>;
type SolutionCondition = 'acidic' | 'neutral' | 'basic';

function acidity(excessAcid: number, acidTotal: number, baseTotal: number, ka?: number) {
	if (ka === undefined) {
		// Stable form of the positive root of [H3O+]² − excessAcid * [H3O+] − Kw = 0.
		const root = Math.hypot(excessAcid, 2 * Math.sqrt(kw));
		const hydronium = excessAcid >= 0 ? (root + excessAcid) / 2 : 2 * kw / (root - excessAcid);
		return -Math.log10(hydronium);
	}

	// Solve charge balance in pH space using the acetate fraction from mass balance and Ka.
	let low = -1;
	let high = 15;
	for (let iteration = 0; iteration < 54; iteration++) {
		const pH = (low + high) / 2;
		const hydronium = 10 ** -pH;
		const anion = acidTotal * ka / (ka + hydronium);
		const netCharge = hydronium + baseTotal - kw / hydronium - anion;
		if (netCharge > 0) low = pH;
		else high = pH;
	}
	return (low + high) / 2;
}

export class Titration {
	readonly acidMoles: number;
	readonly equivalenceMl?: number;

	constructor(private readonly setup: TitrationSetup) {
		this.acidMoles = setup.acidConcentration * setup.acidVolumeMl / 1000;
		if (this.acidMoles > 0 && setup.baseConcentration > 0) {
			const volume = 1000 * this.acidMoles / setup.baseConcentration;
			if (Number.isFinite(volume) && volume > 0) this.equivalenceMl = volume;
		}
	}

	at(addedBaseMl: number) {
		const totalLiters = (this.setup.acidVolumeMl + addedBaseMl + (this.setup.waterVolumeMl ?? 0)) / 1000;
		if (totalLiters <= 0) return;

		const baseMoles = this.setup.baseConcentration * addedBaseMl / 1000;
		const pH = acidity(
			(this.acidMoles - baseMoles) / totalLiters,
			this.acidMoles / totalLiters,
			baseMoles / totalLiters,
			this.setup.acid.ka
		);
		const condition: SolutionCondition = Math.abs(pH - 7) < 1e-8 ? 'neutral' : pH < 7 ? 'acidic' : 'basic';
		const atEquivalence = this.equivalenceMl !== undefined &&
			Math.abs(this.equivalenceMl - addedBaseMl) <= this.equivalenceMl * 1e-10;
		return { pH, condition, atEquivalence, baseMoles };
	}

	curve(maxVolumeMl: number) {
		const volumes = Array.from({ length: 121 }, (_, index) => index * maxVolumeMl / 120);
		if (this.equivalenceMl !== undefined && this.equivalenceMl <= maxVolumeMl) {
			// Dense samples around the jump keep the equivalence point visible at any chart scale.
			const center = this.equivalenceMl;
			for (const factor of [0.99, 0.999, 0.9999, 1, 1.0001, 1.001, 1.01]) {
				const volume = center * factor;
				if (volume <= maxVolumeMl) volumes.push(volume);
			}
			volumes.sort((a, b) => a - b);
		}
		return volumes.flatMap(volume => {
			const reading = this.at(volume);
			return reading ? [{ volume, pH: reading.pH }] : [];
		});
	}
}

export function indicatorColor(pH: number) {
	const hue = 4 + Math.max(0, Math.min(14, pH)) / 14 * 271;
	return 'hsl(' + hue + ' 82% 63%)';
}
