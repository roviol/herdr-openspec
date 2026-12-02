## Context

El mod (`mods/openspec-tracker/`) es hoy puramente de lectura: `scan.mjs` lee `openspec/changes/` (excluyendo `archive/`) y `main.js` solo renderiza y navega ese estado. Ver `proposal.md` para la motivación. El `openspec` CLI expone `openspec archive <change> --yes --json`, que valida, sincroniza las specs principales de forma determinista y mueve la carpeta del change a `archive/YYYY-MM-DD-<change>/` en un solo paso; no expone un comando separado de "solo sincronizar sin archivar" (esa fusión semántica solo existe como skill de agente, `openspec-sync-specs` / `/opsx:sync`).

## Goals / Non-Goals

**Goals:**
- Archivar y pedir sincronización sin salir del panel.
- Mostrar el histórico de archivados sin afectar el rendimiento ni el orden de la vista Panorama/Activo.
- Mantener el mod libre de lógica de fusión de specs (eso ya existe como skill y no debe duplicarse).

**Non-Goals:**
- Reimplementar la fusión semántica de delta specs en JavaScript dentro del mod.
- Permitir deshacer un archivado desde el panel.
- Edición de archivados (la vista es de solo lectura).

## Decisions

**Archivar vía `exec("openspec", ["archive", name, "--yes", "--json"])`.**
El CLI ya hace validación, sincronización determinista de specs y el `mv` en una sola operación atómica a nivel de comando. Reimplementar ese flujo en el mod (como hace `archive.js` internamente con `findSpecUpdates`/`buildUpdatedSpec`) significaría acoplarse a módulos internos no públicos del paquete `@fission-ai/openspec`, que pueden cambiar entre versiones sin aviso. Alternativa descartada: invocar esos módulos internos directamente - más rápido pero frágil y fuera de la superficie pública del CLI.

**Confirmación de tareas pendientes la hace el panel, no `--yes` a ciegas.**
`openspec archive` ya pregunta/bloquea si hay tareas incompletas, pero en modo `--json` no es interactivo (lanza `archive_tasks_incomplete` si falta `--yes`). El panel ya tiene el conteo de tareas de cada change (de `scan.mjs`), así que decide localmente si pedir confirmación y, si el usuario confirma, pasa `--yes` igual. Evita una vuelta extra: ejecutar sin `--yes`, fallar, releer el error y recién ahí confirmar.

**Sincronizar specs no se implementa como llamada directa: se delega a un agente.**
No hay comando de CLI para aplicar solo la fusión de delta→main specs sin archivar (confirmado leyendo `dist/core/archive.js` del CLI instalado: `findSpecUpdates`/`buildUpdatedSpec`/`writeUpdatedSpec` solo se usan ahí, no están expuestos como subcomando). La única fusión "sin archivar" documentada es la skill `openspec-sync-specs`, que es deliberadamente agent-driven (merge semántico de secciones, no solo aplicar un diff). Por eso la acción "Sincronizar specs" del panel usa `run("tab.new", { folder, task: "/opsx:sync <change>", focus: true })` para abrir una pestaña de agente con esa tarea, en vez de escribir specs desde el mod. Alternativa descartada: que el mod llame igual a `openspec archive --skip-... ` y luego mueva la carpeta archivada de vuelta a `changes/` para "deshacer" el archivado y simular un sync aislado - es una manipulación de directorios no soportada por el CLI y deja al mod responsable de un estado a medio camino si algo falla entre medio.

**Vista Archivados con escaneo separado y perezoso.**
`scan.mjs` gana una función exportada adicional (p. ej. `scanArchive(root)`) que lee `openspec/changes/archive/`, con la misma forma de datos que un change normal (nombre, artefactos, resumen de tareas) pero sin mtime recursivo profundo innecesario. `main.js` solo la invoca (otro `exec`/`runScan`-like call) cuando `this.view === "archived"` se activa por primera vez o se refresca manualmente esa vista; nunca desde el `cx.timer.every` del refresco automático ni desde el `watchFolder` existente, que sigue apuntando solo a `openspec/changes/` tal como está hoy. Así la carga de Archivados no compite con el refresco de Activo/Panorama ni cambia su cadencia.

**Estado de ejecución por change, no global.**
Cada fila de Panorama (y el header de Activo) necesita saber si *su* change está archivando/sincronizando, para deshabilitar solo ese control. Se guarda en el `View` un `Set`/mapa `name -> "archiving" | null` en memoria (no en `localStorage`: es transitorio, no debe sobrevivir a un reinicio del panel).

## Risks / Trade-offs

- [`openspec` no está en el PATH del proyecto/máquina remota] → el `exec` falla y el panel muestra el mismo tipo de error que ya maneja para `node` ausente; no es un caso nuevo de manejo, es el mismo `catch` de `runScan`.
- [El usuario no tiene un agente configurado o la acción `tab.new` con `task` abre un agente sin contexto de OpenSpec] → fuera de control del mod; se documenta en el RECIPE.md que "Sincronizar specs" abre una pestaña de agente, para que la persona sepa qué esperar.
- [Archivar en un proyecto remoto (`on`) tarda o la conexión se corta a mitad de la operación] → el `exec` ya tiene `timeout`; si falla a mitad, el peor caso es el mismo que falla hoy un `openspec archive` manual desde esa terminal (estado parcial que el propio CLI previene con su validación antes de escribir). El panel no agrega nueva exposición.
- [Botones de Archivar/Sincronizar generan ruido visual en filas angostas] → se agregan como íconos pequeños, igual de discretos que el control de refresco (`⟳`) ya existente en el header.

## Open Questions

Ninguna: la decisión de no reimplementar el merge de specs en el mod y de delegar a un agente para sincronizar ya resuelve la única ambigüedad real (qué hacer cuando el CLI no expone "solo sincronizar").
