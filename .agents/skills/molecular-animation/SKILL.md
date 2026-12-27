---
name: molecular-animation
description: Crea o revisa animaciones moleculares 3D de Luddens con estructuras de proteínas, membranas, partículas, cámara macro y sonido sincronizado. Úsala para mecanismos de Bioquímica, transporte celular, organelos y secuencias de Biología en Blender, Three.js o vídeo.
---

# Animación molecular 3D de Luddens

El objetivo es que el alumno pueda seguir una transformación concreta dentro de un entorno molecular denso. Antes de animar, señala qué permanece fijo, qué se mueve, qué entra, qué sale y qué condición detiene el proceso.

## Antes de mostrar el proceso

Presenta los componentes en el árbol antes de combinarlos. Al introducir una sigla, da su nombre, su función y una señal visual que permita reconocerla. Mantén una explicación breve junto al visor para quien entre directamente. Por ejemplo, muestra primero los tres fosfatos del ATP y su paso a ADP. Al presentar la ATP sintasa, distingue la proteína que gira del producto que libera.

En Biología usa modelos moleculares volumétricos sin rostros ni rasgos de anime. Conserva la identidad de cada pieza y el sentido del flujo. Simplifica los detalles que impidan seguir el cambio principal. Si dos planos muestran el mismo transporte desde ángulos opuestos, identifica los compartimentos.

## Referencia visual y sonora

Consulta la [muestra original de ATP sintasa](references/atp-sintasa.mp4) para calibrar volumen, contraste, cámara y ritmo. Dura 12 segundos. Del segundo 0 al 3 se distingue el complejo completo, del 3 al 6 se ve el rotor en corte lateral, del 6 al 9 la cámara sube sobre la membrana y del 9 al 12 recupera la vista lateral. Escucha cómo se acelera el pulso junto con el rotor.

La referencia de estilo aportada por el usuario, `Download.mp4` de iJEP Studio, dura 61,5 segundos. Entre 0 y 6 s muestra una proteína globular a contraluz sobre la bicapa. Entre 12 y 19 s la vista axial revela el paso a través de la membrana. Entre 36 y 46 s se oyen pulsos agudos cada vez más próximos sobre un fondo grave. Hacia 50 s un rótulo corto señala el canal. La muestra incluida permite trabajar sin acceso al archivo original. Crea escenas y audio propios y omite las marcas de la plataforma.

## Construir la escena

- Usa geometría tridimensional con profundidad, oclusión y paralaje. Representa proteínas como grupos densos de esferas con siluetas irregulares. Conserva cavidades, interfaces y uniones que expliquen el mecanismo. Usa un modelo estructural identificado cuando importe la forma molecular.
- Construye la bicapa con dos superficies de cabezas y una zona interna de colas. Orienta las proteínas transmembrana respecto a esas superficies. Deja sitio al complejo. Si la cámara lateral queda dentro de los lípidos, abre un corte local progresivo en primer plano y conserva ambos lados de la membrana.
- Parte de un fondo azul casi negro. Distingue subunidades estables con azul acero, lavanda o turquesa. Reserva el ámbar para la pieza activa, el cian luminoso para el flujo y el dorado para el producto. Mantén la identidad de cada especie al cambiar de plano. Ajusta esta paleta al proceso.
- Ilumina desde arriba y un lado. Añade sombras de contacto, un borde frío y reflejos pequeños para separar las esferas. Limita el resplandor a los eventos relevantes. Mantén en foco el sitio activo y atenúa las partículas lejanas.
- Anima el medio con fluctuaciones pequeñas y continuas. Distingue difusión aleatoria, flujo dirigido, giro y cambios de conformación. Mantén trayectorias coherentes entre fotogramas. Evita cruces a través de regiones impermeables, piezas flotantes sin anclaje y rotaciones de todo el complejo que oculten el movimiento relativo.

## Cámara y explicación

Abre con un plano que sitúe el mecanismo. Acércate a la interacción, cambia de eje si revela información y vuelve a mostrar el resultado. Usa transiciones suaves y un punto de interés estable. Reserva la vista axial para entender la disposición de las piezas y el perfil para distinguir los compartimentos. Evita que la cámara compense el giro que se quiere enseñar.

Si hacen falta rótulos, muestra uno por evento, en español y con una línea anclada a la estructura. Conserva la lectura del mecanismo sin depender solo del color o del sonido. Adapta el encuadre al lienzo disponible. El formato vertical 9:16 de la muestra sirve para vídeo móvil.

## Sonido del proceso

- Crea una base grave suave y sostenida. Superpón pulsos breves de timbre cristalino para eventos repetitivos y un acento armónico distinto para una liberación o un cambio de estado. Deja espacio para la narración cuando exista.
- Usa el mismo reloj y los mismos eventos para imagen y sonido. Si un rotor acelera, deriva los pulsos de su fase acumulada. Si se bloquea, detén los eventos asociados y deja decaer la reverberación. Evita una pista rítmica independiente que siga sonando cuando la simulación se detiene.
- Para una primera mezcla como la muestra, prueba un grave de 49 Hz y armónicos audibles en móvil, pulsos entre 590 y 1175 Hz con ataque de pocos milisegundos y ecos estéreo suaves. Son elecciones de sonificación, sin equivalencia con sonidos físicos de la molécula.
- En web, activa audio con un gesto del usuario. Ofrece silencio, pausa y repetición. Cancela eventos programados al saltar, reiniciar o desmontar. Al reanudar, reconstruye la fase en curso sin reproducir los eventos omitidos.

## Elegir implementación y verificar

Usa Blender para secuencias prerenderizadas que necesiten iluminación y detalle de primer plano. Usa Three.js con instancias y niveles de detalle cuando el alumno cambie condiciones, gire la cámara o inspeccione componentes. En Luddens, las clases del dominio producen el estado y los eventos. Los visores y el audio los interpretan. Una animación de ejemplo puede usar un recorrido precalculado.

La muestra parte de [PDB 5ARA](https://www.rcsb.org/structure/5ARA), ATP sintasa mitocondrial bovina. La conformación experimental es estática. El movimiento, la bicapa, los trazadores y los tiempos de la muestra son ilustrativos. Identifica estas simplificaciones al entregar material didáctico. Si se enseña el paso preciso de un ion o una reacción, valida el mecanismo antes de representarlo.

Revisa el comienzo, el máximo acercamiento, el cambio de eje y el final. Comprueba en reproducción normal y lenta que se ve el evento, que el audio coincide y que la cámara mantiene la orientación. En una escena interactiva prueba también la ausencia de un recurso, pausa, reanudación, reinicio, silencio y movimiento reducido. En vídeo verifica duración, fotogramas, pista de audio y ausencia de saturación.
