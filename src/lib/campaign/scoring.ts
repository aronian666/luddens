export const baseOrderPoints = 100;

export const streakMultipliers = [
	{ streak: 3, multiplier: 2 },
	{ streak: 6, multiplier: 3 }
] as const;

export function orderMultiplier(streak: number) {
	return streakMultipliers.findLast(tier => streak >= tier.streak)?.multiplier ?? 1;
}
