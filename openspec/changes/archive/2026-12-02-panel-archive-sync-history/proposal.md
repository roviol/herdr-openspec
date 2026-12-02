## Why

Hoy el panel de OpenSpec Tracker es de solo lectura: para archivar un change o sincronizar sus delta specs con las specs principales, el usuario tiene que salir del panel e ir a una terminal o a un agente. Eso rompe el flujo justo en el momento en que el panel ya le está diciendo "listo para archivar". Además no hay ninguna forma de ver qué changes se archivaron antes: una vez que un change pasa a `archive/`, desaparece del panel sin dejar rastro.

## What Changes

- Cada change listado en la vista Panorama (y el change mostrado en Activo) gana dos acciones: **Archivar** y **Sincronizar specs**.
  - **Archivar** ejecuta `openspec archive <change> --yes --json` sobre la raíz del proyecto enfocado (local o remoto, igual que el escáner). Si el change tiene tareas sin completar, el panel pide confirmación antes de ejecutar. El comando ya sincroniza las specs principales como parte del archivado (comportamiento nativo de `openspec archive`); no hace falta sincronizar antes.
  - **Sincronizar specs** no reescribe las specs principales desde el propio mod (esa fusión es semántica y hoy solo existe como skill de agente, `openspec-sync-specs` / `/opsx:sync`). En su lugar, la acción abre una pestaña de agente en la carpeta del proyecto con la tarea `/opsx:sync <change>`, para que el agente aplique la fusión. El mod nunca escribe él mismo sobre `openspec/specs/`.
- Se agrega una vista nueva **Archivados**, separada de Panorama y Activo, de solo lectura: lista los changes bajo `openspec/changes/archive/` (nombre con fecha, artefactos presentes, resumen de tareas si tenían `tasks.md`). No se mezcla con la lista de changes activos ni afecta su orden, conteos o ruido visual; se carga solo cuando el usuario abre esa vista (no en cada refresco automático de Panorama/Activo).
- Se actualiza la garantía de "solo lectura" del mod: el mod sigue sin escribir nunca directamente sobre `openspec/`, pero ahora puede, a pedido explícito del usuario, invocar `openspec archive` (que sí escribe) o abrir un agente para sincronizar. Fuera de esas dos acciones explícitas, el comportamiento de solo lectura no cambia.

## Capabilities

### New Capabilities
- `change-panel-actions`: acciones de Archivar y Sincronizar specs sobre un change, disponibles desde Panorama y Activo, con confirmación cuando hay tareas pendientes y manejo de error/éxito.
- `archived-changes-history`: vista Archivados de solo lectura, con su propio escaneo bajo demanda de `openspec/changes/archive/`, separada de la lista de changes activos.

### Modified Capabilities
- `changes-overview`: las filas de la vista Panorama exponen los controles de Archivar y Sincronizar, y el encabezado del panel gana la entrada a la vista Archivados.
- `herdr-app-mod-integration`: la garantía de solo lectura sobre `openspec/` se acota a "salvo que el usuario dispare explícitamente Archivar o Sincronizar desde el panel".

## Impact

- `mods/openspec-tracker/main.js`: nuevos controles en las filas de Panorama y en el encabezado de Activo, nueva vista "Archivados", estado de confirmación/ejecución por change.
- `mods/openspec-tracker/scan.mjs`: nueva función de escaneo de `openspec/changes/archive/`, invocada solo al abrir la vista Archivados (no en el escaneo regular).
- `mods/openspec-tracker/model.js`: helpers puros para decidir cuándo pedir confirmación antes de archivar.
- Depende de `openspec` instalado en el PATH del proyecto (local o remoto vía `exec`/`on`), y de que exista un agente disponible para la acción Sincronizar.
