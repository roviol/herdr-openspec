# openspec-progress-reader Specification

## Purpose
TBD - created by archiving change add-openspec-tracker-panel. Update Purpose after archive.
## Requirements
### Requirement: Localizar la raíz OpenSpec del contexto enfocado
El mod SHALL determinar el directorio de partida a partir del contexto de Herdr, en este orden: el cwd del pane enfocado, el cwd del terminal enfocado y la carpeta del space activo. También SHALL tomar la máquina del space (`on`). Desde ese directorio, el escáner SHALL subir por los directorios padre hasta el primero que contenga `openspec/`.

#### Scenario: Pane dentro de un proyecto OpenSpec
- **WHEN** el pane enfocado tiene como cwd un subdirectorio de un proyecto que contiene `openspec/`
- **THEN** el mod usa como raíz el directorio ancestro que contiene `openspec/`

#### Scenario: Cambio de foco a otro proyecto
- **WHEN** el usuario enfoca un pane o space cuyo cwd pertenece a otro proyecto OpenSpec
- **THEN** el panel pasa a mostrar los changes de ese otro proyecto

#### Scenario: Sin proyecto OpenSpec
- **WHEN** ni el directorio de partida ni sus ancestros contienen `openspec/`
- **THEN** el panel muestra un aviso de que no se encontró un proyecto OpenSpec, con la ruta evaluada, sin generar errores en `herdr-app status`

#### Scenario: Space en otra máquina
- **WHEN** el space activo pertenece a una máquina remota
- **THEN** el escáner se ejecuta en esa máquina (`exec` con `on`) y el panel muestra los changes remotos

### Requirement: Listar changes pendientes
El escáner SHALL listar como changes pendientes todos los subdirectorios de `openspec/changes/` excepto `archive/`. De cada uno SHALL incluir su nombre, la fecha de última modificación de sus artefactos y qué artefactos existen (proposal, design, specs y tasks).

#### Scenario: Changes archivados excluidos
- **WHEN** existen `openspec/changes/a`, `openspec/changes/b` y `openspec/changes/archive/2026-01-01-c`
- **THEN** el escáner devuelve únicamente `a` y `b`

#### Scenario: Change sin tasks.md
- **WHEN** un change todavía no tiene `tasks.md`
- **THEN** el escáner lo incluye con 0 tareas totales y lo marca como "sin tareas"

### Requirement: Parsear tareas y estados
El parser SHALL reconocer como tarea cada línea de `tasks.md` con checkbox Markdown (`- [ ]`, `- [x]` o `- [X]`, también con `*` o `+` e indentada). La tarea queda completada si el checkbox está marcado y pendiente si no lo está. SHALL asociar cada tarea al encabezado `##` más cercano que la precede, conservar su texto (incluido el identificador `X.Y`, si existe) y calcular totales, completadas y porcentaje por change y por sección.

#### Scenario: Conteo de tareas
- **WHEN** `tasks.md` contiene 5 checkboxes y 2 de ellos están marcados con `[x]`
- **THEN** el change reporta 2 completadas de 5 (40%)

#### Scenario: Agrupación por sección
- **WHEN** las tareas aparecen bajo `## 1. Setup` y `## 2. Core`
- **THEN** cada tarea queda asociada a su sección y cada sección reporta su propio conteo

#### Scenario: Líneas que no son tareas
- **WHEN** `tasks.md` contiene párrafos, bullets sin checkbox o checkboxes dentro de bloques de código cercados
- **THEN** esas líneas no se cuentan como tareas

