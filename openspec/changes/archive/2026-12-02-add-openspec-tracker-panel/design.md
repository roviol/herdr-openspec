## Context

El usuario trabaja con **Herdr**, compuesto por dos programas:

- **herdr-app**: la ventana de escritorio, con spaces, pestañas, panes y paneles.
- **herdr-core** (`hc`): ejecuta los terminales y los agentes.

En herdr-app las extensiones son **mods** que viven en `~/.config/herdr-app/mods/<nombre>/`. Un mod tiene un `main.js` que exporta una vista nativa gpui-kit (no hay HTML, DOM ni APIs de Node, y no existe `setTimeout`) y un `mod.json`. Se recargan en caliente al guardar y se validan con `herdr-app check`. El módulo `herdr` expone, entre otras cosas:

- datos en vivo: `focused()`, `panes()`, `spaces()`, `theme()`;
- acciones y archivos: `exec(cmd, args, {cwd, on})`, `readTextFile`, `watchFolder(dir)` (solo local), `checking()`, `appHome()`, `run(cmd, args)`;
- `localStorage` por mod;
- entradas de paleta declaradas en `mod.json`.

Los mods shipped `files` y `changes` son buenos ejemplos: averiguan la carpeta con `focused()`/`panes()`/`spaces()` y refrescan con `watchFolder`.

La versión anterior de este change apuntaba al herdr de terminal (`herdr-plugin.toml` con una TUI ANSI). Ese diseño no aplica a herdr-app y se reemplaza. Se reutiliza su lógica pura, que ya está probada: parseo de `tasks.md`, selección del change activo y orden del panorama.

La CLI `openspec list --json` tarda unos 1,3 s por llamada en Windows, lo que es demasiado para refrescar en cada cambio de archivo.

## Goals / Non-Goals

**Goals:**
- Panel nativo de Herdr que siga el change activo y sus tareas en tiempo real, más una vista Panorama.
- Que siga el proyecto del pane o space enfocado, incluidos spaces en máquinas remotas.
- Abrirlo desde la paleta de comandos, como split junto al agente o como diálogo de panorama.
- Que respete el tema de Herdr y tenga un costo bajo cuando no cambia nada.

**Non-Goals:**
- Editar tareas o changes desde el panel.
- Mostrar el contenido de specs, proposal o design.
- Modificar los layouts o mods shipped de Herdr. Integrarlo en el `panel-body` de un layout personal queda documentado como paso opcional en el README.
- Mantener la TUI de consola.

## Decisions

### 1. Mod nativo de herdr-app en lugar de una TUI en un terminal
Es el mecanismo de extensión de herdr-app: el panel se ve como el resto de la interfaz (tema y tipografía), no ocupa un terminal en herdr-core y puede reaccionar a los cambios de foco. *Alternativa descartada:* abrir la TUI anterior con `terminal.open`. En Windows, `terminal.open` ignoró el `argv` y abrió PowerShell, y el resultado no se integra visualmente.

### 2. Escáner en Node ejecutado con `exec`, en lugar de la CLI de openspec o `fs/promises`
- `fs/promises` en los mods solo lee dentro de home, y los proyectos pueden estar en otras unidades (`E:\`). `readTextFile` no lista directorios.
- La CLI `openspec` cuesta unos 1,3 s por llamada y no devuelve las tareas.
- `mod/scan.js` es un script Node autocontenido. Recibe el cwd, sube hasta encontrar `openspec/`, lista los changes, parsea los `tasks.md` y escribe un único JSON. Tarda alrededor de 100 ms.
- Se ejecuta así: local, `exec("node", [<appHome>/mods/openspec-tracker/scan.js, cwd])`; remoto, `exec("node", ["--input-type=module", "-e", <código de scan.js>, cwd], {on})`. El código se lee una vez con `readTextFile`, así que no hace falta instalar nada en la máquina remota.
- Node ya es requisito de OpenSpec, por lo que se asume instalado. Si falta, el panel muestra un error legible.

### 3. Módulos compartidos y testeables
- `mod/parse.js` contiene `parseTasks` y `percent`. Es puro: lo importan `scan.js` y los tests.
- `mod/model.js` contiene `pickActive`, `sortForOverview` y `changeStatus`. Es puro: lo importan `main.js` y los tests.
- `scan.js` necesita `parse.js` y debe poder ejecutarse con `-e`. Por eso `scripts/install.js` genera un `scan.js` *empaquetado*: inserta el contenido de `parse.js` en lugar del `import`. En el repo, `scan.js` importa `./parse.js` con normalidad.
- `main.js` es solo la vista: obtiene la ubicación, ejecuta el escáner, observa los archivos y dibuja.

### 4. Ubicación y raíz
Se usa `location()` igual que en el mod `changes`:

```
cwd = pane enfocado (panes().cwd) || focused().cwd || space activo .folder
on  = space activo .machine, o la máquina del terminal si no hay pane
```

`render` calcula la clave `[on, cwd]`. Si cambió, se vuelve a escanear. El escáner devuelve la `root` real, y el observador y los pins usan esa raíz como clave.

### 5. Refresco
- **Local**: un bucle `for(;;) { await watchFolder(root/openspec/changes); escanear }` dentro de `cx.spawn`, esperando unos 150 ms (`cx.sleep`) para agrupar ráfagas de eventos. La promesa se guarda para llamar a `cancel()` al cambiar de raíz o en `close()`.
- **Remoto**: `cx.timer.every(5000)`, que no hace nada si `window()?.visible === false`.
- Se descartan las respuestas de un escaneo cuya raíz ya no es la actual, con un contador de generación como en el mod `changes`.

### 6. Vistas y controles (gpui-kit)
- **Encabezado**: nombre del proyecto, pestañas "Activo" / "Panorama", y botón ⟳ para refrescar.
- **Activo**:
  - barra de título con ‹ y › para cambiar de change, el nombre, y ◆ para fijar (resaltado si está fijado); la etiqueta indica "auto" o "vista";
  - barra de progreso hecha con dos `div` y ancho proporcional (`flex_grow` según la fracción), junto a `n/m` y el porcentaje;
  - lista desplazable (`overflow_y_scrollbar` con `ScrollHandle`) con las secciones y sus conteos y cada tarea con su marca: ✓ completada (color `done`, texto atenuado), ○ pendiente, ▶ siguiente (color `accent`, en negrita). Al abrir un change se llama a `scroll_to_item` con el índice de la siguiente tarea.
- **Panorama**: total agregado con su barra y una fila por change (nombre, minibarra, `n/m`, porcentaje y etiqueta de estado coloreada). La fila del change activo lleva un punto de acento, y al hacer clic se abre en Activo.
- **Vista inicial**: `props().view` si viene definido; si no, "overview" cuando el mod se abre como overlay (`props().overlay`) y "active" en cualquier otro caso.
- Los colores salen de `theme()`: `foreground`, `muted`, `dim`, `accent`, `done`, `working`, `blocked`, `border`, `surface` y `raised`.

### 7. Paleta y apertura
`mod.json` queda así:

```json
{
  "place": "none",
  "title": "OpenSpec",
  "palette": [
    { "title": "OpenSpec: seguimiento del change activo", "command": "pane.split",
      "args": { "direction": "right", "mod": "openspec-tracker", "props": { "view": "active" } }, "words": "openspec tareas tasks" },
    { "title": "OpenSpec: panorama de changes", "command": "mod.open",
      "args": { "name": "openspec-tracker" }, "words": "openspec changes progreso" }
  ]
}
```

### 8. Estado
Los pins se guardan en `localStorage["pins"]` como `{ "<on>|<root>": "<change>" }`. La vista actual y el change que se está navegando viven en la instancia y no se persisten.

## Risks / Trade-offs

- [`exec("node")` en Windows: `node.exe` debe estar en el PATH del entorno de Herdr] → Se muestra un error explícito con el mensaje de `exec`. Se documenta el requisito.
- [`watchFolder` admite como máximo 64 carpetas observadas y puede liberar las inactivas] → Se observa solo `openspec/changes` de la raíz actual y se reinicia el observador si la promesa se resuelve vacía.
- [El código pasado con `-e` para máquinas remotas puede exceder el límite de longitud de la línea de comandos] → `scan.js` empaquetado ocupa unos 5 KB, muy por debajo de los 32 KB de Windows y del ARG_MAX de Unix.
- [La API de gpui-kit tiene diferencias sutiles con GPUI] → Se valida con `herdr-app check` y con `herdr-app shot` tras cada cambio, y se toman como referencia los mods shipped.
- [La heurística del change activo puede equivocarse cuando se tocan varios changes a la vez] → El usuario puede fijar el change manualmente.
- [El escaneo completo recorre todos los changes en cada evento] → Son pocos archivos y tarda unos 100 ms, con eventos agrupados. Se aceptaría optimizarlo más adelante.

## Migration Plan

1. Eliminar `herdr-plugin.toml` y la TUI de `src/`. La lógica pura pasa a `mod/`.
2. Instalar con `node scripts/install.js` y verificar con `herdr-app check`.
3. Para desinstalar, borrar `~/.config/herdr-app/mods/openspec-tracker/`.

## Open Questions

- ¿Conviene además añadir el panel al `panel-body` del layout personal `main-plus` con un botón en la barra de pestañas? Requiere clonar el mod `tabs`; por ahora queda fuera del alcance y documentado como opción.
