# change-panel-actions Specification

## Purpose

Permite archivar un change de OpenSpec, o pedir la sincronización de sus delta specs con las specs principales, directamente desde el panel, sin salir a una terminal.
## Requirements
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

### Requirement: Confirmación antes de archivar cuando hay tareas pendientes o specs por sincronizar

El panel SHALL pedir confirmación explícita antes de ejecutar el archivado cuando el change tiene `tasks.md` con al menos una tarea sin completar, cuando el change tiene carpeta `specs/` (delta specs por sincronizar), o ambos. El mensaje de confirmación SHALL indicar cuántas tareas quedan pendientes (si aplica) y SHALL advertir que archivar sincroniza las specs automáticamente (si el change tiene delta specs). Si el usuario confirma, SHALL ejecutar `openspec archive <change> --yes --json` de todas formas. Si el change no tiene tareas pendientes ni delta specs, el panel SHALL archivar sin pedir confirmación.

Cuando el change tiene delta specs, la confirmación SHALL ofrecer, junto a "Confirmar" y "Cancelar", una tercera opción "Sincronizar primero" que cancela el archivado y en su lugar dispara la acción de "Sincronizar specs" (abre la pestaña de agente con `/opsx:sync <change>`). Esto replica, dentro del panel, la misma pregunta que ya hace `/opsx:archive` por consola (ofrecer sincronizar con un agente antes de archivar) en vez de obligar al usuario a acordarse de pulsar "Sincronizar specs" por su cuenta antes de pulsar "Archivar".

#### Scenario: Tareas incompletas
- **WHEN** el usuario activa "Archivar" sobre un change con 2 de 5 tareas completadas y sin delta specs
- **THEN** el panel pide confirmación indicando "3 tareas pendientes" antes de ejecutar el archivado, sin ofrecer "Sincronizar primero"

#### Scenario: Delta specs por sincronizar, sin tareas pendientes
- **WHEN** el usuario activa "Archivar" sobre un change con todas sus tareas completadas pero con carpeta `specs/`
- **THEN** el panel pide confirmación advirtiendo que archivar sincronizará las specs, con las opciones "Confirmar", "Sincronizar primero" y "Cancelar"

#### Scenario: Elegir sincronizar primero
- **WHEN** el usuario pulsa "Sincronizar primero" en la confirmación del change `a`
- **THEN** el panel no ejecuta el archivado, abre una pestaña de agente con la tarea `/opsx:sync a`, y `a` sigue apareciendo con sus acciones disponibles

#### Scenario: Cancelar la confirmación
- **WHEN** el usuario cancela el diálogo de confirmación
- **THEN** el panel no ejecuta ningún comando, el change sigue sin cambios y sus acciones (incluida "Sincronizar specs") siguen disponibles

### Requirement: Acción de sincronizar specs

El panel SHALL ofrecer una acción "Sincronizar specs" sobre cada change listado y sobre el change mostrado en Activo. El mod MUST NOT fusionar él mismo las delta specs del change con las specs principales (esa fusión es semántica y depende de un agente). Al activar la acción, el panel SHALL abrir una pestaña de agente en la carpeta del proyecto (`tab.new` con `folder` y `task: "/opsx:sync <change>"`) y SHALL dejar la ejecución de la sincronización a esa pestaña; el panel no bloquea su interfaz esperando el resultado.

#### Scenario: Pedir sincronización
- **WHEN** el usuario activa "Sincronizar specs" sobre el change `a`
- **THEN** el panel abre una pestaña nueva de agente en la carpeta del proyecto con la tarea `/opsx:sync a`, y el panel sigue mostrando `a` sin cambios inmediatos

#### Scenario: Change sin delta specs

- **WHEN** el change no tiene carpeta `specs/` con archivos
- **THEN** el panel sigue ofreciendo la acción "Sincronizar specs" (la decisión de que no hay nada que sincronizar la toma el agente, no el panel)

### Requirement: Acción de aplicar un change

El panel SHALL ofrecer una acción "Aplicar" sobre cada change listado (en Panorama) y sobre el change mostrado (en Activo). El mod MUST NOT ejecutar la implementación él mismo. Al activarla SHALL abrir una pestaña de agente en la carpeta del proyecto (`tab.new` con `folder` y `task: "/opsx:apply <change>"`), igual patrón que la acción "Sincronizar specs", de modo que retomar un change interrumpido sea tan fluido como sincronizar o archivar: un clic, sin recordar el nombre del change ni escribir el comando en una terminal. El panel no bloquea su interfaz esperando el resultado y sigue mostrando el change sin cambios inmediatos.

#### Scenario: Aplicar desde Activo
- **WHEN** el usuario activa "Aplicar" sobre el change mostrado en Activo
- **THEN** el panel abre una pestaña nueva de agente en la carpeta del proyecto con la tarea `/opsx:apply <change>`

#### Scenario: Aplicar desde Panorama
- **WHEN** el usuario activa "Aplicar" en la fila del change `a` en Panorama
- **THEN** el panel abre una pestaña nueva de agente con la tarea `/opsx:apply a`, sin cambiar a la vista Activo

#### Scenario: Change sin tareas pendientes
- **WHEN** el change no tiene `tasks.md` o ya tiene todas sus tareas completadas
- **THEN** el panel sigue ofreciendo la acción "Aplicar" (la decisión de qué queda por hacer la toma el agente, no el panel)

### Requirement: Acción de actualizar un change

El panel SHALL ofrecer una acción "Actualizar" sobre el change mostrado en Activo. Al activarla SHALL mostrar un campo de texto para describir brevemente qué tarea, punto o spec se quiere ajustar o afinar. Al confirmar con una descripción no vacía, SHALL abrir una pestaña de agente en la carpeta del proyecto con la tarea `/opsx:update <change> <descripción>`. Al confirmar con el campo vacío, SHALL abrir la pestaña con la tarea `/opsx:update <change>` sin descripción adicional, dejando que el agente pregunte qué ajustar. El mod MUST NOT editar ningún artefacto del change por sí mismo.

#### Scenario: Actualizar con descripción
- **WHEN** el usuario activa "Actualizar" sobre el change `a`, escribe "la tarea 3.2 debe validar también el caso remoto" y confirma
- **THEN** el panel abre una pestaña nueva de agente con la tarea `/opsx:update a la tarea 3.2 debe validar también el caso remoto`

#### Scenario: Actualizar sin descripción
- **WHEN** el usuario activa "Actualizar" sobre el change `a` y confirma sin escribir nada
- **THEN** el panel abre una pestaña nueva de agente con la tarea `/opsx:update a`

#### Scenario: Cancelar actualizar
- **WHEN** el usuario abre el campo de "Actualizar" y lo cancela
- **THEN** el panel no abre ninguna pestaña y el change sigue sin cambios

