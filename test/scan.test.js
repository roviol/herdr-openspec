import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { scan } from '../mods/openspec-tracker/scan.mjs';
import { bundleScanner } from '../mods/openspec-tracker/model.js';
import { install, MOD_SRC } from '../scripts/install.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const project = path.join(here, 'fixtures', 'project');
const deep = path.join(project, 'src', 'deep');
const diskRoot = path.parse(here).root;
const read = (f) => fs.readFileSync(path.join(MOD_SRC, f), 'utf8');

function checkFixture(out) {
  assert.equal(out.root, project);
  assert.deepEqual(
    out.changes.map((c) => c.name),
    ['complete', 'in-progress', 'no-tasks', 'not-started'],
  );
  const ip = out.changes.find((c) => c.name === 'in-progress');
  assert.equal(ip.done, 3);
  assert.equal(ip.total, 5);
  assert.equal(ip.percent, 60);
  assert.deepEqual(ip.artifacts, { proposal: true, design: false, specs: ['x'], tasks: true });
  assert.deepEqual(
    ip.sections.map((s) => [s.title, s.done, s.total]),
    [
      ['1. Setup', 2, 2],
      ['2. Core', 1, 3],
    ],
  );
  const nt = out.changes.find((c) => c.name === 'no-tasks');
  assert.equal(nt.total, 0);
  assert.ok(nt.mtime > 0);
}

const tmpDir = (prefix) => fs.mkdtempSync(path.join(os.tmpdir(), prefix));

test('scan sube hasta openspec/, excluye archive y parsea tareas', () => {
  checkFixture(scan(deep));
});

test('scan sin proyecto devuelve root null y la ruta evaluada', () => {
  const out = scan(diskRoot);
  assert.equal(out.root, null);
  assert.equal(out.tried, path.resolve(diskRoot));
});

test('la carpeta del mod copiada tal cual (sin package.json) ejecuta scan.mjs', () => {
  const dest = tmpDir('ost-copy-');
  fs.cpSync(MOD_SRC, dest, { recursive: true });
  assert.ok(!fs.existsSync(path.join(dest, 'package.json')));
  const r = spawnSync(process.execPath, [path.join(dest, 'scan.mjs'), deep], { encoding: 'utf8', cwd: dest });
  assert.equal(r.status, 0, r.stderr);
  checkFixture(JSON.parse(r.stdout));
  fs.rmSync(dest, { recursive: true, force: true });
});

test('bundleScanner arma un script autocontenido para node -e (spaces remotos)', () => {
  const code = bundleScanner(read('scan.mjs'), read('parse.mjs'));
  assert.ok(!/from ['"]\.\/parse\.mjs/.test(code));
  assert.ok(code.length < 16000, `bundle demasiado grande: ${code.length}`);
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', code, deep], { encoding: 'utf8', cwd: diskRoot });
  assert.equal(r.status, 0, r.stderr);
  checkFixture(JSON.parse(r.stdout));
});

test('bundleScanner falla de forma explícita si el import cambió', () => {
  assert.throws(() => bundleScanner('// sin import', 'export const x = 1;'), /no importa \.\/parse\.mjs/);
});

test('install copia el mod tal cual y elimina archivos huérfanos, sin tocar los de Herdr', () => {
  const dest = tmpDir('ost-mod-');
  fs.writeFileSync(path.join(dest, 'scan.js'), 'viejo');
  fs.writeFileSync(path.join(dest, 'jsconfig.json'), '{}');
  fs.writeFileSync(path.join(dest, 'gpui-kit.d.ts'), '');
  const { files, removed } = install(dest);
  assert.deepEqual(files.sort(), ['icon.svg', 'main.js', 'mod.json', 'model.js', 'parse.mjs', 'scan.mjs']);
  assert.deepEqual(removed, ['scan.js']);
  assert.ok(fs.existsSync(path.join(dest, 'jsconfig.json')));
  assert.ok(fs.existsSync(path.join(dest, 'gpui-kit.d.ts')));
  for (const f of files) assert.equal(fs.readFileSync(path.join(dest, f), 'utf8'), read(f), f);
  fs.rmSync(dest, { recursive: true, force: true });
});
