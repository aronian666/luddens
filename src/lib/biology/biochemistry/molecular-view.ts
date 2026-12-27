import type { Scene } from './model.js';
import type { GeneFragment } from './gene.js';

const blue = '#488ec9', lilac = '#adabe4', teal = '#4caeae', cyan = '#69f7ff';
const gold = '#ffba48', amber = '#fa8235', rose = '#fc6473', white = '#e1efff';
const { sin, cos, PI } = Math;
function curve(x: number) {
	const u = Math.max(0, Math.min(1, x));
	return u * u * (3 - 2 * u);
}
type Bead = { x: number; y: number; depth: number; size: number; color: string; glow: boolean };
type Label = { x: number; y: number; text: string; color: string };

// Project spheres from model space and cache their lighting. A deterministic field
// keeps the same particles and molecular surfaces on pause, replay and seek.
export class MolecularView {
	#ctx: CanvasRenderingContext2D;
	#sprites = new Map<string, HTMLCanvasElement>();
	#beads: Bead[] = [];
	#labels: Label[] = [];
	#seed = 1;
	#yaw = 0;
	#tilt = 0;
	#zoom = 1;

	constructor(canvas: HTMLCanvasElement) {
		this.#ctx = canvas.getContext('2d')!;
	}

	#random() {
		this.#seed = (Math.imul(this.#seed, 1664525) + 1013904223) >>> 0;
		return this.#seed / 4294967296;
	}

	#sprite(color: string, glow: boolean) {
		const key = color + glow;
		const cached = this.#sprites.get(key);
		if (cached) return cached;
		const tile = document.createElement('canvas');
		tile.width = tile.height = 128;
		const c = tile.getContext('2d')!;
		const radius = glow ? 21 : 59;
		if (glow) {
			const halo = c.createRadialGradient(64, 64, 12, 64, 64, 64);
			halo.addColorStop(0, color + 'aa');
			halo.addColorStop(1, color + '00');
			c.fillStyle = halo;
			c.fillRect(0, 0, 128, 128);
		}
		const light = c.createRadialGradient(64 - radius * .34, 64 - radius * .42, 0, 64, 64, radius);
		light.addColorStop(0, '#ffffff');
		light.addColorStop(.13, glow ? '#ffffff' : color);
		light.addColorStop(.5, color);
		light.addColorStop(.93, glow ? color : '#102539');
		light.addColorStop(1, color);
		c.fillStyle = light;
		c.beginPath();
		c.arc(64, 64, radius, 0, 2 * PI);
		c.fill();
		this.#sprites.set(key, tile);
		return tile;
	}

	#project(x: number, y: number, z: number) {
		const side = x * cos(this.#yaw) - z * sin(this.#yaw);
		const distance = x * sin(this.#yaw) + z * cos(this.#yaw);
		const depth = distance * cos(this.#tilt) + y * sin(this.#tilt);
		const scale = 60 * this.#zoom * 26 / (26 - depth);
		return { x: 480 + side * scale, y: 300 - (y * cos(this.#tilt) - distance * sin(this.#tilt)) * scale, depth, scale };
	}

	#ball(x: number, y: number, z: number, radius: number, color: string, glow = false) {
		if (radius < .002) return;
		const p = this.#project(x, y, z);
		const size = radius * p.scale * (glow ? 3 : 1.09);
		if (p.x + size < 0 || p.x - size > 960 || p.y + size < 0 || p.y - size > 600) return;
		this.#beads.push({ ...p, color, size, glow });
	}

	#label(x: number, y: number, text: string, color = white) {
		const p = this.#project(x, y, 0);
		this.#labels.push({ x: p.x, y: p.y, text, color });
	}

	#protein(x: number, y: number, z: number, w: number, h: number, color: string) {
		for (let i = 0; i < 420; i++) {
			const a = i * 2.39996, v = 2 * i / 420 - 1;
			const r = Math.sqrt(1 - v * v) * (.85 + .19 * this.#random() + .08 * sin(4 * a + 5 * v));
			this.#ball(x + w * cos(a) * r, y + h * v, z + w * .65 * sin(a) * r, .13 + .13 * this.#random(), color);
		}
	}

	#water(x: number, y: number, angle: number, size: number) {
		this.#ball(x, y, 0, size * .55, rose);
		for (const sign of [-1, 1]) {
			const a = angle + sign * .912;
			this.#ball(x + size * .72 * cos(a), y + size * .72 * sin(a), .14, size * .34, white);
		}
	}

	#sugar(x: number, y: number, scale: number, phase: number) {
		for (let i = 0; i < 6; i++) {
			const a = phase + i * PI / 3;
			this.#ball(x + scale * .48 * cos(a), y + scale * .48 * sin(a), .13 * (-1)**i, scale * .35, gold);
			this.#ball(x + scale * .82 * cos(a), y + scale * .82 * sin(a), .14, scale * .22, amber);
		}
	}

	#bilayer(scene: Scene, t: number) {
		const u = curve((t - .15) / .7);
		const assembling = scene === 'membrane';
		const transport = scene === 'transport';
		for (const side of [-1,1]) {
			for (let i = -18; i <= 18; i++) for (let j = 0; j < 8; j++) {
				const x = i * .58 + .28 * (j % 2), z = .45 - j * .53;
				if (!assembling && Math.abs(x) < 2.9 && z > -2.2) continue;
				const free = assembling ? 1 - u : 0;
				const y = side * (1.32 + .06 * sin(x + t * 6 + z) + free * (1.5 * this.#random() + .15));
				const lean = free * (this.#random() - .5) * 1.5;
				this.#ball(x, y, z, .32, teal);
				if (j < 3) for (const k of [-1,1]) for (let n = 1; n < 6; n++) {
					this.#ball(x + .12*k + lean*n*.26, y - side * n * .235, z, .16, blue);
				}
			}
		}
		if (assembling) {
			this.#label(0,3.9,'Cabezas hacia el agua',cyan);
			this.#label(0,-3.86,'Colas hacia el interior');
			return;
		}
		for (const side of [-1,1]) {
			for (const end of [-1,1]) {
				const gap = transport ? .44 * end * (1 - 2 * u) : 0;
				this.#protein(side * (1.77 + gap), end * 1.09, -.3, 1.12, 1.26, side < 0 ? lilac : blue);
			}
		}
		if (transport) {
			this.#sugar(0,3.59 - 7.18 * u,.79,t);
			this.#label(-4.5,3.42,'Exterior');
			this.#label(-4.5,-3.44,'Citosol');
			this.#label(4.34,2.9,'GLUT',lilac);
		} else {
			for (let i = 0; i < 9; i++) {
				const f = curve(3.2 * t - i * .27);
				this.#ball((i - 4) * (1 - 4 * f * (1-f)) * 1.34, (.5 - f) * 6 + .24*cos(i), .24, .16, cyan, true);
			}
			this.#label(0,-4.12,'Espacio intermembrana · H⁺',cyan);
			this.#label(0,4.1,'Matriz');
		}
	}

	#sequence(scene: Scene, t: number, gene: GeneFragment) {
		const reading = scene === 'translation';
		const u = curve((t-.1)/.78);
		if (reading) {
			const x = -3 + 6*u;
			this.#protein(x,-1.8,-1,2.45,1.25,blue);
			this.#protein(x,.42,-1,2.13,1.36,lilac);
			for (let i = 0; i < 2; i++) {
				const y = 2.45 + 5 * (1 - curve((t - i*.38)*4));
				this.#ball(-.69 + i*1.38,y,.1,.75,i ? gold : teal);
				this.#label(-.96 + i * 1.92,y + 1.1,gene.peptide[i]);
			}
			this.#label(0,-3.85,'Ribosoma · ARN mensajero');
		} else {
			this.#protein(-6 + 12*u,0,-1.5,1.5,1.87,blue);
			this.#label(0,3.61,'ADN molde · 3′ → 5′',lilac);
			this.#label(0,-3.6,'ARN mensajero · 5′ → 3′',cyan);
		}
		for (let i=0;i<6;i++) {
			const x = 2*i - 5;
			for (const strand of reading ? [-1] : [1,-1]) {
				const copy = strand < 0;
				const y = reading ? -.65 : strand * 1.13 - (copy ? (1-curve(u*7-i))*7 : 0);
				const color = copy ? teal : lilac;
				const base = copy ? gene.message[i] : gene.template[i];
				this.#ball(x,y,.55,.76,color);
				for (let j=-3;j<=3;j++) this.#ball(x+j*.29,y+strand*.83,.12,.19,color);
				if (y > -4) this.#label(x,y,base);
			}
		}
	}

	draw(scene: Scene, time: number, gene: GeneFragment) {
		this.#seed = 295;
		this.#beads.length = this.#labels.length = 0;
		this.#yaw = .2 * sin((time-.5)*3);
		this.#tilt = .12 * sin(time * PI);
		this.#zoom = 1 + .045 * sin(PI * time);
		const u = curve((time - .18)/.62);
		for (let i = 0; i < 650; i++) {
			const x = this.#random()*26-13, y = this.#random()*16-8;
			this.#ball(x + .32*sin(time*5+i), y+.2*cos(time*4+i), -4 - 9*this.#random(), .018+.052*this.#random(), i%3 ? teal : blue);
		}
		switch (scene) {
			case 'hydrate':
				for (const side of [-1,1]) {
					const x = side*(.91 + u*2.74);
					this.#ball(x,0,0,.9,side<0?blue:lilac);
					this.#label(x,0,side<0?'Na⁺':'Cl⁻');
					for (let i=0;i<6;i++) {
						const a = i * PI/3 + time*.25;
						const d = 2.08 + 5*(1-u);
						this.#water(x+d*cos(a), d*sin(a), a+(side>0?PI:0), .83);
					}
				}
				break;
			case 'oxygen':
				for (let i=0;i<4;i++) {
					const a = i*PI/2+.72;
					this.#protein(-2+2.05*cos(a),1.7*sin(a),-1,2.07,1.9,i%2?blue:lilac);
				}
				this.#ball(.52,0,1.23,.55,amber);
				this.#label(.47,-1.1,'Fe',gold);
				for (const i of [0,1]) this.#ball(5.4-3.95*u+i*.84,.35*i,1,.58,rose);
				this.#label(5.68-3.95*u,1.55,'O₂');
				this.#label(-2.6,-4.12,'Hemoglobina');
				break;
			case 'transport': case 'membrane': case 'gradient': this.#bilayer(scene,time); break;
			case 'enzyme':
				for (const side of [-1,1]) this.#protein(side*(2.48+.65*(1-sin(PI*u))),-1.22,-.8,2.14,2.34,side<0?blue:lilac);
				this.#sugar(-4.5+3.9*curve(time*3),2.58-2.34*curve(time*3),1.09,time);
				for (let i=0;i<3;i++) {
					const shift = i ? 0 : curve((time-.37)*3);
					this.#ball(2.25+i*1.34-shift*1.51,2.32-2.06*shift,.45,.68,gold);
				}
				this.#label(4,3.57,u>.5?'ADP':'ATP',gold);
				this.#label(0,-4,'Hexoquinasa');
				break;
			case 'glycolysis':
				for (const side of [-1,1]) {
					for (let j=0;j<3;j++) {
						const a=(j-1)*PI/3;
						const x=side*(.93*cos(a)+3.28*u);
						this.#ball(x,.82+sin(a),0,.62,gold);
						this.#ball(x+side*.65,1.1+sin(a),-.25,.38,rose);
					}
					if (u>.5) {
						this.#label(side*3.98,3.04,'Piruvato');
						this.#ball(side*1.38,-2,.3,curve((time-.5)*4)*.62,gold,true);
					}
				}
				this.#label(0,-3.76,u>.5?'Ganancia neta · 2 ATP':'Glucosa activada',gold);
				break;
			case 'cofactor':
				for (let i=0;i<6;i++) {
					const a = i*PI/3;
					this.#ball(-4+u*2.25+cos(a),sin(a),0,.6,i===0?cyan:blue);
				}
				for (let i=0;i<17;i++) this.#ball(2.7-u*2.3+.29*i,sin(i*.6),.66*cos(i),.59,i%4?lilac:gold);
				this.#label(-3.5,2.2,'Derivado de B3',cyan);
				if (u>.7) this.#label(0,-2.35,'NAD⁺',gold);
				break;
			case 'translation': case 'transcription': this.#sequence(scene,time,gene); break;
		}
		this.#paint();
	}

	#paint() {
		const c = this.#ctx;
		const bg = c.createRadialGradient(480,258,0,480,300,600);
		bg.addColorStop(0,'#12304a');
		bg.addColorStop(1,'#020811');
		c.fillStyle = bg;
		c.fillRect(0,0,960,600);
		this.#beads.sort((a,b) => a.depth-b.depth);
		for (const b of this.#beads) {
			c.globalAlpha = Math.max(.18,Math.min(1,1 + b.depth*.069));
			c.drawImage(this.#sprite(b.color,b.glow), b.x-b.size,b.y-b.size,b.size*2,b.size*2);
		}
		c.globalAlpha = 1;
		c.font = 'bold 35px system-ui';
		c.textAlign = 'center';
		c.textBaseline = 'middle';
		c.lineJoin = 'round';
		for (const label of this.#labels) {
			const margin = c.measureText(label.text).width/2 + 12;
			const x = Math.max(margin,Math.min(960-margin,label.x));
			c.strokeStyle = '#03101bea';
			c.lineWidth = 10;
			c.strokeText(label.text,x,label.y);
			c.fillStyle = label.color;
			c.fillText(label.text,x,label.y);
		}
	}
}
