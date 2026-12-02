## Why

Herdr tiene un flujo estándar para instalar mods de terceros: se le pide a un agente *"Read ~/.config/herdr-app/AGENTS.md, then add this mod: <repo de GitHub>"*. El agente lee `RECIPE.md` y los archivos del repo, copia **tal cual** cada `mods/<nombre>/` a `~/.config/herdr-app/mods/` y ejecuta `herdr-app check`. Este repo hoy no funciona con ese flujo, por tres razones:

- el mod está en `mod/`, no en `mods/openspec-tracker/`;
- depende de un paso de build (`scripts/install.js` empaqueta `scan.js` como `scan.mjs`), así que la carpeta copiada tal cual no arranca;
- faltan `RECIPE.md` y `preview.png`, que herdr.dev/mods necesita para listarlo.

## What Changes

- **BREAKING (estructura)**: el mod pasa de `mod/` a `mods/openspec-tracker/`, que contiene exactamente los archivos que se instalan.
- El escáner pasa a `scan.mjs` y el parser a `parse.mjs`, de modo que Node los trate como ESM sin necesidad de `package.json`. El escáner funciona copiado tal cual, sin build.
- Para spaces remotos, `main.js` arma en tiempo de ejecución el bundle que se envía con `node -e`: lee `scan.mjs` y `parse.mjs` e inserta el parser en el escáner.
- `scripts/install.js` queda como atajo de desarrollo: copia la carpeta sin transformarla.
- Se añaden `RECIPE.md` (con el formato de la guía de Herdr) y `preview.png` (una captura del panel) en la raíz.
- Se añade `.gitattributes` para guardar los archivos con fin de línea LF.
- README con instalación por el flujo estándar (`add this mod: https://github.com/roviol/herdr-openspec`) y por script.
- Publicación en GitHub (`roviol/herdr-openspec`, público, topic `herdr-mod`).

## Capabilities

### New Capabilities
<!-- Ninguna -->

### Modified Capabilities
- `herdr-app-mod-integration`: el paquete del mod vive en `mods/openspec-tracker/` y se instala copiándolo tal cual. La instalación por script deja de transformar archivos. Se añade el requisito de publicación compatible con herdr.dev/mods (RECIPE, preview y topic).

## Impact

- Se mueven los archivos `mod/*` a `mods/openspec-tracker/*` y se renombran `scan.js` → `scan.mjs` y `parse.js` → `parse.mjs`.
- Cambian `mods/openspec-tracker/main.js` (bundle remoto en tiempo de ejecución), `scripts/install.js`, `test/*` y `README.md`.
- Archivos nuevos: `RECIPE.md`, `preview.png` y `.gitattributes`.
- Para quien ya lo tiene instalado: al reinstalar, desaparece el `scan.mjs` empaquetado y aparece `parse.mjs`.
