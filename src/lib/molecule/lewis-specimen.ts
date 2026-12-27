import { bondingPiece, type LewisElementNumber } from '../atom/bonding.js';

const expandedOctetLimits: Readonly<Partial<Record<string, number>>> = {
	P: 10, As: 10, Sb: 10,
	S: 12, Se: 12, Te: 12, Cl: 12, Br: 12, I: 12, Xe: 12
};

export function chargeLabel(charge: number) {
	if (!charge) return '';
	return (Math.abs(charge) === 1 ? '' : Math.abs(charge)) + (charge > 0 ? '+' : '−');
}

export class LewisSpecimen {
	readonly element: ReturnType<typeof bondingPiece>;
	readonly freeElectrons: number;

	constructor(number: LewisElementNumber, electrons?: number, readonly sharedPairs = 0, readonly expanded = false) {
		this.element = bondingPiece(number);
		this.freeElectrons = electrons ?? this.element.valenceElectrons;
		const error = this.limitError(this.freeElectrons);
		if (error) throw new RangeError(error);
		Object.freeze(this);
	}

	get shellElectrons() { return this.freeElectrons + 2 * this.sharedPairs; }
	get charge() { return this.element.valenceElectrons - this.freeElectrons - this.sharedPairs; }
	get electrons() { return this.element.atomicNumber - this.charge; }
	get capacity() {
		const { symbol, atomicNumber } = this.element;
		if (atomicNumber <= 2) return 2;
		return this.expanded ? expandedOctetLimits[symbol] ?? 8 : 8;
	}

	limitError(count: number) {
		if (!this.element.modeled && count !== 0) return 'La valencia de este elemento está fuera del modelo de Lewis del taller.';
		if (!Number.isInteger(count) || count < 0) return 'No quedan puntos de Lewis que puedas retirar.';
		const number = this.element.atomicNumber;
		if (number === 11 && count > 1) return 'Aquí puedes explorar el sodio neutro y el ion Na⁺.';
		if (count > 8) return 'En la mesa caben hasta ocho electrones libres por átomo.';
		if (count + 2 * this.sharedPairs > this.capacity) {
			return 'La capa admite hasta ' + this.capacity + ' electrones contando los enlaces.';
		}
		return '';
	}
}
