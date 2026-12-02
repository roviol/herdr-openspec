## 1. Estructura autocontenida

- [x] 1.1 Mover `mod/` a `mods/openspec-tracker/` y renombrar `scan.js` → `scan.mjs` y `parse.js` → `parse.mjs`, actualizando sus imports
- [x] 1.2 Añadir `bundleScanner(scan, parse)` en `model.js` y usarlo en `main.js` para el escaneo remoto (lee `scan.mjs` y `parse.mjs` con `readTextFile`)
- [x] 1.3 Simplificar `scripts/install.js` a una copia sin transformación que elimina los archivos huérfanos
- [x] 1.4 Actualizar los tests: escáner copiado tal cual en una carpeta temporal sin `package.json`, bundle remoto con `node -e` e instalación

## 2. Publicación

- [x] 2.1 Añadir `.gitattributes` (LF, PNG binarios)
- [x] 2.2 Escribir `RECIPE.md` con las seis secciones de la guía de Herdr
- [x] 2.3 Generar `preview.png` desde `herdr-app shot`
- [x] 2.4 Actualizar el README con la instalación estándar y por script

## 3. Verificación y entrega

- [x] 3.1 Reinstalar, pasar `herdr-app check` y comprobar con una captura que el panel sigue funcionando
- [x] 3.2 Hacer commit, crear el repo público `roviol/herdr-openspec`, hacer push y añadir el topic `herdr-mod`
