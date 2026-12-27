export const standardPressure = 1;
export const minPressure = 0.1;
export const maxPressure = 10;
export const atmosphereKPa = 101.325;

// Saturation temperatures (K) by pressure (atm). NIST WebBook SRD 69 fluid systems.
// https://webbook.nist.gov/chemistry/fluid/
const saturationPressures = [0.1, 0.15, 0.2, 0.3, 0.5, 0.75, 1, 1.5, 2, 3, 5, 7, 10];
const saturationTemperatures: Readonly<Record<string, readonly number[]>> = {
	H: [14.535, 15.332, 15.947, 16.892, 18.232, 19.432, 20.369, 21.824, 22.965, 24.744, 27.314, 29.233, 31.479],
	N: [63.151, 64.225, 65.895, 68.420, 71.922, 74.995, 77.355, 80.968, 83.758, 88.054, 94.163, 98.678, 103.951],
	O: [72.761, 75.281, 77.190, 80.067, 84.045, 87.524, 90.188, 94.253, 97.384, 102.188, 108.993, 114.006, 119.847],
	'H₂O': [319.214, 327.392, 333.493, 342.548, 354.795, 365.259, 373.15, 384.895, 393.777, 407.122, 425.478, 438.628, 453.601]
};

const nitrogenTripleAtm = 0.12356064;
const nitrogenTripleK = 63.151;

function interpolateTemperature(pressure: number, lowP: number, highP: number, lowK: number, highK: number) {
	const fraction = Math.log(pressure / lowP) / Math.log(highP / lowP);
	return 1 / ((1 - fraction) / lowK + fraction / highK);
}

// Fink and Leibowitz sodium vapor pressure correlation, reproduced in PNNL-33996 §6.2.7.
// https://www.osti.gov/servlets/purl/2999035#page=134
function sodiumBoilingK(pressure: number) {
	const lnTargetMPa = Math.log(pressure * atmosphereKPa / 1000);
	let low = 371;
	let high = 2503.7;
	for (let iteration = 0; iteration < 38; iteration++) {
		const temperature = (low + high) / 2;
		const lnPressure = 11.9463 - 12633.73 / temperature - 0.4672 * Math.log(temperature);
		if (lnPressure < lnTargetMPa) low = temperature;
		else high = temperature;
	}
	return (low + high) / 2;
}

type PressureTransition = Readonly<{ vaporK: number; sublimates: boolean; tripleK?: number }>;

export function transitionAtPressure(symbol: string, pressure: number): PressureTransition | undefined {
	if (symbol === 'Na') return { vaporK: sodiumBoilingK(pressure), sublimates: false };

	const temperatures = saturationTemperatures[symbol];
	if (!temperatures) return;
	if (symbol === 'N' && pressure < nitrogenTripleAtm) {
		// NBS Circular 564, table 7-11, tabulates the 60 K solid point at 0.0621 atm.
		const vaporK = interpolateTemperature(pressure, 0.0621, nitrogenTripleAtm, 60, nitrogenTripleK);
		return { vaporK, sublimates: true };
	}
	if (symbol === 'N' && pressure === nitrogenTripleAtm) {
		return { vaporK: nitrogenTripleK, sublimates: false, tripleK: nitrogenTripleK };
	}

	const upper = saturationPressures.findIndex(value => pressure <= value);
	if (upper === 0 || pressure === saturationPressures[upper]) return { vaporK: temperatures[upper], sublimates: false };
	if (upper === -1) return { vaporK: temperatures.at(-1)!, sublimates: false };
	const lowerPressure = symbol === 'N' && upper === 1 ? nitrogenTripleAtm : saturationPressures[upper - 1];
	return {
		vaporK: interpolateTemperature(pressure, lowerPressure, saturationPressures[upper], temperatures[upper - 1], temperatures[upper]),
		sublimates: false
	};
}
