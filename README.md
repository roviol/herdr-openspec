# OpenSpec Tracker para Herdr

Mod de **herdr-app** (la app de escritorio de Herdr) que agrega un panel nativo para seguir los changes de [OpenSpec](https://github.com/Fission-AI/OpenSpec) del proyecto en el que estás trabajando.

- **Vista Activo**: muestra el change activo con su barra de progreso y las tareas de `tasks.md` agrupadas por sección. Cada tarea aparece como completada (✓) o pendiente (○), y la siguiente pendiente se resalta (▶). Al abrir un change, la lista se desplaza hasta esa tarea.
- **Vista Panorama**: muestra todos los changes que no están archivados, con las tareas completadas sobre el total, el porcentaje, una barra y su estado (en curso, sin iniciar, listo para archivar o sin tareas). Arriba aparece el total general. Al hacer clic en un change, se abre en la vista Activo.
- **Archivar**: en Activo o Panorama, elige si quieres sincronizar las specs al archivar. La operación corre en segundo plano y muestra un toast con el resultado, sin abrir un chat.
- Sigue al **pane o space enfocado**. Si el foco está en el propio panel, usa el terminal de la misma pestaña.
- Se actualiza solo cuando cambia algo en `openspec/` (por ejemplo, cuando un agente marca una tarea). En spaces locales usa `watchFolder`; en spaces de otra máquina, revisa cada 5 s.
- Es de solo lectura: nunca modifica nada dentro de `openspec/`.

## Requisitos

- herdr-app con soporte de mods.
- Node.js ≥ 18 en el `PATH` de la máquina del space, el mismo requisito que la CLI de OpenSpec. Para spaces remotos no hace falta instalar nada más allí: el escáner se envía con `node -e`.

## Instalación

### Con tu agente (forma estándar de Herdr)

Pídele a tu agente dentro de Herdr:

> Read ~/.config/herdr-app/AGENTS.md, then add this mod: https://github.com/roviol/herdr-openspec

El agente lee [`RECIPE.md`](RECIPE.md), copia `mods/openspec-tracker/` a `~/.config/herdr-app/mods/` y ejecuta `herdr-app check`. No hay paso de build: la carpeta funciona copiada tal cual. La guía de Herdr le pide al agente que te avise de que el mod ejecuta `node` y lee carpetas de proyecto (solo lectura).

### Desde un clon del repo

```sh
git clone https://github.com/roviol/herdr-openspec
cd herdr-openspec
node scripts/install.js        # o: npm run install-mod
```

El script copia `mods/openspec-tracker/` sin modificarla a `~/.config/herdr-app/mods/openspec-tracker/` (o a `$HERDR_APP_HOME/mods/...` si la variable está definida) y borra los archivos de versiones anteriores que ya no forman parte del mod. Herdr carga el mod en caliente, sin reiniciar.

### Comprobar



```sh
herdr-app check ~/.config/herdr-app/mods/openspec-tracker
herdr-app status
```

Para desinstalarlo, borra la carpeta `~/.config/herdr-app/mods/openspec-tracker/`.

## Uso

Desde la paleta de comandos (`Ctrl+Shift+P`):

- **OpenSpec: seguimiento del change activo** abre el panel en la vista Activo, como split a la derecha del pane enfocado.
- **OpenSpec: panorama de changes** abre la vista Panorama como diálogo.

Las mismas acciones desde la terminal:

```sh
herdr-app do pane.split '{"direction":"right","mod":"openspec-tracker","props":{"view":"active"}}'
herdr-app do mod.open --name openspec-tracker
```

### Controles del panel

| Control | Qué hace |
|---|---|
| **Activo** / **Panorama** (encabezado) | Cambia de vista |
| ⟳ | Refresca a mano |
| ‹ › | Pasa al change anterior o siguiente |
| ◇ auto / ◇ vista / ◆ fijado | Fija o libera el change que se muestra |
| Clic en una fila del Panorama | Abre ese change en la vista Activo |

### ¿Qué change es el "activo"?

1. El que fijaste (◆), si todavía existe. Se guarda por proyecto en el `localStorage` del mod.
2. Si no hay uno fijado, el modificado más recientemente que todavía tenga tareas pendientes.
3. Si ninguno tiene pendientes, el modificado más recientemente.

La etiqueta indica cuál de estos casos aplica: **auto** si es el activo automático, **vista** si navegaste a otro change con ‹ › sin fijarlo, y **fijado** si lo fijaste.

### Atajo de teclado (opcional)

Las acciones de la paleta se pueden asignar a teclas en `~/.config/herdr-app/keys.json`. Consulta la guía instalada en `~/.config/herdr-app/AGENTS.md`, sección "Keys", para ver el formato de un comando con argumentos.

### Botón junto a Files y Changes (opcional)

Para abrir y cerrar el panel desde la barra de pestañas, como Files y Changes, haz estos tres pasos en un layout personal (por ejemplo `main-plus`, que es una copia de `main`):

1. Clona el mod de la barra de pestañas: `herdr-app do mod.clone '{"name":"tabs","as":"my-tabs"}'`.
2. En `mods/my-tabs/main.js`, añade `"openspec"` a la lista de paneles y un botón después del de Changes:
   ```js
   const enabled = [...(shared("workspace.panels") ?? ["files", "changes"]), "openspec"];
   // …
   .when(enabled.includes("openspec"), el => el.child(panelButton("openspec", "OpenSpec", "mods/openspec-tracker/icon.svg")))
   ```
3. En `layouts/<tu-layout>.json`, apunta el bloque `tabs` a `"mod": "my-tabs"` y añade el panel como hijo del stack `panel-body`:
   ```json
   { "id": "openspec", "type": "block", "content": { "mod": "openspec-tracker", "props": { "view": "active" } } }
   ```

Igual que con Files y Changes, Herdr recuerda por space si el panel está abierto. `my-tabs` es una copia tuya: ya no recibe las actualizaciones del mod `tabs` de Herdr.

## Desarrollo

```sh
npm test                                          # tests (node --test)
node mods/openspec-tracker/scan.mjs <carpeta>     # ejecuta el escáner y muestra su JSON
node scripts/install.js                           # reinstala: Herdr recarga el mod al instante
herdr-app check ~/.config/herdr-app/mods/openspec-tracker
herdr-app shot /tmp/panel.png                     # captura de la ventana para revisar la UI
```

Estructura (con el formato de herdr.dev/mods):

| Archivo | Rol |
|---|---|
| `mods/openspec-tracker/main.js` | Vista gpui-kit: ubicación, escaneo, observación de archivos y las dos vistas |
| `mods/openspec-tracker/mod.json` | `place`, tamaño del diálogo y entradas de la paleta |
| `mods/openspec-tracker/scan.mjs` | Escáner en Node: busca la raíz, lista los changes y parsea `tasks.md` |
| `mods/openspec-tracker/parse.mjs` | Parseo puro de `tasks.md` |
| `mods/openspec-tracker/icon.svg` | Icono para un botón en la barra de pestañas |
| `mods/openspec-tracker/model.js` | Change activo, orden del panorama, totales y `bundleScanner` (el script para spaces remotos), todo puro |
| `RECIPE.md`, `preview.png` | Receta para construir el mod desde cero y captura, para herdr.dev/mods |
| `scripts/install.js` | Atajo de desarrollo: copia el mod a herdr-app |
| `test/` | Tests y fixtures |
| `openspec/` | Specs y changes de este propio proyecto |
