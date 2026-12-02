## Purpose

Permite archivar un change de OpenSpec, o pedir la sincronización de sus delta specs con las specs principales, directamente desde el panel, sin salir a una terminal.

## ADDED Requirements

### Requirement: Acción de archivar un change

El panel SHALL ofrecer una acción "Archivar" sobre cada change listado (en Panorama) y sobre el change mostrado (en Activo). Al activarla SHALL ejecutar `openspec archive <change> --yes --json` sobre la raíz y la máquina (`on`) del proyecto enfocado. Mientras se ejecuta, la acción SHALL mostrar un estado de "archivando" y deshabilitarse para ese change. Al terminar con éxito, el change SHALL desaparecer de la lista de changes activos (el panel se refresca) y, si era el change mostrado en Activo, el panel SHALL pasar a mostrar otro change pendiente. Al terminar con error, el panel SHALL mostrar el mensaje de error devuelto por el comando sin alterar la lista.

#### Scenario: Archivar sin tareas pendientes
- **WHEN** el usuario activa "Archivar" sobre un change con todas sus tareas completadas
- **THEN** el panel ejecuta `openspec archive <change> --yes --json`, y al terminar con código 0 el change deja de aparecer en Panorama y Activo

#### Scenario: Error al archivar
- **WHEN** el comando de archivado termina con código distinto de 0
- **THEN** el panel muestra el mensaje de error y el change sigue apareciendo como activo

#### Scenario: Archivado concurrente
- **WHEN** el usuario activa "Archivar" sobre un change mientras ya hay una ejecución de archivado en curso para ese mismo change
- **THEN** el panel ignora la segunda activación hasta que la primera termine

### Requirement: Confirmación cuando hay tareas pendientes

Si el change tiene `tasks.md` y al menos una tarea sin completar, el panel SHALL pedir confirmación explícita antes de ejecutar el archivado, mostrando cuántas tareas quedan pendientes. Si el usuario confirma, SHALL ejecutar `openspec archive <change> --yes --json` de todas formas (la confirmación ya cubre la advertencia que el comando haría con `--yes`). Si el change no tiene tareas pendientes (o no tiene `tasks.md`), el panel SHALL archivar sin pedir confirmación.

#### Scenario: Tareas incompletas
- **WHEN** el usuario activa "Archivar" sobre un change con 2 de 5 tareas completadas
- **THEN** el panel pide confirmación indicando "3 tareas pendientes" antes de ejecutar el archivado

#### Scenario: Cancelar la confirmación
- **WHEN** el usuario cancela el diálogo de confirmación
- **THEN** el panel no ejecuta ningún comando y el change sigue sin cambios

### Requirement: Acción de sincronizar specs

El panel SHALL ofrecer una acción "Sincronizar specs" sobre cada change listado y sobre el change mostrado en Activo. El mod MUST NOT fusionar él mismo las delta specs del change con las specs principales (esa fusión es semántica y depende de un agente). Al activar la acción, el panel SHALL abrir una pestaña de agente en la carpeta del proyecto (`tab.new` con `folder` y `task: "/opsx:sync <change>"`) y SHALL dejar la ejecución de la sincronización a esa pestaña; el panel no bloquea su interfaz esperando el resultado.

#### Scenario: Pedir sincronización
- **WHEN** el usuario activa "Sincronizar specs" sobre el change `a`
- **THEN** el panel abre una pestaña nueva de agente en la carpeta del proyecto con la tarea `/opsx:sync a`, y el panel sigue mostrando `a` sin cambios inmediatos

#### Scenario: Change sin delta specs

- **WHEN** el change no tiene carpeta `specs/` con archivos
- **THEN** el panel sigue ofreciendo la acción "Sincronizar specs" (la decisión de que no hay nada que sincronizar la toma el agente, no el panel)
