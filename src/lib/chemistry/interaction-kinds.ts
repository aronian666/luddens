export const interactionKinds = ['hydrogen', 'dipole', 'induced', 'dispersion', 'hydration'] as const;
export type InteractionKind = typeof interactionKinds[number];

export const interactionStyles: Readonly<Record<InteractionKind, { label: string; color: string }>> = {
	hydrogen: { label: 'Puente de hidrógeno', color: '#59f0d5' },
	dipole: { label: 'Dipolo–dipolo', color: '#ffbc78' },
	induced: { label: 'Dipolo–dipolo inducido', color: '#ff9e72' },
	dispersion: { label: 'Dispersión de London', color: '#89b6ff' },
	hydration: { label: 'Ion–dipolo', color: '#ffda78' }
};
