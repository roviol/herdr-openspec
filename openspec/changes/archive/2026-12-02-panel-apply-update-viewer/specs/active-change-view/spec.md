## ADDED Requirements

### Requirement: Visor no invasivo del contexto del change

La vista Activo SHALL ofrecer, debajo de la lista de tareas, un control para expandir un visor de solo lectura con el contenido de `proposal.md`, `design.md` y las delta specs (`specs/**/*.md`) del change mostrado, cuando existan. El visor SHALL estar colapsado por defecto y, al expandirse, SHALL mostrarse como una capa secundaria que no reduce el espacio de la lista de tareas ni requiere cerrarla para seguir viendo las tareas (por ejemplo, como panel deslizante u overlay, no insertado en línea en el flujo de tareas). El panel SHALL leer el contenido del artefacto elegido bajo demanda (al expandir o cambiar de artefacto), no durante el escaneo periódico de changes.

#### Scenario: Expandir el visor
- **WHEN** el usuario expande el visor sobre el change `a`, que tiene `design.md`
- **THEN** el panel lee y muestra el contenido de `design.md` como una capa que no desplaza la lista de tareas

#### Scenario: Elegir otro artefacto
- **WHEN** el visor está expandido mostrando `proposal.md` y el usuario selecciona `design.md`
- **THEN** el panel lee `design.md` bajo demanda y lo muestra, sin volver a leer `proposal.md`

#### Scenario: Artefacto inexistente
- **WHEN** el change no tiene `design.md`
- **THEN** el visor no ofrece esa opción, o la muestra deshabilitada

#### Scenario: Varias delta specs
- **WHEN** el change tiene `specs/a/spec.md` y `specs/b/spec.md`
- **THEN** el visor permite elegir entre ambas por su nombre de capacidad

#### Scenario: Colapsado por defecto
- **WHEN** el usuario abre o navega a un change en la vista Activo
- **THEN** el visor aparece colapsado y la lista de tareas ocupa el mismo espacio que sin esta funcionalidad

#### Scenario: Sin ningún artefacto de contexto
- **WHEN** el change no tiene `proposal.md`, `design.md` ni `specs/`
- **THEN** el control del visor no se muestra, o se muestra deshabilitado con una indicación de que no hay contexto adicional
