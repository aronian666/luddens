import { resolve } from '$app/paths';
import { topics, type Topic } from './biochemistry/catalog.js';

export const levels = [
	{
		id: 'molecula', title: 'Moléculas que hacen posible la vida', example: '¿Qué es una molécula?',
		detail: 'Una molécula es un grupo de átomos unidos. El agua disuelve sustancias, la glucosa aporta energía y los fosfolípidos forman membranas.',
		chemistry: '/quimica/molecula'
	},
	{
		id: 'macromolecula', title: 'Macromolécula', example: 'Proteínas y ácidos nucleicos',
		detail: 'Los aminoácidos forman proteínas y los nucleótidos forman ADN y ARN. La glucosa también puede formar un polisacárido como el glucógeno.'
	},
	{
		id: 'organelo', title: 'Organelo', example: 'Mitocondria',
		detail: 'Dentro de la célula, la mitocondria utiliza oxígeno para producir ATP, que aporta energía para la contracción muscular.'
	},
	{
		id: 'celula', title: 'Célula', example: 'Cardiomiocito',
		detail: 'La célula es la unidad básica de la vida. Cada cardiomiocito contiene muchas mitocondrias y puede contraerse.'
	},
	{
		id: 'tejido', title: 'Tejido', example: 'Tejido muscular cardíaco',
		detail: 'Los cardiomiocitos se conectan entre sí y se contraen de forma coordinada.'
	},
	{
		id: 'organo', title: 'Órgano', example: 'Corazón',
		detail: 'El tejido muscular trabaja junto con otros tejidos para que el corazón bombee sangre.'
	},
	{
		id: 'sistema', title: 'Sistema', example: 'Sistema cardiovascular',
		detail: 'El corazón y los vasos sanguíneos trabajan juntos para distribuir la sangre por el cuerpo.'
	},
	{
		id: 'organismo', title: 'Organismo', example: 'Ser humano',
		detail: 'Al correr, tus sistemas respiratorio y cardiovascular se coordinan para llevar más oxígeno a los músculos.'
	}
] as const;


type Level = (typeof levels)[number]['id'];
export const topicLevel = {
	oxigeno: 'molecula', atp: 'molecula',
	agua: 'molecula', sales: 'molecula', carbohidratos: 'molecula', lipidos: 'molecula', vitaminas: 'molecula',
	proteinas: 'macromolecula', enzimas: 'macromolecula', 'acidos-nucleicos': 'macromolecula',
	adn: 'macromolecula', arn: 'macromolecula',
	mitocondria: 'organelo', nutricion: 'celula'
} as const satisfies Record<Topic, Level>;

export function topicHref(tema: Topic) {
	return resolve('/biologia/[nivel]/[tema]', { nivel: topicLevel[tema], tema });
}

type Branch = { id: string; title: string; from: string[]; topics: Topic[] };
function scale(id: Level, from: string[], ...topics: Topic[]): Branch {
	return { id, title: levels.find(level => level.id === id)!.title, from, topics };
}
function branch(id: Topic, from: string): Branch {
	return { id, title: topics[id].title, from: [from], topics: [id] };
}

const branches: Branch[] = [
	scale('molecula', []),
	{ id: 'inorganicas', title: 'Biomoléculas inorgánicas', from: ['molecula'], topics: ['agua', 'sales', 'oxigeno'] },
	{ id: 'organicas', title: 'Biomoléculas orgánicas', from: ['molecula'], topics: ['carbohidratos', 'lipidos', 'vitaminas'] },
	{ id: 'atp', title: topics.atp.title, from: ['inorganicas', 'organicas'], topics: ['atp'] },
	scale('macromolecula', ['atp']),
	branch('proteinas', 'macromolecula'),
	{ ...branch('acidos-nucleicos', 'macromolecula'), id: 'nucleicos' },
	branch('enzimas', 'proteinas'),
	branch('adn', 'nucleicos'),
	branch('arn', 'nucleicos'),
	scale('organelo', ['enzimas', 'adn', 'arn'], 'mitocondria'),
	scale('celula', ['organelo'], 'nutricion'),
	scale('tejido', ['celula']),
	scale('organo', ['tejido']),
	scale('sistema', ['organo']),
	scale('organismo', ['sistema'])
];

export const biologyMap = branches.map((node, index) => {
	const sources = node.from.map(id => branches.find(branch => branch.id === id)!);
	if (branches.findIndex(branch => branch.id === node.id) !== index ||
		sources.some(source => !source || branches.indexOf(source) >= index)) {
		throw new Error('Conexión inválida en Biología · ' + node.id);
	}
	return {
		...node, sources,
		level: levels.find(level => level.id === node.id),
		next: branches.filter(branch => branch.from.includes(node.id))
	};
});
