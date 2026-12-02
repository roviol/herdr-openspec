## ADDED Requirements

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
