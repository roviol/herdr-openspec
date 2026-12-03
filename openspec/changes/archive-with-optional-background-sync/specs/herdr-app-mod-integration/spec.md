## MODIFIED Requirements

### Requirement: Solo lectura sobre OpenSpec, salvo acciones explícitas

El mod MUST NOT modificar ningún archivo bajo `openspec/` por sí mismo. La excepción SHALL ser la acción Archivar descrita por `change-panel-actions`, únicamente después de la elección explícita del usuario. El mod SHALL delegar en el CLI de OpenSpec tanto el archivado como la sincronización elegida, sin fusionar specs mediante código propio ni abrir un chat o pestaña de agente para esta operación. Si el usuario elige no sincronizar, la operación MUST NOT modificar las specs principales. Fuera de esta acción, el único estado persistente del mod SHALL seguir siendo el `localStorage` del mod. Aplicar y Actualizar conservan la delegación a agentes definida en sus respectivos requisitos.

#### Scenario: Uso normal
- **WHEN** el usuario navega, fija changes y cierra el panel sin confirmar Archivar
- **THEN** ningún archivo de `openspec/` cambia por acción del mod

#### Scenario: Archivado con sincronización
- **WHEN** el usuario confirma sincronizar y archivar
- **THEN** las escrituras de sincronización y archivado las realiza el CLI sobre el proyecto y máquina seleccionados, sin abrir un chat

#### Scenario: Archivado sin sincronización
- **WHEN** el usuario confirma archivar sin sincronizar
- **THEN** el CLI archiva el change y las specs principales permanecen sin cambios
