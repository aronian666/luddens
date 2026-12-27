// Atom accounting for ATP⁴⁻ + H₂O ⇌ ADP³⁻ + H₂PO₄⁻. The proton relay
// through the active site is condensed into one transfer for this view.
export type Point = readonly [number, number, number];
export type Element = 'C' | 'N' | 'O' | 'P' | 'H';
export type AtomSite = { id: string; element: Element; position: Point };
export type Bond = { a: string; b: string; strength: number };

export function ease(t: number, start: number, end: number) {
	const f = Math.max(0, Math.min(1, (t - start) / (end - start)));
	return f * f * (3 - 2 * f);
}

export class AtpReaction {
	readonly atoms = new Map<string, AtomSite>();
	readonly bonds: Bond[] = [];
	readonly phase: number;
	readonly caption: string;
	readonly progress: number;
	readonly separated: number;
	readonly closeup: number;
	readonly reverse: boolean;

	constructor(time: number, reverse: boolean) {
		this.reverse = reverse;
		const u = this.progress = reverse ? 1 - time : time;
		this.phase = AtpReaction.phase(u);
		this.caption = (reverse ? [
			'Se forma ATP con tres fosfatos y se libera una molécula de agua.',
			'El oxígeno se aleja con los dos hidrógenos. Vuelve a formarse agua.',
			'Con aporte de energía, el fosfato forma un enlace con el ADP.',
			'Un hidrógeno cambia de oxígeno. Sigue las tres esferas marcadas.',
			'El ADP tiene dos fosfatos. A la derecha está el fosfato que se va a unir.'
		] : [
			'Sigue el agua de la derecha. Tiene un oxígeno (O) y dos hidrógenos (H).',
			'El oxígeno del agua se acerca al fósforo (P) del último fosfato.',
			'Se forma un enlace con el oxígeno del agua y se rompe el que unía el último fosfato al ATP.',
			'Un hidrógeno se transfiere a otro oxígeno del fosfato. El otro sigue unido al oxígeno del agua.',
			'Queda ADP con dos fosfatos. En este ejemplo, los tres átomos del agua están en el fosfato libre.'
		])[this.phase];
		this.closeup = ease(u,.07,.36) * (1 - ease(u,.70,.95));
		this.separated = ease(u,.48,.86);
		this.#adp();
		this.#terminal();
	}

	static phase(progress: number) {
		return progress < .16 ? 0 : progress < .40 ? 1 : progress < .57 ? 2 : progress < .76 ? 3 : 4;
	}

	#atom(id: string, element: Element, pos: Point, attachedTo?: string) {
		this.atoms.set(id, { id, element, position: pos });
		if (attachedTo) this.#bond(attachedTo, id);
	}

	#bond(a: string, b: string, strength = 1) {
		if (strength > 0) this.bonds.push({ a, b, strength });
	}

	#adp() {
		// Skeletal representation of the adenosine. Non-participating hydrogens are implicit.
		const add = (id: string, element: Element, x: number, y: number, z: number, parent?: string) =>
			this.#atom(id, element, [x - .57 * this.separated, y, z], parent);
		add('N9','N',-5.19,.46,.05);
		add('C8','C',-5.82,.17,.4,'N9');
		add('N7','N',-6.26,.74,.44,'C8');
		add('C5','C',-5.93,1.35,.18,'N7');
		add('C4','C',-5.24,1.19,-.07,'C5');
		this.#bond('C4','N9');
		add('N3','N',-4.8,1.74,-.34,'C4');
		add('C2','C',-5.07,2.38,-.5,'N3');
		add('N1','N',-5.76,2.55,-.25,'C2');
		add('C6','C',-6.2,2.02,.1,'N1');
		this.#bond('C6','C5');
		add('N6','N',-6.89,2.17,.36,'C6');
		add('C1r','C',-5.12,-.36,.08,'N9');
		add('C2r','C',-5.62,-1.06,.27,'C1r');
		add('C3r','C',-5.04,-1.72,.32,'C2r');
		add('C4r','C',-4.22,-1.31,-.23,'C3r');
		add('O4r','O',-4.32,-.48,-.19,'C4r');
		this.#bond('O4r','C1r');
		add('O2r','O',-6.4,-1.15,.79,'C2r');
		add('O3r','O',-5.13,-2.55,.35,'C3r');
		add('C5r','C',-3.45,-1.67,-.22,'C4r');
		add('O5r','O',-3.24,-.78,.18,'C5r');
		add('alpha','P',-2.27,-.3,.04,'O5r');
		add('a1','O',-2.51,.79,-.37,'alpha');
		add('a2','O',-1.93,-1.32,-.64,'alpha');
		add('ab','O',-1.27,.20,.64,'alpha');
		add('beta','P',-.18,.02,0,'ab');
		add('b1','O',-.14,1.16,-.38,'beta');
		add('b2','O',-.32,-1.04,-.7,'beta');
		add('bridge','O',.96,-.32,.2,'beta');
	}

	#terminal() {
		const u = this.progress;
		const approach = ease(u,.12,.48);
		const exchange = ease(u,.41,.55);
		const transfer = ease(u,.56,.72);
		const shift = this.separated;
		const x = 2.16 + shift * 1.45, y = -.32 + shift * .24;
		this.#atom('gamma','P',[x,y,0]);
		this.#bond('bridge','gamma',1-exchange);
		this.#atom('top','O',[x-.18*shift,y+1.18,-.22],'gamma');
		this.#atom('back','O',[x+.65,y-.84,-.92],'gamma');
		this.#atom('front','O',[x-.47,y-1,.64],'gamma');

		// Keep the three identities even when their neighbours change.
		const ox = x + 1.21 + 1.72*(1-approach);
		const oy = y + 1.68*(1-approach);
		this.#atom('waterO','O',[ox,oy,.22]);
		this.#bond('gamma','waterO',exchange);
		const angle = -.66 - .29*approach;
		this.#atom('waterH1','H',[ox+.97*Math.cos(angle),oy+.97*Math.sin(angle),.31],'waterO');
		const a = angle + 1.824;
		const hx = ox+.97*Math.cos(a), hy = oy+.97*Math.sin(a);
		this.#atom('waterH2','H',[
			hx + (x+.22-.18*shift-hx)*transfer,
			hy + (y+2.03-hy)*transfer + .44*Math.sin(transfer*Math.PI),
			.35 + .32*Math.sin(transfer*Math.PI)
		]);
		this.#bond('waterO','waterH2',1-transfer);
		this.#bond('top','waterH2',transfer);
	}
}
