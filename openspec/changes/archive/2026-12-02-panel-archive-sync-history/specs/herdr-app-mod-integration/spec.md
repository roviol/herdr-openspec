## MODIFIED Requirements

### Requirement: Solo lectura sobre OpenSpec, salvo acciones explícitas

El mod MUST NOT modificar ningún archivo bajo `openspec/` por sí mismo. Las únicas excepciones SHALL ser las acciones "Archivar" y "Sincronizar specs" descritas por `change-panel-actions`, y solo cuando el usuario las activa explícitamente: Archivar delega el escrito en el comando `openspec archive`, y Sincronizar delega la fusión en una pestaña de agente, nunca en código del mod. Fuera de esas dos acciones, el único estado persistente del mod SHALL seguir siendo el `localStorage` del mod.

#### Scenario: Uso normal
- **WHEN** el usuario navega, fija changes y cierra el panel sin usar Archivar ni Sincronizar
- **THEN** ningún archivo de `openspec/` cambia

#### Scenario: Archivar es la única escritura directa
- **WHEN** el usuario usa la acción Archivar
- **THEN** el único cambio en `openspec/` es el que produce el propio comando `openspec archive`, ejecutado por el mod vía `exec`

#### Scenario: Sincronizar nunca escribe desde el mod
- **WHEN** el usuario usa la acción Sincronizar specs
- **THEN** el mod no escribe ningún archivo bajo `openspec/specs/`; la escritura, si ocurre, la hace el agente en la pestaña abierta
