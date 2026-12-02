# active-change-view Specification

## Purpose
TBD - created by archiving change add-openspec-tracker-panel. Update Purpose after archive.
## Requirements
### Requirement: Determinar el change activo
El panel SHALL considerar como change activo, en este orden: el change fijado por el usuario para esa raíz, si todavía existe; si no hay ninguno fijado, el change pendiente con tareas sin completar modificado más recientemente; y si ninguno tiene tareas pendientes, el change modificado más recientemente.

#### Scenario: Selección automática
- **WHEN** no hay change fijado y existen los changes `a` (modificado ayer, con pendientes) y `b` (modificado hoy, con pendientes)
- **THEN** el change activo es `b`

#### Scenario: Change fijado
- **WHEN** el usuario fijó el change `a`
- **THEN** el change activo es `a` aunque `b` se haya modificado después

#### Scenario: Change fijado archivado
- **WHEN** el change fijado ya no existe en `openspec/changes/` porque fue archivado o borrado
- **THEN** el panel descarta la fijación y vuelve a la selección automática

### Requirement: Mostrar tareas del change activo con su estado
La vista Activo SHALL mostrar el nombre del change, una barra de progreso con completadas sobre totales y porcentaje, y la lista de tareas agrupadas por sección, con el conteo de cada sección. Las tareas completadas y las pendientes SHALL tener un indicador visual distinto, y la primera tarea pendiente SHALL aparecer resaltada como "siguiente". Los colores SHALL salir del tema de Herdr.

#### Scenario: Render de tareas
- **WHEN** el change activo tiene tareas completadas y pendientes
- **THEN** cada tarea aparece bajo su sección con una marca de completada (atenuada) o de pendiente, y la primera pendiente aparece resaltada

#### Scenario: Change sin tareas
- **WHEN** el change activo no tiene `tasks.md`
- **THEN** la vista muestra el nombre del change, un aviso de que aún no tiene tareas y qué artefactos existen (proposal, design, specs)

#### Scenario: Change completado
- **WHEN** todas las tareas del change activo están completadas
- **THEN** la vista muestra el 100% y un aviso de que el change está listo para archivar

### Requirement: Navegar entre changes y fijar desde la vista Activo
La vista Activo SHALL ofrecer controles para pasar al change pendiente anterior o siguiente y para fijar o liberar el change mostrado. La fijación SHALL guardarse por raíz de proyecto en el `localStorage` del mod, de modo que se conserve al recargar el panel o reiniciar Herdr.

#### Scenario: Fijar change
- **WHEN** el usuario navega al change `a` y pulsa el control de fijar
- **THEN** `a` queda fijado, se indica en el encabezado y se conserva al reabrir el panel

#### Scenario: Liberar fijación
- **WHEN** el usuario pulsa el control de fijar sobre el change ya fijado
- **THEN** se elimina la fijación y el panel vuelve a la selección automática

### Requirement: Desplazamiento de lista larga
Cuando las tareas no quepan en la altura del panel, la lista SHALL poder desplazarse. Al abrir un change, SHALL desplazarse lo necesario para que la siguiente tarea pendiente quede visible.

#### Scenario: Muchas tareas
- **WHEN** el change tiene más tareas de las que caben en el panel
- **THEN** al abrirlo la siguiente tarea pendiente está visible y el usuario puede desplazarse con la rueda o la barra de scroll

