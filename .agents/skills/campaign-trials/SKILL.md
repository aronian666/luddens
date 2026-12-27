---
name: campaign-trials
description: Diseña, implementa y revisa las pruebas y misiones de Luddens. Aplica turnos cronometrados con pedidos aleatorios sin límite, colas, rachas, estrellas y animaciones de acierto y error.
---

# Pruebas de campaña

Usa el ritmo de los pedidos de Overcooked 2 como referencia para todas las pruebas. Conserva la identidad visual y las reglas científicas de Luddens. Las introducciones, la exploración libre, el repaso específico de errores y las misiones con un objetivo único tienen su propio cierre. Reserva el editor completo para laboratorios.

## Turnos y pedidos

- Inicia el reloj al entrar en la práctica. El turno termina al agotar el tiempo. Ganar tres estrellas, completar una lista o superar una marca permite seguir jugando. Muestra tiempo restante, pedido activo, cola y marcador. Evita presentar el tamaño del banco como límite de entregas.
- Genera pedidos aleatorios válidos de forma continua. Mezcla el banco y vuelve a llenarlo antes de vaciar la cola. Mantén la variedad de los tipos de reto. Evita repeticiones consecutivas cuando haya alternativas. Al cambiar el límite de elementos, respeta los objetivos que sigan siendo válidos.
- Reutiliza `src/lib/campaign/orders.svelte.ts` y `OrderStrip.svelte`. Muestra tres pedidos, uno en edición. Si se puede elegir, conserva el texto, las selecciones y la construcción de cada pedido al cambiar. En una secuencia obligatoria, muestra lo que viene y mantén el orden. Los títulos de la cola no deben revelar respuestas.
- En tareas cortas con vencimiento individual, escalona los primeros plazos. Muestra los segundos y la barra de cada pedido. Al caducar, reemplázalo, avisa y reinicia la racha. En construcciones de varios pasos usa el reloj global y conserva la estructura entre pasos. Ajusta los segundos a la dificultad.
- Calcula los plazos con un reloj monotónico. Comprueba al entregar tanto el tiempo como la identidad del pedido. Evita aceptar una respuesta anterior en el siguiente reto. Libera los intervalos al desmontar y conserva el reloj de las sesiones persistentes al cambiar de vista.

## Entrega y respuesta visual

- Mantén el reto y su acción principal juntos. Usa controles secundarios para pistas e inspección. Una entrega válida cuenta una vez. Bloquea reenvíos y cambios durante la devolución. Tras una respuesta breve avanza automáticamente, también al fallar. Una edición incompleta puede señalarse para corregirla. Devuelve el foco al enunciado o al campo que corresponda.
- En cada acierto y error muestra `DeliveryEffect.svelte` junto con texto. Para entregas consecutivas usa un bloque `{#key resultado}` si el componente sigue montado. Un acierto lleva destellos, una marca de verificación, los puntos reales y el multiplicador activo. El error lleva una cruz y una sacudida breve. Respeta `prefers-reduced-motion`. La animación no debe interceptar clics ni ocultar la corrección.
- Usa `scoring.ts` y `RoundScore.svelte` en prácticas por puntos. Incrementa la racha antes del multiplicador. El fallo conserva puntos y estrellas, y deja la racha en cero. Guarda cada estrella al cruzar su umbral. La primera satisface los requisitos que dependan de la prueba. Al repetir reinicia el turno y conserva la mejor marca.
- En el examen de Nomenclatura conserva los bloques equilibrados de 17 pedidos, sin pistas y en orden de llegada. Continúa tras cada bloque. Evalúa el mejor bloque completo con los mínimos por tipo de respuesta. Guarda los errores para el repaso y separa su resultado de la nota.

## Verificación

Prueba en escritorio y móvil un acierto, un error, una entrega duplicada, un cambio de pedido con borrador, un vencimiento y el fin del reloj. Supera el tamaño del banco y las tres estrellas en un mismo turno. Comprueba que no se admiten respuestas tardías, que las animaciones se repiten y que al volver o repetir persisten las mejores marcas. Ejecuta `pnpm check` y `pnpm build`.
