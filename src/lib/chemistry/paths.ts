const twoDecimals = 'Puedes redondear a 2 decimales.';

export const chemistryPaths = [
	{
		id: 'gases', label: 'Gases ideales', color: '#a5ccff', icon: 'tabler:wind',
		labPath: '/quimica/gases/laboratorio',
		trials: [
			{
				id: 'presion', title: 'Presión de un gas ideal', icon: 'tabler:gauge',
				detail: 'Calcula la presión a partir del volumen, los moles y la temperatura.',
				prompt: '¿Qué presión ejerce el gas?', label: 'Presión (kPa)', unit: 'kPa',
				hint: 'Despeja P = nRT ÷ V. Usa R = 8,314462618 kPa·L/(mol·K).',
				answerNote: twoDecimals
			},
			{
				id: 'compresion', title: 'Compresión a temperatura constante', icon: 'tabler:arrows-minimize',
				detail: 'Predice cuánto sube la presión cuando se reduce el volumen.',
				prompt: '¿Cuál es la presión después de comprimir el gas?', label: 'Presión final (kPa)', unit: 'kPa',
				hint: 'Con la temperatura y los moles constantes, P₁ × V₁ = P₂ × V₂.'
			},
			{
				id: 'calentamiento', title: 'Volumen a presión constante', icon: 'tabler:arrows-maximize',
				detail: 'Aplica la ley de Charles a un gas que se calienta o se enfría.',
				prompt: '¿Qué volumen ocupa el gas a la temperatura final?', label: 'Volumen final (L)', unit: 'L',
				hint: 'Si la presión y los moles son constantes, V₁ ÷ T₁ = V₂ ÷ T₂. Usa las temperaturas en kelvin.',
				answerNote: twoDecimals
			},
			{
				id: 'volumen-fijo', title: 'Presión a volumen constante', icon: 'tabler:temperature',
				detail: 'Aplica la ley de Gay-Lussac en un recipiente rígido.',
				prompt: '¿Qué presión alcanza el gas a la temperatura final?', label: 'Presión final (kPa)', unit: 'kPa',
				hint: 'Si el volumen y los moles son constantes, P₁ ÷ T₁ = P₂ ÷ T₂. Usa las temperaturas en kelvin.',
				answerNote: twoDecimals
			},
			{
				id: 'cantidad-gas', title: 'Moles de un gas', icon: 'tabler:calculator',
				detail: 'Despeja la cantidad de gas en la ecuación de estado.',
				prompt: '¿Cuántos moles de gas hay en el recipiente?', label: 'Cantidad de gas (mol)', unit: 'mol',
				hint: 'En PV = nRT, despeja n = PV ÷ RT. Usa R = 8,314462618 kPa·L/(mol·K).',
				answerNote: twoDecimals
			},
			{
				id: 'ley-combinada', title: 'Ley combinada de los gases', icon: 'tabler:arrows-exchange',
				detail: 'Predice el volumen cuando cambian la presión y la temperatura.',
				prompt: '¿Cuál será el volumen final de la misma cantidad de gas?', label: 'Volumen final (L)', unit: 'L',
				hint: 'Para la misma cantidad de gas, P₁V₁ ÷ T₁ = P₂V₂ ÷ T₂.',
				answerNote: twoDecimals
			}
		]
	},
	{
		id: 'reacciones', label: 'Reacciones', color: 'var(--color-warning)', icon: 'tabler:arrows-exchange',
		labPath: '/quimica/reacciones/laboratorio',
		trials: [
			{
				id: 'balance', title: 'Balance de ecuaciones', icon: 'tabler:equal',
				detail: 'Completa el coeficiente que conserva el número de átomos.',
				prompt: '¿Qué coeficiente falta en la ecuación?', label: 'Coeficiente', unit: '',
				hint: 'Multiplica los subíndices por el coeficiente de cada fórmula. Los dos lados deben tener el mismo número de átomos de cada elemento.'
			},
			{
				id: 'estequiometria', title: 'Proporciones de reacción', icon: 'tabler:calculator',
				detail: 'Usa los coeficientes para calcular los moles de producto.',
				prompt: '¿Cuánto producto se forma si los demás reactivos están en exceso?', label: 'Cantidad de producto (mol)', unit: 'mol',
				hint: 'Divide los moles del reactivo indicado entre su coeficiente y multiplica por el coeficiente del producto.'
			},
			{
				id: 'reactivo-limitante', title: 'Reactivo limitante', icon: 'tabler:filter',
				detail: 'Determina qué reactivo se agota primero para calcular cuánto producto se forma.',
				prompt: '¿Cuántos moles del producto indicado pueden formarse?', label: 'Cantidad máxima (mol)', unit: 'mol',
				hint: 'Divide los moles de cada reactivo entre su coeficiente. Usa el cociente menor y multiplícalo por el coeficiente del producto.'
			},
			{
				id: 'rendimiento', title: 'Rendimiento porcentual', icon: 'tabler:percentage',
				detail: 'Compara la cantidad obtenida con el máximo que predice la ecuación.',
				prompt: '¿Qué porcentaje del rendimiento teórico se obtuvo?', label: 'Rendimiento (%)', unit: '%',
				hint: 'Calcula los moles teóricos del producto con los coeficientes. Divide los moles obtenidos entre ese valor y multiplica por 100.'
			},
			{
				id: 'redox', title: 'Transferencia de electrones', icon: 'tabler:bolt',
				detail: 'Relaciona los cambios en el número de oxidación con los electrones transferidos.',
				prompt: '¿Cuántos moles de electrones se transfieren en esta oxidación?', label: 'Electrones transferidos (mol)', unit: 'mol',
				hint: 'Resta el número de oxidación inicial al final. Multiplica el cambio por los moles de átomos que se oxidan.'
			}
		]
	},
	{
		id: 'soluciones', label: 'Mezclas y soluciones', color: '#b3e4bf', icon: 'tabler:droplet',
		labPath: '/quimica/soluciones/laboratorio',
		trials: [
			{
				id: 'mezclas', section: 'soluciones', title: 'Mezclas y solubilidad', icon: 'tabler:flask',
				detail: 'Clasifica sistemas dispersos, distingue sus componentes y calcula cuánto se disuelve.',
				prompt: '¿Qué sistema se observa?', label: 'Masa (g)', unit: 'g',
				hint: 'Observa si se dispersa la luz y si aparecen partículas en el fondo.'
			},
			{
				id: 'porcentajes', section: 'soluciones', title: 'Concentración porcentual', icon: 'tabler:percentage',
				detail: 'Prepara soluciones con porcentajes en masa y volumen.',
				prompt: '¿Cuál es la concentración?', label: 'Porcentaje', unit: '%',
				hint: 'Divide la cantidad de soluto entre la cantidad total de solución y multiplica por 100.'
			},
			{
				id: 'normalidad', section: 'soluciones', title: 'Equivalentes y normalidad', icon: 'tabler:scale',
				detail: 'Usa la reacción de neutralización para pasar de moles a equivalentes y a eq/L.',
				prompt: '¿Cuál es la normalidad?', label: 'Normalidad (eq/L)', unit: 'eq/L',
				hint: 'Cuenta los protones transferidos por mol en esta reacción. Multiplica los moles por ese factor y divide los equivalentes entre los litros de solución.'
			},
			{
				id: 'iones-agua', section: 'acidos', title: 'Ácidos, bases e iones', icon: 'tabler:atom-2',
				detail: 'Distingue ionización y disociación. Identifica ácidos y bases de Arrhenius y compara su fuerza.',
				prompt: '¿Qué ocurre en agua?', label: 'Respuesta', unit: '',
				hint: 'Observa los iones producidos y qué proporción de la sustancia se transforma.'
			},
			{
				id: 'molaridad', section: 'soluciones', title: 'Molaridad', icon: 'tabler:flask-2',
				detail: 'Calcula la concentración en moles por litro.',
				prompt: '¿Cuál es la molaridad de la disolución?', label: 'Molaridad (mol/L)', unit: 'mol/L',
				hint: 'Convierte el volumen a litros y divide los moles de soluto entre ese volumen.'
			},
			{
				id: 'ph', section: 'acidos', title: 'pH de una disolución', icon: 'tabler:droplet-half-2',
				detail: 'Calcula el pH a partir de la concentración de iones hidronio.',
				prompt: '¿Cuál es el pH de esta disolución diluida?', label: 'pH', unit: '',
				hint: 'En una disolución diluida, aproxima el pH como −log₁₀([H₃O⁺]), con la concentración en mol/L.',
				answerNote: twoDecimals
			},
			{
				id: 'dilucion', section: 'soluciones', title: 'Dilución de una disolución', icon: 'tabler:droplet-plus',
				detail: 'Calcula la concentración final después de añadir agua.',
				prompt: '¿Cuál es la molaridad de la disolución diluida?', label: 'Molaridad final (mol/L)', unit: 'mol/L',
				hint: 'La cantidad de soluto se conserva al diluir. Usa C₁V₁ = C₂V₂ con ambos volúmenes en las mismas unidades.',
				answerNote: twoDecimals
			},
			{
				id: 'ph-desde-poh', section: 'acidos', title: 'Agua, Kw y pOH', icon: 'tabler:math-function',
				detail: 'Calcula el pOH, relaciona pH y pOH y usa el producto iónico del agua.',
				prompt: '¿Cuál es el pH de la disolución a 25 °C?', label: 'pH', unit: '',
				hint: 'Calcula pOH ≈ −log₁₀([OH⁻]) con la concentración en mol/L. A 25 °C, pH + pOH ≈ 14.',
				answerNote: twoDecimals
			},
			{
				id: 'equivalencia', section: 'neutralizacion', title: 'Punto de equivalencia', icon: 'tabler:scale',
				detail: 'Usa la proporción de la ecuación para calcular el volumen de base necesario.',
				prompt: '¿Qué volumen de base neutraliza el ácido según la ecuación?', label: 'Volumen de base (mL)', unit: 'mL',
				hint: 'Multiplica los moles de ácido por la proporción base/ácido de la ecuación. Divide los moles de base necesarios entre su molaridad.',
				answerNote: twoDecimals
			},
			{
				id: 'ph-neutralizacion', section: 'neutralizacion', title: 'pH después de neutralizar', icon: 'tabler:droplet-check',
				detail: 'Encuentra el ácido o la base que sobra y calcula el pH de la mezcla.',
				prompt: '¿Cuál es el pH de la mezcla a 25 °C?', label: 'pH final', unit: '',
				hint: 'Resta los moles de la sustancia que se consume por completo y divide el exceso entre el volumen total en litros. Si sobra ácido, usa [H₃O⁺]. Si sobra base, usa [OH⁻]. En equivalencia el pH es 7.',
				answerNote: twoDecimals
			}
		]
	}
] as const;

export type ChemistryPath = (typeof chemistryPaths)[number];
export type ChemistryPathId = ChemistryPath['id'];
type TrialDefinition = ChemistryPath['trials'][number];
export type ChemistryTrial = TrialDefinition & { readonly answerNote?: string };
export type ChemistryTrialId = ChemistryTrial['id'];

// A suggestion stays within its branch even when the catalog is reordered.
export const followUp: Partial<Record<ChemistryTrialId, ChemistryTrialId>> = {
    presion: 'cantidad-gas',
    compresion: 'ley-combinada',
    calentamiento: 'ley-combinada',
    'volumen-fijo': 'ley-combinada',
    estequiometria: 'reactivo-limitante',
    mezclas: 'porcentajes',
    molaridad: 'dilucion',
    'iones-agua': 'ph',
    ph: 'ph-desde-poh',
    equivalencia: 'ph-neutralizacion'
};
