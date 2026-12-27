---
name: simulator-workspace
description: Diseña, implementa y revisa los laboratorios de Luddens con una distribución de editor tipo Figma. Úsala para el lienzo, los paneles y las herramientas de una vista de laboratorio.
---

# Espacio de trabajo de los laboratorios

Reserva el marco de editor tipo Figma y `LaboratoryWorkspace.svelte` para las vistas de laboratorio. Las pruebas y misiones tienen una pantalla centrada en el reto activo, con el marcador y las acciones que necesita la ronda. Pueden reutilizar el modelo, los visores y los controles del laboratorio.

| Ubicación | Qué contiene |
| --- | --- |
| Izquierda | Elementos, muestras, capas o experimentos que el usuario puede añadir, elegir o seleccionar. |
| Centro | El lienzo, tablero o visor principal. Muestra aquí el modelo y el resultado visible de las acciones. |
| Abajo | Las herramientas y las acciones de la mesa, como seleccionar, añadir, enlazar, deshacer, reproducir y reiniciar, según el simulador. |
| Derecha | El inspector. Edita aquí las propiedades del elemento seleccionado y los parámetros de la simulación, como cantidades o condiciones. Cuando haga falta una selección, indica qué debe seleccionar el usuario. |

La función de un control determina su ubicación. En Moléculas, la lista de átomos va a la izquierda, la herramienta **Enlazar** abajo y la edición del átomo seleccionado a la derecha. En Reacciones, los experimentos disponibles van a la izquierda, el recipiente al centro, las acciones de reproducción abajo y las cantidades editables a la derecha.

## Implementación y revisión

- Usa `src/lib/laboratory/LaboratoryWorkspace.svelte` como base del laboratorio. Asigna el contenido a los snippets `layers`, `canvas`, `tools` e `inspector`. Si falta una capacidad común, ajusta ese componente para que los laboratorios compartan la estructura.
- En escritorio, verifica las cuatro zonas en la misma pantalla y dale al lienzo el espacio principal. En pantallas estrechas, usa el selector de paneles del componente compartido, conserva la selección y deja la barra de herramientas accesible abajo.
- Comprueba el recorrido real de la tarea: elegir un elemento a la izquierda, verlo al centro, usar una herramienta abajo y editar sus propiedades a la derecha. Repite el recorrido en una pantalla estrecha si cambia la navegación. Si una vista tiene el marco compartido, revisa también el contenido de cada zona.
