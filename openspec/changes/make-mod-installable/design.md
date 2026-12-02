## Context

La guía instalada de herdr-app (`AGENTS.md`, sección "Layouts and mods other people made") define el formato para compartir mods:

- un repo de GitHub con la misma estructura que el home de Herdr, es decir, `mods/<nombre>/`;
- `RECIPE.md` y `preview.png` en la raíz;
- el topic `herdr-mod` para que el repo aparezca en herdr.dev/mods.

El agente instalador copia las carpetas tal cual y no ejecuta scripts de build.

Hoy el escáner remoto necesita un script autocontenido para pasarlo con `node -e`. Por eso `scripts/install.js` generaba un `scan.mjs` empaquetado a partir de `scan.js` y `parse.js`. Un `.js` con sintaxis ESM fuera de un `package.json` con `"type": "module"` se carga como CommonJS y falla; ya ocurrió una vez durante la verificación.

## Goals / Non-Goals

**Goals:**
- Que `mods/openspec-tracker/` copiado tal cual funcione, tanto en spaces locales como remotos.
- Que el repo cumpla el formato de herdr.dev/mods.
- Mantener los tests y el flujo de desarrollo.

**Non-Goals:**
- Cambiar la funcionalidad o la UI del panel.
- Publicar en npm u otros registros.
- Distribuir layouts o un `keys.json`: el mod no define teclas propias.

## Decisions

### 1. Extensión `.mjs` para los módulos que ejecuta Node
`scan.mjs` importa `./parse.mjs`. Ambos son ESM sin depender de `package.json`, así que `node scan.mjs <cwd>` funciona desde cualquier carpeta. `main.js` y `model.js` siguen siendo `.js` porque los carga el runtime de mods, no Node. Además, `main.js` no importa `parse.mjs`.
*Alternativa descartada:* poner un `package.json` con `"type": "module"` dentro de la carpeta del mod. Es frágil porque depende de que el instalador lo copie, y herdr-app podría tratarlo de forma especial.

### 2. Bundle remoto en tiempo de ejecución
Para un space remoto, `main.js` lee `scan.mjs` y `parse.mjs` con `readTextFile`. Reemplaza en el escáner la línea `import … from './parse.mjs'` por el contenido de `parse.mjs` sin los `export`, y ejecuta el resultado con `node --input-type=module -e`. La transformación está en una función pura, `bundleScanner(scan, parse)`, dentro de `model.js`, para poder testearla en Node. El resultado se cachea por instancia.
*Alternativa descartada:* dejar en el repo un `scan.mjs` ya empaquetado. Duplicaría el código del parser y podría desincronizarse.

### 3. `scripts/install.js` como copia simple
El script copia todos los archivos de `mods/openspec-tracker/` y elimina del destino los que el repo ya no tiene: `scan.js` y el `scan.mjs` empaquetado de la versión anterior, si existieran. No toca los archivos que genera Herdr (`jsconfig.json`, `*.d.ts`).

### 4. RECIPE y preview
- `RECIPE.md` se escribe a partir del código real, con las seis secciones de la guía.
- `preview.png` se obtiene de `herdr-app shot`, recortado al panel con un script de Python/PIL si está disponible y, si no, con la ventana completa.

### 5. Saltos de línea
`.gitattributes` con `* text=auto eol=lf` y los PNG marcados como binarios. Así los archivos de texto del repo usan LF aunque el clon se haga en Windows con `core.autocrlf=true`.

## Risks / Trade-offs

- [Que herdr-app no recargue en caliente archivos `.mjs` dentro de un mod] → No afecta al funcionamiento: Node los lee en cada escaneo. Solo `main.js` y `model.js` necesitan recarga, y siguen siendo `.js`.
- [Que el reemplazo del import en el bundle no encuentre la línea si cambia su formato] → Un test verifica el bundle, y `bundleScanner` lanza un error explícito si no encuentra el import.
- [Quienes ya tenían instalada la versión anterior conservan archivos huérfanos] → `scripts/install.js` los elimina. El flujo estándar copia la carpeta completa.

## Migration Plan

1. Mover los archivos y actualizar los imports, los tests y el script.
2. Reinstalar localmente y verificar con `herdr-app check` y una captura.
3. Hacer commit y push, y añadir el topic `herdr-mod`.
