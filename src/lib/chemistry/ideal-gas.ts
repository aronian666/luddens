export const idealGasConstant = 8.314462618;
export type GasVariable = 'pressure' | 'volume' | 'moles' | 'temperature';
export type GasState = Readonly<Record<GasVariable, number>>;
export type PistonMode = 'volume' | 'pressure';

export const gasVariables = [
	{ id: 'pressure', name: 'Presión', symbol: 'P', unit: 'kPa' },
	{ id: 'volume', name: 'Volumen', symbol: 'V', unit: 'L' },
	{ id: 'moles', name: 'Moles', symbol: 'n', unit: 'mol' },
	{ id: 'temperature', name: 'Temperatura', symbol: 'T', unit: 'K' }
] as const;

export const gasLimits = {
	volume: { min: 10, max: 50, step: 1 },
	moles: { min: 0.25, max: 2, step: 0.05 },
	temperature: { min: 150, max: 650, step: 10 }
} as const;

export function solveIdealGas(target: GasVariable, { pressure, volume, moles, temperature }: GasState) {
	switch (target) {
		case 'pressure': return moles * idealGasConstant * temperature / volume;
		case 'volume': return moles * idealGasConstant * temperature / pressure;
		case 'moles': return pressure * volume / (idealGasConstant * temperature);
		case 'temperature': return pressure * volume / (moles * idealGasConstant);
	}
}

export const standardGas: GasState = { pressure: idealGasConstant * 300 / 25, volume: 25, moles: 1, temperature: 300 };
