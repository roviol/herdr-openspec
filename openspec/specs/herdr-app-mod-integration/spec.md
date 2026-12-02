# herdr-app-mod-integration Specification

## Purpose
TBD - created by archiving change add-openspec-tracker-panel. Update Purpose after archive.
## Requirements
### Requirement: Paquete de mod de herdr-app
El repositorio SHALL contener en `mods/openspec-tracker/` un mod de herdr-app válido y autocontenido: un `main.js` que exporta por defecto una clase que extiende `View`, un `mod.json` con `"place": "none"` y los módulos que usa. Copiar esa carpeta tal cual a `~/.config/herdr-app/mods/`, sin ningún paso de build, SHALL dejar el mod funcionando, y `herdr-app check` sobre ella SHALL terminar sin errores. Los scripts que se ejecutan con Node fuera del runtime de mods SHALL usar la extensión `.mjs` para cargarse como ESM sin necesidad de un `package.json`.

#### Scenario: Check del mod
- **WHEN** se ejecuta `herdr-app check ~/.config/herdr-app/mods/openspec-tracker`
- **THEN** el comando termina con código 0 y no hay errores del mod en `herdr-app status`

#### Scenario: Ejecución durante el check
- **WHEN** el mod se carga dentro de `herdr-app check` (`checking()` es verdadero)
- **THEN** el mod no ejecuta el escáner ni inicia observadores de archivos

#### Scenario: Copia tal cual
- **WHEN** se copia `mods/openspec-tracker/` del repo a una carpeta sin `package.json` y se ejecuta `node scan.mjs <carpeta de un proyecto>`
- **THEN** el escáner escribe el JSON del proyecto y termina con código 0

#### Scenario: Space remoto sin build
- **WHEN** el mod escanea un space de otra máquina
- **THEN** arma en tiempo de ejecución, a partir de `scan.mjs` y `parse.mjs`, un script autocontenido y lo ejecuta con `node --input-type=module -e` en esa máquina

### Requirement: Instalación
El mod SHALL poder instalarse con el flujo estándar de Herdr para mods de terceros: un agente lee `~/.config/herdr-app/AGENTS.md` y copia `mods/openspec-tracker/` desde el repo de GitHub. Para desarrollo, el repositorio SHALL incluir además un script que copie esa carpeta sin transformarla a `<appHome>/mods/openspec-tracker/`, donde `<appHome>` es `~/.config/herdr-app` o `HERDR_APP_HOME` si está definida. Al copiar, el script SHALL eliminar los archivos que ya no forman parte del mod.

#### Scenario: Instalación estándar
- **WHEN** el usuario le pide a un agente "Read ~/.config/herdr-app/AGENTS.md, then add this mod: https://github.com/roviol/herdr-openspec"
- **THEN** el agente copia `mods/openspec-tracker/` y el mod pasa `herdr-app check`

#### Scenario: Instalar por script
- **WHEN** el usuario ejecuta `node scripts/install.js`
- **THEN** el mod queda en `~/.config/herdr-app/mods/openspec-tracker/` con los mismos archivos que el repo, y Herdr lo carga sin reiniciar

### Requirement: Abrir el panel desde la paleta
El `mod.json` SHALL declarar entradas de paleta de comandos para dos acciones. La primera abre el panel en la vista Activo como split a la derecha del pane enfocado (`pane.split` con `mod`). La segunda abre el panel en la vista Panorama como diálogo (`mod.open`).

#### Scenario: Abrir seguimiento
- **WHEN** el usuario elige "OpenSpec: seguimiento del change activo" en la paleta
- **THEN** se abre un pane a la derecha del terminal enfocado con la vista Activo del proyecto de ese terminal

#### Scenario: Abrir panorama
- **WHEN** el usuario elige "OpenSpec: panorama de changes" en la paleta
- **THEN** se abre un diálogo con la vista Panorama

### Requirement: Cambio de vista dentro del panel
El panel SHALL mostrar en su encabezado un control para alternar entre las vistas Activo y Panorama y un control para refrescar manualmente.

#### Scenario: Alternar vista
- **WHEN** el usuario pulsa "Panorama" en el encabezado de la vista Activo
- **THEN** el panel muestra la vista Panorama, y al pulsar "Activo" vuelve a la vista Activo

### Requirement: Refresco automático
Cuando la raíz es local, el panel SHALL volver a escanear y redibujarse cada vez que cambien archivos bajo `openspec/changes/`, incluidos la creación y el archivado de changes. Para eso SHALL usar `watchFolder`, agrupando los eventos. Cuando la raíz está en una máquina remota, SHALL sondear periódicamente. SHALL pausar el sondeo mientras la ventana no está visible y cancelar el observador al cerrarse o al cambiar de raíz.

#### Scenario: Agente marca una tarea
- **WHEN** un agente cambia `- [ ] 2.1` por `- [x] 2.1` en el `tasks.md` del change activo
- **THEN** el panel muestra la tarea como completada y actualiza la barra de progreso en un máximo de 2 segundos

#### Scenario: Cambio de raíz
- **WHEN** el foco pasa a un proyecto distinto
- **THEN** el observador anterior se cancela y se inicia uno nuevo sobre la nueva raíz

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

### Requirement: Publicación para herdr.dev/mods
El repositorio SHALL estar publicado como repo público de GitHub con el topic `herdr-mod`. En su raíz SHALL incluir un `RECIPE.md` con las secciones que pide la guía de Herdr (título con descripción y preview, What you see, How it behaves, Built from, Watch out, Done when) y un `preview.png` con una captura del panel. El `RECIPE.md` SHALL declarar que el mod ejecuta programas (`node` vía `exec`) y que lee carpetas de proyecto fuera de su propia carpeta.

#### Scenario: Listado en herdr.dev
- **WHEN** el repo es público y tiene el topic `herdr-mod`, un `RECIPE.md` y un `preview.png`
- **THEN** cumple los requisitos para aparecer en herdr.dev/mods

#### Scenario: Aviso al instalar
- **WHEN** un agente lee el `RECIPE.md` antes de instalar el mod
- **THEN** encuentra que el mod ejecuta `node` y lee carpetas de proyecto, y puede avisarle a la persona

