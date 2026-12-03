## Why

Actualmente Archivar advierte que sincroniza automáticamente y ofrece abrir un chat separado para sincronizar primero. El usuario necesita decidir si sincronizar durante el archivado y recibir el resultado sin abandonar su trabajo ni crear un chat.

## What Changes

- Al pulsar Archivar, preguntar siempre si se quieren sincronizar las specs con el archivado: Sí sincroniza y archiva; No archiva sin sincronizar. Cancelar no ejecuta nada.
- Conservar el aviso del número de tareas pendientes dentro de esa misma confirmación.
- Eliminar el botón independiente Sincronizar y la opción Sincronizar primero de Activo y Panorama.
- Ejecutar la operación elegida en segundo plano mediante el CLI de OpenSpec, sobre la raíz y máquina originales, sin crear chats, pestañas ni terminales.
- Informar el resultado mediante un toast breve de éxito o error y refrescar el panel tras el éxito.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `change-panel-actions`: elección explícita de sincronización al archivar, ejecución en segundo plano y notificación del resultado; eliminación de la sincronización independiente.
- `changes-overview`: retirar el control Sincronizar de las filas y usar el nuevo flujo de Archivar.
- `herdr-app-mod-integration`: delegar ambas variantes de archivado al CLI, sin pestañas de agente para sincronización.

## Impact

Se modificarán `mods/openspec-tracker/main.js`, los ayudantes de confirmación de `model.js`, las pruebas relevantes y la documentación `README.md`/`RECIPE.md`. Se utiliza `openspec archive` con `--skip-specs` únicamente cuando se elige No; no se agrega una dependencia de agentes. La implementación deberá verificar el mecanismo de toast disponible en Herdr y mantener la operación asociada a su proyecto aunque cambie el foco.
