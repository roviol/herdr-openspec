# changes-overview Specification

## Purpose
TBD - created by archiving change add-openspec-tracker-panel. Update Purpose after archive.
## Requirements
### Requirement: Panorama de changes pendientes
La vista Panorama SHALL listar todos los changes pendientes (no archivados). De cada uno SHALL mostrar el nombre, las tareas completadas sobre el total, el porcentaje y una barra de progreso. Además SHALL mostrar un total agregado de tareas completadas sobre totales de todos los changes listados.

#### Scenario: Varios changes
- **WHEN** existen los changes `a` (3/10) y `b` (5/5)
- **THEN** la vista muestra `a` con 3/10 (30%), `b` con 5/5 (100%) y un total de 8/15 (53%)

#### Scenario: Sin changes pendientes
- **WHEN** `openspec/changes/` no tiene changes fuera de `archive/`
- **THEN** la vista muestra un mensaje indicando que no hay changes pendientes

### Requirement: Orden y estado de cada change
La vista Panorama SHALL ordenar los changes en cuatro grupos: primero los que están en curso (tareas parcialmente completadas), luego los no iniciados, luego los completados (listos para archivar) y al final los que no tienen tareas. Dentro de cada grupo, SHALL ordenarlos por fecha de modificación, del más reciente al más antiguo. SHALL marcar el change activo y etiquetar el estado de cada change.

#### Scenario: Orden por estado
- **WHEN** existen un change completado, uno en curso y uno sin `tasks.md`
- **THEN** el orden es: en curso, completado, sin tareas

#### Scenario: Marca del change activo
- **WHEN** el change `b` es el activo
- **THEN** su fila aparece marcada como activo

### Requirement: Abrir un change desde el panorama

Desde la vista Panorama, el usuario SHALL poder hacer clic en un change para abrirlo en la vista Activo. Cada fila SHALL mostrar además los controles "Archivar" y "Sincronizar specs" para ese change, y el encabezado del panel SHALL incluir un control para abrir la vista Archivados.

#### Scenario: Seleccionar change
- **WHEN** el usuario hace clic en la fila del change `a`
- **THEN** el panel cambia a la vista Activo y muestra las tareas de `a`

#### Scenario: Archivar desde la fila
- **WHEN** el usuario pulsa "Archivar" en la fila del change `a`
- **THEN** el panel archiva `a` (pidiendo confirmación si tiene tareas pendientes) sin cambiar a la vista Activo

#### Scenario: Sincronizar desde la fila
- **WHEN** el usuario pulsa "Sincronizar specs" en la fila del change `a`
- **THEN** el panel abre una pestaña de agente con la tarea `/opsx:sync a`, sin cambiar de vista

#### Scenario: Entrar a Archivados
- **WHEN** el usuario pulsa el control de Archivados en el encabezado
- **THEN** el panel muestra la vista Archivados

