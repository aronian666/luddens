# Luddens: arquitectura educativa y técnica

**Estado:** diseño objetivo para una migración progresiva. Las secciones «Punto de partida» y «Práctica actual» describen código existente; el resto define cómo debe evolucionar la plataforma.

Luddens enseña un concepto en el mismo entorno en que el estudiante puede ponerlo a prueba. La cámara que muestra el núcleo de un átomo, el modelo que el estudiante modifica y las reglas que comprueban su respuesta trabajan sobre la misma representación científica. No hace falta producir una animación independiente para cada explicación.

## Unidad jugable: Dentro del átomo

El [mapa](../src/lib/atom/AtomicPath.svelte) de `/quimica/atomo` tiene dos paradas. Ambas son accesibles desde el principio. La primera estrella indica qué tema sugerir a continuación, sin impedir practicar el otro. El progreso anterior se conserva por separado y se importa la mejor marca de cada grupo de ejercicios, sin sumar rondas distintas.

- `/quimica/atomo/construir`: formar un átomo neutro ajustando protones, neutrones y electrones de manera independiente.
- `/quimica/atomo/variantes`: encontrar isótopos, isóbaros, isótonos y especies isoelectrónicas en una sola ronda mixta.

Cada enlace inicia una introducción breve con voz, subtítulos y una animación por escena del [guion](../src/lib/atom/atomic-unit.svelte.ts). «Saltar animación» abre directamente la primera pregunta. Si se ve hasta el final, la escena se convierte en un laboratorio libre sin reloj. «Empezar ejercicios» inicia la ronda. El laboratorio también se abre desde el mapa en `/quimica/atomo/laboratorio`, pero no desde una ronda activa. Al agotarse el tiempo, se muestran los puntos y las estrellas de la ronda y se vuelve automáticamente al mapa de Átomo.

### Actualizar la narración

Se sirve un MP3 por paso desde `static/audio/atomo/<tema>-<paso>.mp3`. La reproducción no necesita una voz instalada, claves ni un servicio de síntesis en ejecución. Si cambia `text`, hay que sustituir también el MP3 correspondiente; si cambia un identificador, revisar además el progreso guardado.

Los clips se sintetizaron localmente con Piper 1.9.2 y [es_MX-ald-medium](https://huggingface.co/rhasspy/piper-voices/tree/main/es/es_MX/ald/medium) (el [modelo](https://huggingface.co/rhasspy/piper-voices/blob/main/es/es_MX/ald/medium/MODEL_CARD) identifica el conjunto de datos como Unlicense). Para regenerar un clip con `uv` y FFmpeg, descarga el `.onnx` y su `.onnx.json` juntos fuera de `static/`. Por ejemplo, desde la raíz, con ambos en `.svelte-kit/`:

```sh
printf '%s\n' 'Vamos a construir carbono. Pon seis protones en el núcleo. Ellos deciden qué elemento es.' | uvx --python 3.12 --from piper-tts==1.9.2 piper -m .svelte-kit/es_MX-ald-medium.onnx --length-scale 0.87 -f .svelte-kit/narration.wav
ffmpeg -i .svelte-kit/narration.wav -af apad=pad_dur=0.25 -b:a 64k static/audio/atomo/construir-protones.mp3
```

Escribe las fórmulas como deben sonar («zeta», «igual a», «carbono catorce»). Verifica el audio y el avance hasta el próximo reto sin `speechSynthesis`. El modelo de voz no se distribuye con la aplicación.

## Cursos y caminos de aprendizaje

Cada curso tiene su propio currículo y progreso. Añadir un curso implica registrar su contenido, no duplicar el sistema de navegación ni el de evaluación.

| Curso                   | Primeros contenidos                                       | Ejemplo de interacción                                             |
| ----------------------- | --------------------------------------------------------- | ------------------------------------------------------------------ |
| Química                 | Átomos, configuración electrónica, moléculas y reacciones | Modificar un núcleo y comparar isótopos.                           |
| [Biología](/src/routes/biologia/+page.svelte) | Niveles de organización de la materia viva | Seguir el ciclo ATP–ADP desde las moléculas hasta el trabajo celular. |
| Anatomía                | Células, tejidos, órganos y sistemas                      | Localizar una estructura en una imagen o modelo 3D.                |
| Matemática              | Funciones y gráficas                                      | Variar un parámetro y observar cómo se transforma la curva.        |
| Física                  | Vectores, movimiento y fuerzas                            | Descomponer un vector en el plano.                                 |
| Razonamiento Matemático | Combinaciones, secuencias y patrones                      | Formar parejas, descartar duplicados y después deducir la fórmula. |
| Razonamiento Verbal     | Comunicación, categorías gramaticales y vocabulario       | Clasificar palabras en una oración y desbloquear vocabulario.      |

En Razonamiento Verbal, el diccionario contiene las acepciones y los ejemplos. El progreso personal registra qué palabras se han descubierto y cuánto se han practicado. Descubrir una palabra no significa dominarla.

### Biología por niveles de organización

La portada `/` permite elegir Química o Biología. Los dos cursos usan el [mapa de ramificaciones](../src/lib/campaign/CourseGraph.svelte). En `/biologia`, el [recorrido](../src/lib/biology/organization.ts) distribuye Bioquímica entre los niveles de organización. Biología empieza por las moléculas que hacen posible la vida. Las ramas inorgánica y orgánica convergen en [¿Qué es el ATP?](../src/lib/biology/biochemistry/catalog.ts). La composición del átomo se estudia en Química. En Biología se pueden consultar los bioelementos desde las propiedades del oxígeno. Macromolécula conecta las proteínas con las enzimas y los ácidos nucleicos con ADN y ARN. Organelo y Célula integran estos procesos antes de pasar a Tejido, Órgano, Sistema y Organismo.

El [catálogo](../src/lib/biology/biochemistry/catalog.ts) organiza los componentes por familia y reutiliza los símbolos y nombres de la tabla periódica. Cada componente expone propiedades, una función biológica y un proceso.

En el [modelo](../src/lib/biology/biochemistry/model.ts), cada acción recibe los recursos disponibles y devuelve los que quedan después del paso. Distingue los insumos que transforma de los requisitos que siguen disponibles, como una enzima. Un proceso compone acciones y otros procesos. Si falta un requisito, conserva el resultado anterior y señala dónde se detuvo. Los recursos expresan disponibilidad cualitativa. El modelo omite intermediarios y no calcula balances de masa ni velocidades.

En `/biologia/molecula/atp` se introduce el trifosfato de adenosina antes de usarlo en otros procesos. El primer paso muestra la hidrólisis, el segundo la regeneración. En `/biologia/organelo/mitocondria`, la animación de la ATP sintasa parte de [PDB 5ARA](https://www.rcsb.org/structure/5ARA). La rotación y los trazadores son ilustrativos. Las demás escenas usan [esferas proyectadas desde coordenadas 3D](../src/lib/biology/biochemistry/molecular-view.ts). La [guía de animación](../.agents/skills/molecular-animation/SKILL.md) describe el estilo.

En `/biologia/celula/nutricion`, compara el proceso completo con dos variantes. Sin GLUT se detiene el transporte. Sin oxígeno se conserva el ATP neto de la glucólisis y se detiene la etapa mitocondrial. En `/biologia/macromolecula/acidos-nucleicos`, sustituir la quinta base G por A en la hebra molde cambia el segundo codón del ARNm de GCU a GUU y la alanina por valina.

### Ramas disponibles en Química

En `/quimica`, las conexiones entre unidades orientan el estudio. Cada unidad se puede abrir directamente. El [mapa de Química](../src/lib/chemistry/map.ts) define tanto las ramas visibles como los enlaces que aparecen al salir de cada unidad.

- Desde Moléculas se puede continuar con Orgánica, Inorgánica, Reacciones, Moles o Mezclas y soluciones.
- Ácidos y bases reúne las funciones inorgánicas y las reacciones. Incluye el pH, el pOH y el producto iónico del agua.
- Moles se conecta con las concentraciones en Mezclas y soluciones y con las reacciones en Estequiometría.
- Neutralización reúne Ácidos y bases, Mezclas y soluciones y Estequiometría. Las rondas conservan sus identificadores en `/quimica/soluciones/pruebas/` para mantener el progreso.
- Gases ideales sale de Moles. Sus seis prácticas de `/quimica/gases` suman estrellas al mapa de Química.

El [catálogo de orgánica](../src/lib/organic/catalog.ts) alimenta los ejemplos, las rondas y el laboratorio de `/quimica/organica`. Los dibujos muestran conectividad. La numeración identifica los carbonos de la cadena principal o del anillo, incluso al invertir la vista. Las rondas alternan entre elegir un nombre, identificar una estructura y escribir un nombre sistemático.

### Un grafo por curso

El camino se representa de arriba abajo como un grafo dirigido sin ciclos. Las unidades agrupan temas y subtemas; las flechas indican requisitos, no simplemente el orden de presentación. Se pueden abrir varias ramas a la vez y reunirlas en un nodo posterior.

```mermaid
graph TD
    A[Partículas subatómicas] --> B[Protones y neutrones]
    A --> C[Electrones]
    B --> D[Número atómico]
    B --> E[Número másico]
    D --> F[Isótopos]
    E --> F
    D --> G[Isóbaros]
    E --> G
    C --> H[Niveles de energía]
    H --> I[Orbitales]
    I --> J[Configuración electrónica]
    F --> K[Comparación de núcleos]
    G --> K
```

Ejemplo de estructura, no temario definitivo. La rama de configuración electrónica no bloquea la de isótopos.

- Cada nodo declara un identificador estable, título, requisitos y referencias a sus clases, prácticas y simuladores disponibles. Varios nodos pueden reutilizar un simulador.
- Los nodos sin requisitos son puntos de entrada. Los demás se habilitan cuando se cumplen **todos** sus requisitos. La primera estrella satisface el requisito de una práctica.
- El currículo es la única fuente de dependencias. Los accesos a clases, prácticas y laboratorios no definen árboles paralelos. La posición visual no determina los desbloqueos.
- Antes de publicar un curso se comprueba que no haya identificadores duplicados, referencias inexistentes ni ciclos.
- El progreso se identifica por curso, nodo y actividad, no por el título ni por la posición en una lista. Reordenar una rama no debe alterar lo ganado.

## Experiencias de un nodo

| Acceso        | Qué hace el estudiante                                             | Qué se registra                                         |
| ------------- | ------------------------------------------------------------------ | ------------------------------------------------------- |
| **Aprender**  | Sigue la explicación, manipula el modelo y comprueba lo entendido. | Paso alcanzado y finalización.                          |
| **Practicar** | Reconoce, relaciona o recuerda conceptos en rondas breves.         | Puntos, racha de la ronda, estrellas y mejor marca.     |
| **Explorar**  | Usa libremente el laboratorio cuando el tema dispone de uno.       | Estado de trabajo cuando corresponda, sin calificación. |

Los retos guiados forman parte de la clase. El laboratorio no es otra prueba obligatoria. Las tres estrellas miden el rendimiento en una práctica, no la visita a tres modalidades.

### Aprender: explicar y actuar en la misma escena

Cada paso tiene una identidad estable, un estado recuperable y una condición de avance. El director de la clase coordina cámara, resaltados, anotaciones, explicación y turno del estudiante. Puede esperar a que termine una animación o a que el modelo satisfaga una condición. Los errores se explican y permiten reintentar sin perder puntos.

**Primera clase de referencia: isótopos.**

1. Mostrar carbono-12 neutro. Acercar la cámara al núcleo y distinguir sus seis protones y seis neutrones.
2. Añadir visualmente un neutrón al modelo y comparar carbono-12 con carbono-13. Es una representación de la composición, no la simulación de una reacción nuclear.
3. Ceder el control: «Construye carbono-14 neutro». Comprobar seis protones, ocho neutrones y seis electrones. Si cambia el número de protones, explicar por qué cambia el elemento.
4. En la clase de isóbaros, reutilizar el visor para comparar carbono-14 y nitrógeno-14: mismo número másico, distinto número atómico.

El estudiante puede pausar, repetir o retroceder. Al cambiar de paso se cancelan las animaciones pendientes y se reconstruye el estado del paso, sin depender de reproducir la animación al revés.

### Explorar: compartir herramientas, no sobrescribir sesiones

Al abrir el laboratorio desde una clase se conserva el paso, el modelo, la cámara y la selección. Al regresar se restaura ese contexto. La exploración libre no modifica la respuesta de una práctica activa ni detiene su reloj. Inspeccionar un átomo desde una molécula debe conservar el tablero molecular y su selección.

El editor completo, con paneles, lienzo, herramientas e inspector, se reserva para el laboratorio. La clase y la práctica muestran solo el visor y los controles que necesita el reto actual.

### Practicar: reconocimiento, asociación y recuerdo activo

El objetivo se define por lo que debe demostrar el estudiante, no por la tecnología de la vista. En Anatomía, una misma mitocondria permite tres variantes:

- **Reconocer:** resaltar la estructura y elegir su nombre.
- **Localizar:** dar el nombre y seleccionar la estructura en la célula.
- **Recordar:** resaltar la estructura y escribir el nombre sin alternativas.

En Química, la práctica de un subtema puede centrarse en una relación. Una ronda de repaso puede mezclar las relaciones ya estudiadas.

#### Práctica actual: Relaciones atómicas

[`AtomMatchRound`](../src/lib/atom/matching.svelte.ts) presenta una referencia, una pareja válida y dos distractores. Alterna en bloques mezclados las [cuatro relaciones](../src/lib/atom/match-atoms.ts): isótopos, isóbaros, isótonos y especies isoelectrónicas.

Se conserva el flujo de campaña:

1. Mostrar una pregunta, el tiempo y el marcador. Aceptar una sola entrega y bloquear nuevas respuestas durante la devolución.
2. En un acierto, incrementar la racha **antes** de aplicar el [multiplicador](../src/lib/campaign/scoring.ts): 100 puntos de base, ×2 desde el tercer acierto consecutivo y ×3 desde el sexto.
3. En un error, reiniciar la racha sin quitar puntos ni estrellas. Mostrar el resultado con texto y avanzar automáticamente en ambos casos si la ronda continúa.
4. Guardar cada estrella al cruzar su umbral. Al repetir, reiniciar puntos y racha de la ronda y conservar la mejor marca.

En las [rondas de Átomo](../src/lib/atom/rounds.ts), los umbrales actuales son 800, 1700 y 3200 puntos. Relaciones atómicas dura 150 segundos. La cola de pedidos aleatorios continúa después de ganar las tres estrellas. Consulta la [guía de pruebas](../.agents/skills/campaign-trials/SKILL.md). Estos valores no son requisitos universales para otros cursos.

## Arquitectura técnica

### Punto de partida

Ya existen una [clase `Atom`](../src/lib/atom/atom.ts), una [interfaz para enlaces](../src/lib/atom/bonding.ts) y una [unidad de Átomo](../src/lib/atom/atomic-unit.svelte.ts). Los visores de [átomos](../src/lib/atom/atom-visual.ts), [moléculas](../src/lib/molecule/molecule-visual.ts) e [interacciones](../src/lib/chemistry/interaction-visual.ts) crean sus propios renderizadores de Three.js. La migración extraerá responsabilidades comunes de estas implementaciones sin sustituir sus reglas científicas.

### Responsabilidades y organización objetivo

| Área propuesta             | Responsabilidad                                                                   |
| -------------------------- | --------------------------------------------------------------------------------- |
| `src/lib/core/`            | Registro de cursos, currículo, desbloqueos, progreso, colecciones y persistencia. |
| `src/lib/courses/<curso>/` | Dominio, simulaciones, temas, guiones y ejercicios específicos del curso.         |
| `src/lib/learning/`        | Director de clases, pasos recuperables, sesiones de práctica y retroalimentación. |
| `src/lib/engine/`          | Herramientas gráficas 2D y 3D, cámara, animación, selección y anotaciones.        |
| `src/lib/shared/`          | Matemática, unidades y notación que realmente compartan varios cursos.            |
| `src/lib/ui/`              | Componentes Svelte para el camino, la clase, el reto y el laboratorio.            |

Extraer módulos cuando exista un caso real que los necesite. No es necesario crear carpetas vacías ni reescribir todo el proyecto antes de probar una clase.

### Modelos, sesiones y vistas

- **Dominio:** clases TypeScript en `.ts`, con estado privado, colecciones de solo lectura, getters para valores derivados y métodos para acciones validadas. Una acción rechazada no altera el modelo ni el historial.
- **Sesión:** clases reactivas en `.svelte.ts` para coordinar modelo, selección, historial y progreso. Guardar datos mediante instantáneas tipadas y reconstruir las instancias al restaurar.
- **Escena:** representa el modelo y expone operaciones visuales. Un átomo puede mostrarse en 3D, en un diagrama de orbitales o en notación nuclear sin duplicar el estado científico.
- **Clase guiada:** dirige las acciones y la explicación. Consultar la configuración electrónica es responsabilidad del dominio; mostrar su construcción paso a paso es responsabilidad de la clase.
- **Svelte:** presenta el estado, gestiona foco y controles y traduce la entrada del usuario en acciones. No decide si una respuesta científica es correcta.

Usar herencia solo para compartir comportamiento concreto. Preferir composición entre escalas: una molécula contiene átomos y enlaces, no hereda de `Atom`. Consume la información necesaria para enlazar, no la representación de cada núcleo. Del mismo modo, un órgano no necesita instanciar todas sus células para permitir la inspección de un tejido.

En el modelo atómico, el número atómico es la cantidad de protones, el número másico suma protones y neutrones, y la carga en unidades elementales resta electrones a protones. El número másico no equivale a la masa isotópica ni al peso atómico estándar del elemento.

### Motores y representaciones

- **3D — Three.js:** centralizar creación y limpieza del renderizador, cámara, iluminación, tamaño, selección, animaciones y liberación de recursos. Compartir infraestructura no obliga a mantener una escena global única.
- **2D — candidato: Konva.js:** antes de adoptarlo, probar vectores manipulables en un plano cartesiano y la formación de parejas en combinaciones. Verificar interacción táctil, cambio de tamaño y reutilización entre cursos. No sustituir los lienzos actuales sin validar la alternativa.
- **Texto — Svelte y HTML:** preferir controles y texto accesibles para palabras, oraciones y respuestas. Un curso de texto no debe cargar Three.js para funcionar.

Los motores representan el estado; no calculan las reglas de aprendizaje ni las científicas. La biblioteca de animación queda por decidir según las necesidades de la primera clase.

## Migración y criterios de aceptación

1. Registrar cursos y validar grafos. Migrar las rutas y el progreso mediante una correspondencia explícita entre niveles publicados y actividades nuevas.
2. Extraer la infraestructura 3D común y evaluar la alternativa 2D sin interrumpir las rondas existentes.
3. Integrar el director de clases y la práctica en una primera unidad de estructura atómica. Validar el recorrido completo de isótopos antes de generalizarlo.
4. Migrar los demás temas de Química e incorporar progresivamente los otros cursos según sus ejercicios específicos.
5. **Última fase, fuera del alcance actual:** diseñar e implementar las preguntas de Admisión UNSA. No condicionan los desbloqueos actuales.

Antes de dar por terminada cada migración:

- [ ] Cambiar de curso y reordenar temas conserva el progreso; los nodos con varios requisitos esperan a que se cumplan todos.
- [ ] Repetir un paso y volver del laboratorio restaura la escena, la selección y el reto sin acciones pendientes del paso anterior.
- [ ] La práctica acepta un intento por pregunta, avanza tras ambos resultados y conserva las estrellas y la mejor marca al repetir.
- [ ] La primera estrella permite avanzar en las ramas correspondientes. Los enlaces publicados siguen llegando a su actividad.
- [ ] Las escenas liberan sus recursos al desmontarse. El flujo se puede completar en escritorio y móvil, con foco de teclado útil al cambiar de pregunta.
- [ ] `pnpm check` y `pnpm build` terminan correctamente tras los cambios de aplicación.
