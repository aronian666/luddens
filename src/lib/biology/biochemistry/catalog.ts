import { periodicData } from '#lib/atom/periodic-data.js';
import { Action, Component, Process } from './model.js';

const roles: [number, string][] = [
	[6, 'Forma el esqueleto de la glucosa.'], [1, 'Forma parte del agua y de moléculas orgánicas.'],
	[8, 'En forma de O₂ recibe electrones al final de la cadena respiratoria.'],
	[7, 'Aparece en aminoácidos y bases del ADN.'], [15, 'Forma parte de los fosfatos del ATP.'],
	[16, 'Puede formar puentes entre dos cisteínas de una proteína.'],
	[26, 'El hierro del grupo hemo permite unir O₂.']
];

export const elements = roles.map(([z, role]) => {
	const [symbol, name] = periodicData[z - 1];
	return { symbol, name, role };
});

const hydrate = new Action('hydrate', 'Disolver la sal',
	'El agua separa los iones del cristal. El lado del oxígeno se orienta hacia Na⁺ y los hidrógenos hacia Cl⁻.',
	['NaCl'], ['iones hidratados'], ['agua']);
const transport = new Action('transport', 'Dejar entrar glucosa',
	'Hay más glucosa fuera de la célula que dentro. GLUT es una proteína que se abre hacia fuera, recoge la glucosa y después la libera en el interior. Este paso no requiere un aporte directo de energía.',
	['glucosa exterior'], ['glucosa interior'], ['bicapa', 'GLUT']);
const activate = new Action('enzyme', 'Activar la glucosa',
	'La hexoquinasa transfiere un fosfato del ATP a la glucosa. Se forma glucosa-6-fosfato y queda ADP. La enzima se puede reutilizar.',
	['glucosa interior', 'ATP inicial'], ['glucosa-6-fosfato'], ['enzimas']);
const glycolysis = new Process(activate, new Action('glycolysis', 'Completar la glucólisis',
	'En el citosol, una glucosa da dos piruvatos. En toda la glucólisis se invierten 2 ATP y se forman 4. La ganancia neta es de 2 ATP.',
	['glucosa-6-fosfato'], ['piruvato', 'ATP de glucólisis', 'NADH'], ['enzimas', 'NAD⁺', 'ADP y fosfato']));
const transcribe = new Action('transcription', 'Transcribir el ADN',
	'La ARN polimerasa lee la hebra molde. Frente a T, A y C incorpora A, U y G. Aquí seguimos un fragmento de un gen que codifica una proteína.',
	['nucleótidos de ARN'], ['ARNm'], ['ADN', 'enzimas']);
const translate = new Action('translation', 'Traducir el mensaje',
	'El ribosoma lee el ARNm en grupos de tres bases. Los ARN de transferencia traen los aminoácidos. AUG indica metionina. El siguiente codón determina el segundo aminoácido.',
	['aminoácidos'], ['péptido'], ['ARNm', 'ribosoma']);
const lipids = new Component('Lípidos', 'Fosfolípidos',
	'Cada fosfolípido tiene una cabeza que atrae el agua y dos colas que la evitan.',
	'Forman la barrera que separa el interior de la célula del exterior.',
	new Action('membrane', 'Formar una bicapa', 'En agua, las cabezas quedan expuestas al medio acuoso de ambos lados. Las colas se agrupan en el centro.',
		['fosfolípidos'], ['bicapa'], ['agua']));
const proteins = new Component('Proteínas', 'Transportador GLUT',
	'Una proteína es una cadena de aminoácidos plegada. Su forma determina con qué puede interactuar.',
	'GLUT reconoce la glucosa y facilita su paso a través de la membrana.', transport);
const carbs = new Component('Carbohidratos', 'Glucosa · C₆H₁₂O₆',
	'La glucosa es un monosacárido soluble en agua. El glucógeno almacena muchas unidades de glucosa.',
	'La glucosa entra en la célula con ayuda de una proteína de transporte. Después, la célula puede aprovechar su energía.', transport);
const dna = new Component('ADN', 'Ácido desoxirribonucleico',
	'Sus dos hebras contienen desoxirribosa y bases complementarias A–T y C–G.',
	'Conserva información genética y sirve de molde para fabricar ARN.', transcribe);
const rna = new Component('ARN', 'Ácido ribonucleico',
	'Contiene ribosa y uracilo. Suele tener una sola hebra. Hay ARN mensajero, de transferencia y ribosómico, entre otros.',
	'El ARNm lleva las instrucciones que lee el ribosoma.', translate);

const mitochondrion = new Component('Mitocondria', 'Respiración celular',
	'Tiene dos membranas. La interna forma pliegues llamados crestas que amplían la superficie disponible para producir ATP.',
	'Usa la energía de los nutrientes para regenerar ATP en presencia de oxígeno.',
	new Action('gradient', 'Acumular protones',
		'Al aprovechar los nutrientes, la mitocondria bombea protones (H⁺) a un lado de su membrana interna. Quedan más protones allí que en la matriz. Esta diferencia forma parte del gradiente que impulsa la producción de ATP.',
		['piruvato', 'oxígeno', 'NADH'], ['gradiente de protones', 'CO₂', 'agua', 'NAD⁺'], ['mitocondria']),
	new Action('respiration', 'La ATP sintasa fabrica ATP',
		'La ATP sintasa es la proteína que ves en la membrana. Cuando los protones vuelven a la matriz, hacen girar su rotor. El giro ayuda a unir el ADP con un fosfato y formar ATP.',
		['gradiente de protones', 'ADP y fosfato'], ['ATP mitocondrial'], ['mitocondria']));

export const topics = {
	mitocondria: mitochondrion,
	atp: new Component('¿Qué es el ATP?', 'Trifosfato de adenosina',
		'El ATP (trifosfato de adenosina) es una molécula que transfiere energía para que la célula haga trabajo, como contraer un músculo.',
		'La adenosina está unida a tres grupos fosfato. Cuando quedan dos, la molécula se llama ADP (difosfato de adenosina).',
		new Action('hydrolysis', '¿Qué pasa con el agua al usar ATP?',
			'La reacción del ATP con agua se llama hidrólisis. Produce ADP y fosfato inorgánico, y libera energía que la célula puede aprovechar.',
			['ATP', 'agua'], ['ADP y fosfato']),
		new Action('synthesis', 'Volver a formar ATP',
			'Para unir el fosfato al ADP hace falta energía. La célula puede obtenerla de nutrientes como la glucosa. Así regenera el ATP que necesita para seguir trabajando.',
			['ADP y fosfato', 'energía disponible'], ['ATP', 'agua'])),
	oxigeno: new Component('Oxígeno', 'Transporte de O₂',
		'El oxígeno molecular (O₂) viaja en la sangre unido a la hemoglobina, una proteína de los glóbulos rojos.',
		'El hierro de la hemoglobina permite transportar oxígeno desde los pulmones.',
		new Action('oxygen', 'Captar oxígeno', 'En los pulmones, el O₂ se une de forma reversible al hierro de un grupo hemo. En los tejidos puede liberarse.',
			['oxígeno'], ['oxígeno unido'], ['hemoglobina'])),
	agua: new Component('Agua', 'H₂O', 'Es polar. El oxígeno tiene carga parcial negativa y los hidrógenos, positiva.',
		'Rodea iones y permite que se dispersen en los líquidos corporales.', hydrate),
	sales: new Component('Sales minerales', 'Cloruro de sodio · NaCl',
		'En el cristal, Na⁺ y Cl⁻ forman una red iónica. En agua pueden moverse por separado.',
		'Los iones disueltos participan en el equilibrio de agua y en la actividad eléctrica de las células.', hydrate),
	carbohidratos: carbs,
	lipidos: lipids,
	proteinas: proteins,
	enzimas: new Component('Enzimas', 'Hexoquinasa',
		'La mayoría son proteínas. Su sitio activo reconoce sustratos y facilita una reacción al reducir la energía de activación.',
		'La hexoquinasa cataliza el primer paso de la glucólisis. Otras enzimas completan la transformación.', glycolysis),
	'acidos-nucleicos': new Component('Ácidos nucleicos', 'Del gen al péptido',
		'Son cadenas de nucleótidos. Cada unidad contiene una base, un azúcar y un fosfato.',
		'El ADN almacena información y varios tipos de ARN ayudan a usarla para fabricar proteínas.', dna.process, rna.process),
	adn: dna,
	arn: rna,
	vitaminas: new Component('Vitaminas', 'Niacina · B3',
		'Son compuestos orgánicos necesarios en pequeñas cantidades. La B3 es hidrosoluble, mientras que A, D, E y K son liposolubles.',
		'La B3 es precursora de NAD⁺, una coenzima que acepta electrones en la glucólisis.',
		new Action('cofactor', 'Fabricar NAD⁺', 'Varias reacciones incorporan un derivado de la B3 al NAD⁺. La vitamina ayuda a aprovechar nutrientes sin aportar energía por sí misma.',
			['vitamina B3'], ['NAD⁺'], ['enzimas'])),
	nutricion: new Component('Nutrición celular', 'De la glucosa al ATP',
		'Un cardiomiocito intercambia sustancias con el entorno. Para esta demostración partimos de los componentes de su membrana.',
		'La glucosa aporta energía para regenerar ATP a partir de ADP y fosfato. La contracción cardíaca consume ATP.',
		lipids.process, proteins.process, glycolysis,
		mitochondrion.process)
};

export type Topic = keyof typeof topics;
