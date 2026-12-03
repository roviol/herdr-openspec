## MODIFIED Requirements

### Requirement: Abrir un change desde el panorama

Desde la vista Panorama, el usuario SHALL poder hacer clic en un change para abrirlo en la vista Activo. Cada fila SHALL ofrecer Archivar y SHALL omitir el botón independiente Sincronizar specs. El encabezado del panel SHALL incluir un control para abrir la vista Archivados. Archivar desde una fila SHALL presentar la elección de sincronización definida en `change-panel-actions` y ejecutar en segundo plano sin cambiar de vista ni abrir un chat.

#### Scenario: Seleccionar change
- **WHEN** el usuario hace clic en la fila del change `a`
- **THEN** el panel cambia a la vista Activo y muestra las tareas de `a`

#### Scenario: Archivar desde la fila
- **WHEN** el usuario pulsa Archivar en la fila del change `a`
- **THEN** el panel pregunta si sincronizar con el archivado y, tras elegir Sí o No, ejecuta la variante elegida en segundo plano manteniendo Panorama

#### Scenario: Ausencia de sincronización independiente
- **WHEN** el usuario consulta las acciones de una fila de Panorama
- **THEN** no aparece un botón Sincronizar ni Sincronizar specs

#### Scenario: Entrar a Archivados
- **WHEN** el usuario pulsa el control de Archivados en el encabezado
- **THEN** el panel muestra la vista Archivados
