## Why

Hoy el panel deja archivar un change y pedir su sincronización de specs, pero no ofrece ninguna acción para retomar la implementación (`/opsx:apply`) ni para ajustar un punto puntual del plan (`/opsx:update`) sin salir a la terminal. Tampoco hay forma de mirar `design.md` u otro artefacto de contexto desde el panel: solo se sabe si existen, no qué dicen. El usuario quiere poder continuar un change interrumpido y afinar una tarea/spec concreta desde el mismo lugar donde ve el progreso, y poder consultar el resto del contexto (design, proposal, specs) sin que eso compita visualmente con las tareas, que siguen siendo lo importante.

## What Changes

- Nueva acción "Aplicar" sobre el change activo (y sobre cada fila de Panorama): abre una pestaña de agente con la tarea `/opsx:apply <change>`, igual patrón que "Sincronizar specs" (el panel no ejecuta nada él mismo, delega siempre en una pestaña de agente nueva).
- Nueva acción "Actualizar" sobre el change activo: abre un diálogo simple para describir qué tarea/punto/spec ajustar y, al confirmar, abre una pestaña de agente con la tarea `/opsx:update <change> <descripción>`.
- Nuevo control no invasivo en la vista Activo para ver el contenido de `proposal.md`, `design.md` y las delta specs del change activo, como una capa secundaria (colapsada por defecto) que no desplaza ni opaca la lista de tareas.
- Las acciones nuevas respetan el patrón ya existente de "siempre abrir pestaña nueva" (no se intenta detectar ni reusar una sesión de agente existente desde el mod).

## Capabilities

### New Capabilities

(ninguna)

### Modified Capabilities

- `change-panel-actions`: agrega las acciones "Aplicar" y "Actualizar" sobre el change activo y sobre las filas de Panorama, con el mismo patrón de pestaña de agente que ya usa "Sincronizar specs".
- `active-change-view`: agrega un visor no invasivo (colapsado por defecto, no compite con la lista de tareas) del contenido de `proposal.md`, `design.md` y las delta specs del change activo.

## Impact

- `mods/openspec-tracker/main.js`: nuevos botones y handlers para Aplicar y Actualizar; nuevo bloque colapsable de visor de contexto en la vista Activo; uso de `readTextFile` (ya importado de `herdr`) para leer `proposal.md`/`design.md`/`specs/**/*.md` bajo demanda.
- `mods/openspec-tracker/model.js`: sin cambios de esquema de datos; posible helper para listar rutas de delta specs a partir de `change.artifacts`.
- No afecta al escáner (`scan.mjs`/`parse.mjs`): el visor lee archivos directamente, no agrega campos al JSON del escaneo.
