## 1. Reestructuración

- [x] 1.1 Eliminar `herdr-plugin.toml` y la TUI de consola (`src/main.js`, `src/tui.js`, `src/render.js`, `src/watch.js`, `src/open.js`) junto con sus tests
- [x] 1.2 Mover la lógica pura a `mod/parse.js` (`parseTasks`, `percent`) y `mod/model.js` (`pickActive`, `sortForOverview`, `changeStatus`)
- [x] 1.3 Actualizar `package.json` (scripts `test` e `install-mod`)

## 2. Escáner (`mod/scan.js`)

- [x] 2.1 Implementar el escáner: sube desde el cwd hasta encontrar `openspec/`, lista los changes (sin `archive/`) con mtime y artefactos, parsea los `tasks.md` y escribe un JSON en stdout
- [x] 2.2 Responder con `{root: null, tried}` cuando no hay proyecto, y con `{error}` ante fallos inesperados, sin terminar con un código distinto de 0
- [x] 2.3 Tests del escáner sobre los fixtures (ejecutándolo con `node`) y de `parse.js` y `model.js`

## 3. Instalación (`scripts/install.js`)

- [x] 3.1 Copiar `mod/` a `<HERDR_APP_HOME|~/.config/herdr-app>/mods/openspec-tracker/`, generando un `scan.js` empaquetado con `parse.js` insertado en lugar del import
- [x] 3.2 Test: el `scan.js` empaquetado funciona con `node --input-type=module -e`

## 4. Mod (`mod/main.js`, `mod/mod.json`)

- [x] 4.1 `mod.json` con `place: none`, título y las entradas de paleta (`pane.split` para Activo y `mod.open` para Panorama)
- [x] 4.2 Ubicación (`location()`) y escaneo con `exec`, local por ruta y remoto con `-e`, con contador de generación y guarda `checking()`
- [x] 4.3 Refresco: bucle de `watchFolder` con agrupación de eventos y `cancel()`; sondeo remoto que se pausa cuando la ventana no está visible; `close()` cancela todo
- [x] 4.4 Encabezado: proyecto, pestañas Activo/Panorama y botón de refrescar; avisos de "sin proyecto", "sin changes" y error del escáner
- [x] 4.5 Vista Activo: navegación ‹ ›, fijar ◆ (pins en `localStorage`), barra de progreso, secciones y tareas con marcas, y desplazamiento hasta la siguiente pendiente
- [x] 4.6 Vista Activo: casos de change sin tareas (artefactos) y de change completado ("listo para archivar")
- [x] 4.7 Vista Panorama: total agregado, filas con minibarra, estado coloreado, marca del activo y clic para abrir en Activo
- [x] 4.8 Vista inicial según `props().view` o `props().overlay`

## 5. Verificación y documentación

- [x] 5.1 Instalar y pasar `herdr-app check` sin errores; `herdr-app status` sin errores del mod
- [x] 5.2 Abrir desde la paleta (split y diálogo), verificar con `herdr-app shot` las dos vistas y el refresco al marcar una tarea
- [x] 5.3 Escribir el `README.md`: requisitos, instalación, uso desde la paleta, atajo opcional en `keys.json`, integración opcional en un layout personal y desarrollo
