// Qualitative availability, not a stoichiometric balance. A catalyst stays available.
export type Resource =
	| 'agua' | 'NaCl' | 'iones hidratados' | 'fosfolípidos' | 'bicapa' | 'GLUT'
	| 'glucosa exterior' | 'glucosa interior' | 'enzimas' | 'ATP inicial' | 'glucosa-6-fosfato'
	| 'ADP y fosfato' | 'piruvato' | 'ATP de glucólisis' | 'ATP mitocondrial' | 'oxígeno'
	| 'mitocondria' | 'CO₂' | 'vitamina B3' | 'NAD⁺' | 'NADH'
	| 'ADN' | 'nucleótidos de ARN' | 'ARNm' | 'ribosoma' | 'aminoácidos' | 'péptido'
	| 'hemoglobina' | 'oxígeno unido' | 'ATP' | 'energía disponible' | 'gradiente de protones';

export type Scene = 'hydrolysis' | 'synthesis' | 'gradient' | 'oxygen' | 'hydrate' | 'membrane' | 'transport' | 'enzyme' |
	'glycolysis' | 'respiration' | 'cofactor' | 'transcription' | 'translation';

export class Action {
	constructor(
		readonly scene: Scene,
		readonly title: string,
		readonly explanation: string,
		readonly inputs: readonly Resource[],
		readonly products: readonly Resource[],
		readonly requires: readonly Resource[] = []
	) {}

	run(available: ReadonlySet<Resource>) {
		const missing = [...this.inputs, ...this.requires].filter(r => !available.has(r));
		const after = new Set(available);
		if (!missing.length) {
			for (const input of this.inputs) after.delete(input);
			for (const product of this.products) after.add(product);
		}
		return { action: this, missing, after };
	}
}

export class Process {
	readonly actions: readonly Action[];
	readonly supplies: readonly Resource[];

	constructor(...parts: (Action | Process)[]) {
		this.actions = parts.flatMap(part => part instanceof Process ? part.actions : [part]);
		const supplies = new Set<Resource>();
		const produced = new Set<Resource>();
		for (const action of this.actions) {
			for (const r of [...action.inputs, ...action.requires]) {
				if (!produced.has(r)) supplies.add(r);
			}
			for (const r of action.products) produced.add(r);
		}
		this.supplies = [...supplies];
	}

	run(supplies: readonly Resource[]) {
		let available = new Set(supplies);
		const frames = [];
		for (const action of this.actions) {
			const frame = action.run(available);
			frames.push(frame);
			if (frame.missing.length) break;
			available = frame.after;
		}
		return frames;
	}
}

export class Component {
	readonly process: Process;

	constructor(
		readonly title: string,
		readonly example: string,
		readonly properties: string,
		readonly role: string,
		...parts: (Action | Process)[]
	) {
		this.process = new Process(...parts);
	}
}
