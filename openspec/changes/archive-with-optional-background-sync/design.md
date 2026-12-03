## Context

Ver `proposal.md` para la motivación. El mod usa `cx.spawn` y `exec` para archivar, pero condiciona la confirmación a tareas pendientes o delta specs. `requestSync` abre una pestaña de agente y comparte `openAgentTab` con Aplicar y Actualizar. Los estados ocupados actuales se indexan por nombre, lo que puede confundir changes homónimos al cambiar de proyecto.

El CLI instalado declara `--skip-specs`, `--yes` y `--json` en `openspec archive --help`. La ruta actual sin `--skip-specs` ya sincroniza durante el archivado. No hace falta una ejecución separada de `/opsx:sync` para este flujo.

## Goals / Non-Goals

**Goals:** Una operación asíncrona con decisión explícita y resultado breve; conservar su identidad de proyecto, máquina y change durante toda la ejecución; mantener navegable el panel.

**Non-Goals:** Implementar una fusión semántica propia, modificar el CLI, agregar sincronización independiente, cambiar Aplicar/Actualizar o garantizar supervivencia de operaciones al cierre completo de Herdr.

## Decisions

### Una confirmación con tres salidas

Archivar siempre abre la pregunta de sincronización. Sí y No son decisiones de archivado distintas; Cancelar solo cierra. El estado de confirmación captura raíz, máquina y change y se invalida si cambia el proyecto antes de confirmar. Se incluye el número de tareas pendientes y se elimina el texto de sincronización automática. Mantener una única pregunta evita acumular confirmaciones. No tener delta specs no cambia el flujo.

### Delegar ambas variantes al CLI

- Sí: `openspec archive <change> --yes --json`.
- No: `openspec archive <change> --yes --json --skip-specs`.

Ejecutar con argumentos separados mediante `exec`, con `cwd` en la raíz OpenSpec capturada y `on` de la máquina original. Mantener la validación normal; no usar `--no-validate`. Se elige la sincronización nativa del archivado porque ya proporciona ambas rutas sin agentes. Abrir `/opsx:sync` en una pestaña incumpliría la interacción solicitada; implementar la fusión en el mod duplicaría responsabilidades del CLI. Si una versión del CLI no admite las opciones necesarias, informar error y no degradar silenciosamente la elección.

### Segundo plano con identidad estable

Usar el patrón asíncrono `cx.spawn`/`exec` existente sin `tab.new` ni cambios de foco. Asociar confirmación y operación a `(on, root, change)` y bloquear duplicados con esa identidad. Mostrar el estado ocupado únicamente donde corresponda. Al terminar, liberar el estado incluso ante excepciones. Si el proyecto original sigue visible, refrescar sus activos e invalidar la caché de archivados; si cambió el foco, no modificar la selección del nuevo proyecto. La siguiente carga del proyecto original obtiene los datos actuales.

### Toast de resultado

Verificar el contrato disponible de Herdr durante implementación y usar su mecanismo de toast. Si no existe uno accesible al mod, renderizar un toast temporal en la capa superior del panel, desacoplado de la fila del change para que siga visible tras retirarla. El resultado debe identificar el change y, cuando cambie el proyecto, también el proyecto original. Emitir una sola notificación final por operación con éxito o causa de error resumida; no volcar JSON ni logs. Para Sí sin delta specs, usar "archivado; sin specs que sincronizar". Un fallo no se reintenta automáticamente ni cambia a `--skip-specs`.

### Retirar únicamente la entrada independiente de sincronización

Eliminar el botón, `requestSync` y la rama Sincronizar primero. Mantener `openAgentTab` para Aplicar y Actualizar. Actualizar los comentarios y documentación que aún describen la sincronización en una pestaña de agente.

## Risks / Trade-offs

- [Errores o escrituras parciales del CLI antes de fallar] → No prometer atomicidad ni rollback; mostrar el error, no iniciar otra operación y permitir refrescar para comprobar el estado real.
- [Una ejecución más lenta que el timeout actual] → Revisar el timeout de archivado y usar un límite suficiente; timeout se informa como error, nunca como éxito ni como motivo para reintentar automáticamente.
- [API de toast distinta entre versiones de Herdr] → Comprobarla antes de integrar y usar el fallback visual descrito, verificando que no dependa de una fila que desaparece.
- [Cambios de foco mientras llega una respuesta] → Capturar contexto al confirmar y comprobar identidad antes de actualizar el panel.

## Migration Plan

No se requieren migraciones de datos. Implementar el cambio y actualizar documentación; ejecutar pruebas y el check de Herdr disponible antes de instalar la nueva versión del mod. El rollback consiste en restaurar la versión anterior del mod; los archivados ya realizados permanecen en OpenSpec.
