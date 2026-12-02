## 1. Modelo: confirmación y estado de ejecución

- [x] 1.1 En `model.js`, agregar un helper puro `needsArchiveConfirmation(change)` que devuelva `true` cuando `change.total > 0 && change.done < change.total`.
- [x] 1.2 En `model.js`, agregar un helper puro para formatear el mensaje de confirmación (p. ej. `pendingTasksMessage(change)` → `"3 tareas pendientes"`).

## 2. Escáner: archivados bajo demanda

- [x] 2.1 En `scan.mjs`, extraer `readChange` para que sea reutilizable también sobre carpetas de `archive/` (ya lo es; verificar que no asuma que el nombre no tiene prefijo de fecha).
- [x] 2.2 En `scan.mjs`, agregar y exportar `scanArchive(start)`: igual que `scan`, pero lee `openspec/changes/archive/` y devuelve `{ root, archiveDir, sep, changes }` ordenados por `mtime` descendente.
- [x] 2.3 Actualizar el bloque `isMain` de `scan.mjs` para aceptar un segundo argumento `--archive` (o variable de entorno equivalente) que invoque `scanArchive` en vez de `scan`, para poder ejecutarlo igual que el escaneo normal vía `exec`/`-e` remoto.
- [x] 2.4 Confirmar que `bundleScanner` en `model.js` sigue funcionando sin cambios para este script (reutiliza el mismo patrón de inlining de `parse.mjs`).

## 3. Panel: acciones Archivar y Sincronizar

- [x] 3.1 En `main.js`, agregar estado `this.busy` (mapa `name -> "archiving"` o similar) inicializado vacío en `init`.
- [x] 3.2 Implementar `archive(name, cx)`: si `needsArchiveConfirmation` es verdadero y no viene de una confirmación ya aceptada, mostrar un diálogo de confirmación (usar el mecanismo de diálogo disponible en `gpui-kit`/`herdr`; si no hay uno dedicado, usar un overlay simple con botones Confirmar/Cancelar) antes de continuar.
- [x] 3.3 Al confirmar (o si no hace falta confirmar), marcar `this.busy[name] = "archiving"`, ejecutar `exec("openspec", ["archive", name, "--yes", "--json"], { cwd: loc.cwd, on: loc.on, timeout: 30000 })`, y al terminar limpiar `this.busy[name]`.
- [x] 3.4 En éxito (código 0): limpiar `this.error`, forzar `this.refresh(cx)`; si `name === this.shown?.name`, soltar `this.shownName` para que el panel vuelva a la selección automática.
- [x] 3.5 En error (código distinto de 0): guardar el mensaje (igual que `runScan` hace con `r.stderr || r.stdout`) en un estado de error visible solo para ese change (p. ej. `this.actionError = { name, message }`), sin tocar `this.data`.
- [x] 3.6 Implementar `requestSync(name, cx)`: resolver `loc.cwd`/`loc.on` igual que `runScan`, y llamar `run("tab.new", { folder: loc.cwd, task: \`/opsx:sync ${name}\`, focus: true })`. No requiere `cx.spawn` ni manejo de resultado (la acción es "disparar y olvidar").
- [x] 3.7 Agregar los controles "Archivar" y "Sincronizar specs" a cada fila de `overview()` (junto a los datos existentes de la fila), deshabilitados mientras `this.busy[c.name]` esté activo.
- [x] 3.8 Agregar los mismos controles al encabezado de `activeView()` para el change mostrado (`c`).
- [x] 3.9 Mostrar el error de acción (`this.actionError`) como aviso inline en la fila/encabezado correspondiente, descartable al refrescar o al reintentar.

## 4. Panel: vista Archivados

- [x] 4.1 En `main.js`, extender `this.view` para aceptar también `"archived"`; agregar el tab correspondiente en `header()` (junto a "Activo" y "Panorama").
- [x] 4.2 Agregar estado `this.archivedData`/`this.archivedLoading`/`this.archivedError`, separados de `this.data`, para no interferir con el escaneo activo.
- [x] 4.3 Implementar `refreshArchived(cx)`: análogo a `refresh`, pero invoca el escáner con `scanArchive` (local: script separado o flag; remoto: bundle equivalente). Se llama solo al entrar por primera vez a la vista `"archived"` o al pulsar refrescar estando en ella; nunca desde `cx.timer.every` ni desde `startWatch`.
- [x] 4.4 Implementar `archivedView(t)`: lista de solo lectura con nombre, fecha de archivado y resumen de tareas (reutilizar `bar`/`scrollArea` de la vista Panorama), sin controles de Archivar/Sincronizar/fijar.
- [x] 4.5 Al hacer clic en un change archivado, mostrar su detalle de tareas en modo solo lectura (reutilizar el render de tareas de `activeView`, pero sin `navBtn`, pin ni acciones).
- [x] 4.6 Verificar que volver de "Archivados" a "Panorama"/"Activo" no dispara `refreshArchived` ni altera `this.data`.

## 5. Specs y documentación

- [x] 5.1 Actualizar `RECIPE.md` para mencionar que el mod ahora puede ejecutar `openspec archive` y abrir pestañas de agente cuando el usuario lo pide explícitamente (ya declara que ejecuta `node`; agregar `openspec` y la apertura de pestañas).
- [x] 5.2 Ejecutar `herdr-app check` sobre el mod copiado y confirmar que termina sin errores con los nuevos archivos/funciones.

## 6. Verificación manual

- [x] 6.1 Probar Archivar sobre un change con tareas completas (sin confirmación) y uno con tareas pendientes (con confirmación), en un proyecto local.
- [x] 6.2 Probar Sincronizar specs y confirmar que abre una pestaña de agente con `/opsx:sync <change>` y que el panel no escribe nada bajo `openspec/`.
- [x] 6.3 Probar la vista Archivados con y sin changes archivados, y confirmar que abrirla no cambia el orden ni el contenido de Panorama/Activo.

## 7. Corrección: confirmar también cuando hay delta specs

Hallazgo de 6.1: un change con tareas completas pero con delta specs se archivaba de una vez
(`openspec archive` sincroniza las specs como parte del archivado), así que la fila
desaparecía antes de que el usuario pudiera usar "Sincronizar specs" si lo prefería.

- [x] 7.1 En `model.js`, agregar `hasDeltaSpecs(change)` y `hasPendingTasks(change)`; `needsArchiveConfirmation` SHALL ser verdadero si hay tareas pendientes o delta specs. Agregar `archiveConfirmationMessage(change)` que combina ambos avisos.
- [x] 7.2 En `main.js`, usar `archiveConfirmationMessage` en la confirmación inline, y aclarar en el botón "Cancelar" que el change sigue disponible para "Sincronizar specs" primero.
- [x] 7.3 Reinstalar el mod y correr `herdr-app check` de nuevo.

## 8. Corrección: ofrecer sincronizar desde la propia confirmación de archivar

Hallazgo de la sesión anterior: `/opsx:archive` por consola siempre pregunta si conviene
sincronizar antes de archivar; en el panel esa decisión se podía perder si el usuario no se
acordaba de pulsar "Sincronizar specs" por su cuenta antes de confirmar "Archivar". Además,
`requestSync` llamaba a `run("tab.new", {task})` sin `argv`: sin un agente de destino, `task`
no llega a ningún lado y Herdr abre una terminal vacía en lugar de un agente.

- [x] 8.1 En `main.js`, agregar `confirmArchiveSyncFirst(cx)`: cancela la confirmación y dispara `requestSync` en su lugar.
- [x] 8.2 En la confirmación inline (`actionRow`), agregar el botón "Sincronizar primero" entre "Confirmar" y "Cancelar", solo cuando `hasDeltaSpecs(c)`.
- [x] 8.3 Corregir `requestSync` para resolver un agente instalado con `knownAgents({on})` (igual que el mod `new-menu`) y pasarlo como `argv` junto con `task`; si no hay ningún agente instalado, mostrar un error en vez de abrir una terminal vacía.
- [x] 8.4 Reinstalar el mod, y probar en vivo (clics reales vía `xdotool` sobre la ventana de Herdr): "Archivar" con tareas pendientes y delta specs muestra Confirmar/Sincronizar primero/Cancelar; "Sincronizar primero" cancela el archivado y abre una pestaña "Claude Code" nueva corriendo `/opsx:sync panel-archive-sync-history`, sin escribir en `openspec/`. Se interrumpió esa pestaña de prueba antes de que el agente llegara a tocar las specs principales.
