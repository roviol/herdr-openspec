# OpenSpec Tracker para Herdr

Mod de **herdr-app** (la app de escritorio de Herdr) que agrega un panel nativo para seguir los changes de [OpenSpec](https://github.com/Fission-AI/OpenSpec) del proyecto en el que estás trabajando.

- **Vista Activo**: muestra el change activo con su barra de progreso y las tareas de `tasks.md` agrupadas por sección. Cada tarea aparece como completada (✓) o pendiente (○), y la siguiente pendiente se resalta (▶). Al abrir un change, la lista se desplaza hasta esa tarea.
- **Vista Panorama**: muestra todos los changes que no están archivados, con las tareas completadas sobre el total, el porcentaje, una barra y su estado (en curso, sin iniciar, listo para archivar o sin tareas). Arriba aparece el total general. Al hacer clic en un change, se abre en la vista Activo.
- Sigue al **pane o space enfocado**. Si el foco está en el propio panel, usa el terminal de la misma pestaña.
- Se actualiza solo cuando cambia algo en `openspec/` (por ejemplo, cuando un agente marca una tarea). En spaces locales usa `watchFolder`; en spaces de otra máquina, revisa cada 5 s.
- Es de solo lectura: nunca modifica nada dentro de `openspec/`.

## Requisitos

- herdr-app con soporte de mods.
- Node.js ≥ 18 en el `PATH` de la máquina del space, el mismo requisito que la CLI de OpenSpec. Para spaces remotos no hace falta instalar nada más allí: el escáner se envía con `node -e`.

## Instalación

```sh
node scripts/install.js        # o: npm run install-mod
```

El script copia `mod/` a `~/.config/herdr-app/mods/openspec-tracker/` (o a `$HERDR_APP_HOME/mods/...` si la variable está definida). Herdr carga el mod en caliente, sin reiniciar. Para comprobar que funciona:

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

### Integrarlo en tu layout (opcional)

Si usas un layout personal (por ejemplo `main-plus`, que es una copia de `main`), puedes agregar el panel como un hijo más del stack `panel-body`, junto a Files y Changes:

```json
{ "id": "openspec", "type": "block", "content": { "mod": "openspec-tracker", "props": { "view": "active" } } }
```

Los botones de la barra de pestañas los dibuja el mod shipped `tabs`. Para tener un botón propio tendrías que clonarlo (`herdr-app do mod.clone '{"name":"tabs","as":"my-tabs"}'`) y apuntar tu layout a esa copia.

## Desarrollo

```sh
npm test                          # tests (node --test)
node mod/scan.js <carpeta>        # ejecuta el escáner y muestra su JSON
node scripts/install.js           # reinstala: Herdr recarga el mod al instante
herdr-app check ~/.config/herdr-app/mods/openspec-tracker
herdr-app shot /tmp/panel.png     # captura de la ventana para revisar la UI
```

Estructura:

| Archivo | Rol |
|---|---|
| `mod/main.js` | Vista gpui-kit: ubicación, escaneo, observación de archivos y las dos vistas |
| `mod/mod.json` | `place`, tamaño del diálogo y entradas de la paleta |
| `mod/scan.js` | Escáner en Node: busca la raíz, lista los changes y parsea `tasks.md`. Se instala como `scan.mjs` empaquetado |
| `mod/parse.js` | Parseo puro de `tasks.md` |
| `mod/model.js` | Change activo, orden del panorama y totales (puro) |
| `scripts/install.js` | Copia el mod a herdr-app y empaqueta el escáner |
| `test/` | Tests y fixtures |
