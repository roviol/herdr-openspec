## Why

Al trabajar con agentes en Herdr (la app de escritorio herdr-app junto con herdr-core) siguiendo el flujo de OpenSpec, el avance de un change solo se ve abriendo `tasks.md` o ejecutando `openspec status` a mano. Falta un panel nativo de Herdr, junto a los agentes, que muestre en qué tarea va el change activo y, cuando haga falta, una vista general de cuánto avanzó cada change pendiente.

## What Changes

- Nuevo **mod de herdr-app** (`openspec-tracker`): una vista nativa (gpui-kit) que sigue el proyecto OpenSpec del pane o space enfocado.
- **Vista "Activo"** (por defecto): muestra el change activo con su barra de progreso y las tareas de `tasks.md` agrupadas por sección, cada una con su estado (completada o pendiente), y resalta la siguiente pendiente.
- **Vista "Panorama"**: lista todos los changes no archivados con tareas completadas sobre el total, porcentaje y barra de progreso, más un total general.
- Se cambia de vista con un control del encabezado del panel. Al hacer clic en un change del Panorama, se abre en la vista Activo.
- Entradas en la paleta de comandos para abrir el panel como split a la derecha del terminal enfocado, o el panorama como diálogo.
- Refresco automático: con `watchFolder` cuando la carpeta es local y con sondeo cuando el space está en otra máquina. También se refresca al cambiar de pane o de space.
- Change activo elegido automáticamente (el modificado más recientemente que tenga tareas pendientes) o fijado por el usuario desde el panel.
- Script de instalación que copia el mod a `~/.config/herdr-app/mods/openspec-tracker/`.
- Se descarta la implementación previa como TUI de consola con `herdr-plugin.toml`: estaba pensada para otro producto (el herdr de terminal) y no para herdr-app.

## Capabilities

### New Capabilities
- `openspec-progress-reader`: localización de la raíz OpenSpec a partir de la carpeta del pane o space enfocado, y lectura de los changes y de sus tareas (`tasks.md`) con estados y conteos, mediante un escáner que se ejecuta en la máquina del space.
- `active-change-view`: vista del panel enfocada en el change activo, con sus tareas y estados.
- `changes-overview`: vista de panorama con todos los changes pendientes y su cantidad de tareas avanzadas.
- `herdr-app-mod-integration`: empaquetado como mod de herdr-app (`mod.json`, `main.js`), entradas de paleta, instalación, refresco y uso del tema de Herdr.

### Modified Capabilities
<!-- Ninguna: el proyecto no tiene specs archivados. -->

## Impact

- Código en el repo: `mod/` (fuente del mod: `main.js`, `mod.json`, `scan.js`, `parse.js`, `model.js`), `scripts/install.js`, tests en `test/` y `README.md`.
- Se eliminan `herdr-plugin.toml` y la TUI de consola (`src/main.js`, `src/tui.js`, `src/render.js`, `src/watch.js`, `src/open.js`). La lógica pura (lectura de tareas, selección del change activo, orden del panorama) se conserva dentro de `mod/`.
- Requiere herdr-app con soporte de mods (probado con la versión instalada) y Node.js ≥ 18 en la máquina del space, que es el mismo requisito que la CLI de OpenSpec.
- Es de solo lectura sobre `openspec/`. El estado propio del mod (el change fijado) se guarda en el `localStorage` del mod.
