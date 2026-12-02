## MODIFIED Requirements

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

## ADDED Requirements

### Requirement: Publicación para herdr.dev/mods
El repositorio SHALL estar publicado como repo público de GitHub con el topic `herdr-mod`. En su raíz SHALL incluir un `RECIPE.md` con las secciones que pide la guía de Herdr (título con descripción y preview, What you see, How it behaves, Built from, Watch out, Done when) y un `preview.png` con una captura del panel. El `RECIPE.md` SHALL declarar que el mod ejecuta programas (`node` vía `exec`) y que lee carpetas de proyecto fuera de su propia carpeta.

#### Scenario: Listado en herdr.dev
- **WHEN** el repo es público y tiene el topic `herdr-mod`, un `RECIPE.md` y un `preview.png`
- **THEN** cumple los requisitos para aparecer en herdr.dev/mods

#### Scenario: Aviso al instalar
- **WHEN** un agente lee el `RECIPE.md` antes de instalar el mod
- **THEN** encuentra que el mod ejecuta `node` y lee carpetas de proyecto, y puede avisarle a la persona
