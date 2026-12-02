# archived-changes-history Specification

## Purpose

Deja ver, en una vista separada y de solo lectura, los changes que ya se archivaron, sin mezclarlos con la lista de changes activos.

## Requirements

### Requirement: Vista Archivados separada

El panel SHALL ofrecer una tercera vista, "Archivados", además de Activo y Panorama, accesible desde un control en el encabezado. Esta vista SHALL listar los changes bajo `openspec/changes/archive/` de la raíz enfocada: su nombre (con el prefijo de fecha que agrega el archivado), la fecha de archivado (fecha de modificación de la carpeta) y qué artefactos tiene (proposal, design, specs, tasks). Si el change archivado tenía `tasks.md`, SHALL mostrar también su resumen de tareas completadas sobre el total. La vista Archivados SHALL ordenar los changes del más reciente al más antiguo.

#### Scenario: Listar archivados
- **WHEN** `openspec/changes/archive/` contiene `2026-01-01-a` y `2026-02-01-b`
- **THEN** la vista Archivados muestra ambos, con `2026-02-01-b` primero

#### Scenario: Sin archivados
- **WHEN** `openspec/changes/archive/` no existe o está vacío
- **THEN** la vista Archivados muestra un mensaje indicando que no hay changes archivados

### Requirement: Solo lectura y sin acciones

La vista Archivados MUST NOT ofrecer las acciones de Archivar o Sincronizar, ni ningún otro control que modifique archivos. SHALL permitir únicamente ver el detalle de tareas de un change archivado (igual que la vista Activo, pero sin navegación de fijar/ciclar).

#### Scenario: Ver detalle de un archivado
- **WHEN** el usuario hace clic en un change de la vista Archivados
- **THEN** el panel muestra sus tareas en modo solo lectura, sin controles de fijar, archivar ni sincronizar

### Requirement: Sin ruido en los changes activos

El escaneo de `openspec/changes/archive/` SHALL ejecutarse solo cuando el usuario abre la vista Archivados (carga diferida), no como parte del refresco automático o manual de las vistas Activo y Panorama. La lista de changes activos, su orden, sus conteos y el refresco automático existente MUST NOT cambiar por la existencia de esta vista.

#### Scenario: Abrir Panorama no escanea archivados
- **WHEN** el usuario refresca o abre la vista Panorama
- **THEN** el panel no ejecuta el escaneo de `openspec/changes/archive/`

#### Scenario: Volver de Archivados
- **WHEN** el usuario estuvo en la vista Archivados y vuelve a Panorama
- **THEN** la lista de changes activos y su orden son los mismos que antes de abrir Archivados
