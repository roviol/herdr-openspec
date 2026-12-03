## MODIFIED Requirements

### Requirement: Acción de archivar un change

El panel SHALL ofrecer una acción "Archivar" sobre cada change listado en Panorama y sobre el change mostrado en Activo. Tras la elección explícita de sincronización, SHALL ejecutar el archivado en segundo plano sobre la raíz y la máquina del proyecto seleccionado al iniciar la acción, sin crear un chat, pestaña ni terminal y sin cambiar el foco o la vista. Mientras se ejecuta, SHALL mostrar el estado "archivando" y deshabilitar la acción para ese change. Al terminar con éxito, SHALL refrescar los datos de ese proyecto para que el change desaparezca de los activos y, si era el mostrado en Activo, se muestre otro pendiente cuando exista. Al terminar con error, SHALL conservar el change activo si no fue archivado y permitir reintentar. El resultado SHALL comunicarse mediante un toast breve que identifique el change y distinga éxito con sincronización, éxito sin sincronización o error. Un error MUST NOT presentarse como éxito ni desencadenar un archivado alternativo sin sincronización.

#### Scenario: Archivar con sincronización
- **WHEN** el usuario elige Sí en la pregunta de sincronización del change `a`
- **THEN** la operación sincroniza sus delta specs y después archiva `a` en segundo plano, sin abrir un chat, y muestra un toast "a: sincronizado y archivado" al finalizar correctamente

#### Scenario: Archivar sin sincronización
- **WHEN** el usuario elige No en la pregunta de sincronización del change `a`
- **THEN** la operación archiva `a` sin modificar las specs principales, sin abrir un chat, y muestra un toast "a: archivado sin sincronizar" al finalizar correctamente

#### Scenario: Error al sincronizar o archivar
- **WHEN** la operación termina con error
- **THEN** el panel muestra un toast breve con el change y la causa, libera su estado ocupado y no ejecuta un archivado alternativo; si no fue archivado, el change permanece activo

#### Scenario: Archivado concurrente
- **WHEN** el usuario vuelve a activar Archivar para el mismo change del mismo proyecto y máquina mientras su operación sigue en curso
- **THEN** el panel ignora la segunda activación hasta que termine la primera

#### Scenario: Cambio de proyecto durante la ejecución
- **WHEN** el usuario cambia de proyecto mientras se archiva `a` en el proyecto original
- **THEN** la operación termina sobre el proyecto y máquina originales, el toast identifica `a` y su proyecto, y el resultado no altera la selección ni el estado de un change homónimo en el nuevo proyecto

### Requirement: Confirmación antes de archivar cuando hay tareas pendientes o specs por sincronizar

El panel SHALL preguntar siempre "¿Sincronizar las specs al archivar este change?" al activar Archivar, con las opciones "Sí, sincronizar y archivar", "No, archivar sin sincronizar" y "Cancelar". Si hay tareas pendientes, SHALL indicar su cantidad en esa misma confirmación. Elegir Sí SHALL autorizar sincronización y archivado en una sola operación; elegir No SHALL autorizar únicamente el archivado. Cancelar o cerrar la confirmación MUST NOT iniciar ninguna operación. El mensaje MUST NOT afirmar que la sincronización es automática e inevitable ni ofrecer "Sincronizar primero". Si no hay delta specs, SHALL mantenerse la misma elección y la ruta Sí archivará sin cambios en las specs principales.

#### Scenario: Change completo con delta specs
- **WHEN** el usuario pulsa Archivar sobre un change completo con delta specs
- **THEN** el panel pregunta si sincronizar al archivar, ofrece Sí, No y Cancelar, y espera la elección antes de ejecutar

#### Scenario: Tareas incompletas
- **WHEN** el usuario pulsa Archivar sobre un change con 2 de 5 tareas completadas
- **THEN** la misma pregunta muestra "3 tareas pendientes" y ambas opciones de archivado confirman también continuar con esas tareas pendientes

#### Scenario: Change sin delta specs ni tareas pendientes
- **WHEN** el usuario pulsa Archivar sobre un change sin delta specs ni tareas pendientes
- **THEN** el panel muestra igualmente la pregunta; ambas opciones archivan sin modificar las specs principales

#### Scenario: Cancelar la confirmación
- **WHEN** el usuario cancela o cierra la confirmación
- **THEN** no se ejecuta ningún comando ni se abre un chat, y el change queda sin cambios

## REMOVED Requirements

### Requirement: Acción de sincronizar specs

**Reason**: La sincronización pasa a ser una elección dentro del archivado y debe ejecutarse en segundo plano sin crear un chat.

**Migration**: Retirar el botón Sincronizar de Activo y Panorama y la opción Sincronizar primero. Para sincronizar durante el archivado, pulsar Archivar y elegir Sí. Las acciones Aplicar y Actualizar conservan su comportamiento.
