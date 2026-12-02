# herdr-app-mod-integration Specification

## Purpose
TBD - created by archiving change add-openspec-tracker-panel. Update Purpose after archive.
## Requirements
### Requirement: Paquete de mod de herdr-app
El repositorio SHALL contener en `mod/` un mod de herdr-app válido: un `main.js` que exporta por defecto una clase que extiende `View` y un `mod.json` con `"place": "none"`. `herdr-app check` sobre el mod instalado SHALL terminar sin errores.

#### Scenario: Check del mod
- **WHEN** se ejecuta `herdr-app check ~/.config/herdr-app/mods/openspec-tracker`
- **THEN** el comando termina con código 0 y no hay errores del mod en `herdr-app status`

#### Scenario: Ejecución durante el check
- **WHEN** el mod se carga dentro de `herdr-app check` (`checking()` es verdadero)
- **THEN** el mod no ejecuta el escáner ni inicia observadores de archivos

### Requirement: Instalación
El repositorio SHALL incluir un script de instalación que copie el contenido de `mod/` a `<appHome>/mods/openspec-tracker/`. Por defecto `<appHome>` es `~/.config/herdr-app`, o `HERDR_APP_HOME` si está definida. Reinstalar SHALL reemplazar los archivos del mod para que Herdr lo recargue en caliente.

#### Scenario: Instalar
- **WHEN** el usuario ejecuta `node scripts/install.js`
- **THEN** el mod queda en `~/.config/herdr-app/mods/openspec-tracker/` y Herdr lo carga sin reiniciar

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

### Requirement: Solo lectura sobre OpenSpec
El mod MUST NOT modificar ningún archivo bajo `openspec/`. Su único estado persistente SHALL guardarse en el `localStorage` del mod.

#### Scenario: Uso normal
- **WHEN** el usuario navega, fija changes y cierra el panel
- **THEN** ningún archivo de `openspec/` cambia

