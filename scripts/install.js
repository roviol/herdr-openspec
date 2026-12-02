#!/usr/bin/env node
// Instala el mod en herdr-app: copia mod/ a <appHome>/mods/openspec-tracker/.
//   node scripts/install.js            instala en ~/.config/herdr-app (o $HERDR_APP_HOME)
//   node scripts/install.js --dest X   instala en X (carpeta del mod)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const MOD_NAME = 'openspec-tracker';
const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.join(repo, 'mod');

/** scan.js autocontenido: parse.js insertado en lugar de su import (para `node -e`). */
export function bundleScan() {
  const scan = fs.readFileSync(path.join(src, 'scan.js'), 'utf8');
  const parse = fs.readFileSync(path.join(src, 'parse.js'), 'utf8').replace(/^export\s+/gm, '');
  const importRe = /^import\s*\{[^}]*\}\s*from\s*['"]\.\/parse\.js['"];?\s*$/m;
  if (!importRe.test(scan)) throw new Error('scan.js no importa ./parse.js como se esperaba');
  return scan.replace(importRe, `// --- parse.js (insertado por scripts/install.js) ---\n${parse}\n// --- fin parse.js ---`);
}

export function defaultDest(env = process.env) {
  const home = env.HERDR_APP_HOME || path.join(os.homedir(), '.config', 'herdr-app');
  return path.join(home, 'mods', MOD_NAME);
}

export function install(dest = defaultDest()) {
  fs.mkdirSync(dest, { recursive: true });
  const written = [];
  for (const name of fs.readdirSync(src)) {
    const from = path.join(src, name);
    if (!fs.statSync(from).isFile()) continue;
    if (name === 'scan.js') {
      // .mjs: fuera del repo no hay package.json con "type": "module".
      fs.writeFileSync(path.join(dest, 'scan.mjs'), bundleScan());
      fs.rmSync(path.join(dest, 'scan.js'), { force: true });
      written.push('scan.mjs');
      continue;
    }
    fs.copyFileSync(from, path.join(dest, name));
    written.push(name);
  }
  return written;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const i = process.argv.indexOf('--dest');
  const dest = i > 0 ? path.resolve(process.argv[i + 1]) : defaultDest();
  const files = install(dest);
  console.log(`Mod instalado en ${dest}\n  ${files.join('\n  ')}`);
  console.log('Verifica con: herdr-app check "' + dest + '"');
}
