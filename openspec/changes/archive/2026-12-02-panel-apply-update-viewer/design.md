## Context

El mod ya resuelve "pedir algo a un agente" con `requestSync` (ver `mods/openspec-tracker/main.js`): busca un agente instalado con `knownAgents`, y si hay uno abre `tab.new` con `task: "/opsx:sync <change>"`. No existe ninguna API en `herdr` para listar pestañas de agente abiertas ni para enviar un mensaje a una ya existente; `tab.new` siempre crea una pestaña. Por eso "retomar con Aplicar" y "Actualizar" siguen ese mismo patrón de una vía: el panel delega y no vuelve a mirar qué pasó en esa pestaña. El mod también ya tiene `readTextFile` importado de `herdr` sin usar. Ver proposal.md - Why.

## Goals / Non-Goals

**Goals:**
- Reusar el patrón `requestSync` para dos acciones nuevas (Aplicar, Actualizar) en vez de inventar uno nuevo.
- Que el visor de contexto no compita por espacio con la lista de tareas ni obligue a navegar fuera de la vista Activo.
- Mantener el escaneo periódico (`scan.mjs`) sin cambios: la lectura de `proposal.md`/`design.md`/specs es bajo demanda, vía `readTextFile`, no parte del JSON escaneado.

**Non-Goals:**
- No se intenta detectar, listar ni reusar pestañas de agente existentes (no hay API para ello); cada acción abre una pestaña nueva, igual que "Sincronizar specs".
- No se renderiza Markdown con formato enriquecido (negritas, listas) en el visor; alcanza con texto monoespaciado de solo lectura, como ya se hace para mensajes de error.
- No se edita ningún artefacto desde el panel; "Actualizar" solo compone y envía un mensaje de agente.

## Decisions

**Aplicar como copia de `requestSync`.** Se agrega `requestApply(name, cx)` casi idéntico a `requestSync`, cambiando solo la tarea (`/opsx:apply <change>`) y el mensaje de error si no hay agente instalado. Alternativa descartada: generalizar un solo método `requestAgentTask(name, slash, cx)` — se prefiere la duplicación pequeña y explícita porque ya existe el precedente de un método por acción (`archiveClick`/`requestSync`) y el texto del slash command varía lo suficiente (algunos llevan descripción extra) como para que un parámetro genérico no simplifique mucho.

**Actualizar pide descripción antes de abrir la pestaña.** Se agrega un estado `this.updatePrompt` (nombre del change con el campo abierto) y `this.updateText` (texto tecleado), con tres handlers: `updateClick(name, cx)` abre el campo, `confirmUpdate(cx)` compone `/opsx:update <change>[ <texto>]` (recortando espacios; sin descripción si el texto queda vacío) y llama a la misma lógica de `requestSync` parametrizada por slash command, `cancelUpdate(cx)` cierra el campo sin acción. Alternativa descartada: pedir la descripción con un diálogo nativo del sistema - el mod no tiene esa capacidad expuesta en `herdr`; se usa el mismo patrón ya probado de estado-en-el-modelo + fila condicional que usa `confirmArchive`.

**El visor es un panel deslizante, no una sección en línea.** Se agrega un estado `this.contextOpen` (bool) y `this.contextArtifact` (`"proposal" | "design" | string` para el nombre de capacidad de una delta spec) y `this.contextText` (contenido cacheado por `` `${change}:${artifact}` ``, se limpia al cambiar de change mostrado). La vista Activo agrega un control pequeño ("Ver contexto") al pie; al activarlo, el cuerpo de la vista Activo pasa a un `h_flex` con la lista de tareas y, a la derecha, el panel del visor con su propio scroll, en vez de insertar el texto entre las tareas. Alternativa descartada: acordeón en línea arriba o abajo de las tareas - se descarta porque al expandir un `design.md` largo empujaría las tareas fuera de la vista, justo lo que el proposal pide evitar.

**Lectura bajo demanda con `readTextFile`, sin tocar `scan.mjs`.** Al expandir el visor o cambiar de artefacto, `cx.spawn` llama `readTextFile(path, { on })` con la ruta resuelta a partir de `change.artifacts` (ya sabe si `proposal`/`design` existen y si `specs` es un directorio) y `loc.cwd`/`loc.on` actuales. Para listar los nombres de delta specs se necesita enumerar `specs/*/spec.md`; como no hay una API de listado de directorio expuesta por `herdr` en este mod, se reusa `exec("node", [...])` con un pequeño script igual al patrón de `bundleScanner`/`runArchiveScan`, o alternativamente se extiende `scan.mjs` para que el campo `artifacts.specs` incluya los nombres de capacidad en vez de solo un booleano. Se prefiere esta segunda opción (extender `scan.mjs`) porque el escáner ya recorre esa carpeta para decidir el booleano y añadir los nombres no cambia su costo ni agrega una ejecución nueva.

## Risks / Trade-offs

- [Cambiar `artifacts.specs` de booleano a lista de nombres rompe cualquier lectura existente que asuma booleano] → `hasDeltaSpecs` en `model.js` usa `Boolean(change?.artifacts?.specs)`, que sigue funcionando igual con un array no vacío (truthy) o vacío (falsy); no hace falta tocar ese helper.
- [Pestañas de agente abiertas por "Aplicar" o "Actualizar" pueden acumularse sin que el panel lo note, si el usuario pulsa la acción varias veces] → mismo riesgo ya aceptado para "Sincronizar specs"; no se introduce lógica de deduplicación nueva, consistente con el alcance de este change.
- [El visor puede mostrar un archivo muy largo sin paginar] → se limita a un scroll propio (como ya existe para otras listas, vía `ScrollHandle`) sin truncar contenido; no se trunca el texto porque design.md completo es justamente lo que se quiere poder revisar.
