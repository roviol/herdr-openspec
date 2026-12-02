#!/usr/bin/env node
// Atajo de desarrollo: copia mods/openspec-tracker/ tal cual a <appHome>/mods/openspec-tracker/.
// (La instalación estándar la hace un agente copiando esa misma carpeta desde GitHub.)
//   node scripts/install.js            instala en ~/.config/herdr-app (o $HERDR_APP_HOME)
//   node scripts/install.js --dest X   instala en X (carpeta del mod)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const MOD_NAME = 'openspec-tracker';
const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const MOD_SRC = path.join(repo, 'mods', MOD_NAME);

// Archivos que Herdr genera dentro de la carpeta del mod: no se tocan.
const HERDR_GENERATED = (name) => name === 'jsconfig.json' || name.endsWith('.d.ts') || name.startsWith('.');

export function defaultDest(env = process.env) {
  const home = env.HERDR_APP_HOME || path.join(os.homedir(), '.config', 'herdr-app');
  return path.join(home, 'mods', MOD_NAME);
}

export function install(dest = defaultDest()) {
  fs.mkdirSync(dest, { recursive: true });
  const files = fs
    .readdirSync(MOD_SRC)
    .filter((n) => !HERDR_GENERATED(n) && fs.statSync(path.join(MOD_SRC, n)).isFile());
  for (const name of files) fs.copyFileSync(path.join(MOD_SRC, name), path.join(dest, name));
  const removed = [];
  for (const name of fs.readdirSync(dest)) {
    const p = path.join(dest, name);
    if (files.includes(name) || HERDR_GENERATED(name) || !fs.statSync(p).isFile()) continue;
    fs.rmSync(p);
    removed.push(name);
  }
  return { files, removed };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const i = process.argv.indexOf('--dest');
  const dest = i > 0 ? path.resolve(process.argv[i + 1]) : defaultDest();
  const { files, removed } = install(dest);
  console.log(`Mod instalado en ${dest}\n  ${files.join('\n  ')}`);
  if (removed.length) console.log(`Eliminados (ya no forman parte del mod): ${removed.join(', ')}`);
  console.log(`Verifica con: herdr-app check "${dest}"`);
}
