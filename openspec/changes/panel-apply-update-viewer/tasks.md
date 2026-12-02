## 1. Escáner: nombres de delta specs

- [x] 1.1 En `scan.mjs`, cuando `specs/` es un directorio, listar las subcarpetas que contienen `spec.md` y poner ese listado de nombres en `artifacts.specs` en vez del booleano actual (vacío si no hay ninguna)
- [x] 1.2 Confirmar en `model.js` que `hasDeltaSpecs` sigue funcionando sin cambios (truthy/falsy sobre el array)
- [x] 1.3 Actualizar `parse.mjs`/`bundleScanner` si empaquetan o reexportan esta forma de `artifacts.specs`

## 2. Acción Aplicar

- [x] 2.1 Agregar `requestApply(name, cx)` en `main.js`, análogo a `requestSync`, con la tarea `/opsx:apply <change>` y su propio mensaje de error si no hay agente instalado
- [x] 2.2 Agregar el botón "Aplicar" junto a "Archivar"/"Sincronizar" en la fila de Panorama y en la vista Activo
- [ ] 2.3 Verificar manualmente: activar "Aplicar" abre una pestaña de agente con `/opsx:apply <change>` y el panel no cambia de vista ni bloquea la UI

## 3. Acción Actualizar

- [x] 3.1 Agregar estado `updatePrompt`/`updateText` al modelo de la vista y los handlers `updateClick(name, cx)`, `confirmUpdate(cx)`, `cancelUpdate(cx)`
- [x] 3.2 Agregar el botón "Actualizar" en la vista Activo y el campo de texto condicional (igual patrón que la fila de confirmación de archivado)
- [x] 3.3 En `confirmUpdate`, componer `/opsx:update <change>` o `/opsx:update <change> <texto recortado>` según haya descripción, y reusar la lógica de resolución de agente + `tab.new`
- [ ] 3.4 Verificar manualmente: con descripción, sin descripción y cancelando el campo

## 4. Visor de contexto

- [x] 4.1 Agregar estado `contextOpen`, `contextArtifact`, `contextText` (cacheado por change+artefacto) a la vista
- [x] 4.2 Agregar el control "Ver contexto" al pie de la vista Activo y, al activarlo, el layout `h_flex` con las tareas a la izquierda y el panel del visor a la derecha, con su propio `ScrollHandle`
- [x] 4.3 Agregar el selector de artefacto (Proposal / Design / cada delta spec por nombre) listando solo los que existen según `change.artifacts`
- [x] 4.4 Implementar la lectura bajo demanda con `readTextFile` al expandir o cambiar de artefacto, limpiando la caché al cambiar de change mostrado
- [ ] 4.5 Verificar manualmente: expandir/colapsar no cambia el tamaño de la lista de tareas; cambiar de artefacto no reordena ni relee el anterior; un change sin ningún artefacto de contexto no muestra el control (o lo deshabilita)

## 5. Validación

- [x] 5.1 `herdr-app check mods/openspec-tracker` (o la carpeta instalada) sin errores
- [ ] 5.2 Probar con un change real con `proposal.md`, `design.md` y delta specs, y con otro sin ninguno (verificado a nivel de datos con `scan.mjs`/`model.js`; falta probarlo en el panel real)
- [x] 5.3 `openspec validate panel-apply-update-viewer --strict`
