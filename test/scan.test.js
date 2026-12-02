import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { scan } from '../mod/scan.js';
import { bundleScan, install } from '../scripts/install.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '..');
const project = path.join(here, 'fixtures', 'project');
const deep = path.join(project, 'src', 'deep');
const diskRoot = path.parse(here).root;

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
  assert.deepEqual(ip.artifacts, { proposal: true, design: false, specs: true, tasks: true });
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

test('scan sube hasta openspec/, excluye archive y parsea tareas', () => {
  checkFixture(scan(deep));
});

test('scan sin proyecto devuelve root null y la ruta evaluada', () => {
  const out = scan(diskRoot);
  assert.equal(out.root, null);
  assert.equal(out.tried, path.resolve(diskRoot));
});

test('scan.js ejecutado con node escribe JSON', () => {
  const r = spawnSync(process.execPath, [path.join(repo, 'mod', 'scan.js'), deep], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  checkFixture(JSON.parse(r.stdout));
});

test('scan.js empaquetado funciona con node --input-type=module -e', () => {
  const code = bundleScan();
  assert.ok(!/from ['"]\.\/parse\.js/.test(code));
  assert.ok(code.length < 16000, `bundle demasiado grande: ${code.length}`);
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', code, deep], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  checkFixture(JSON.parse(r.stdout));
});

test('install copia el mod con scan.js empaquetado', () => {
  const dest = fs.mkdtempSync(path.join(os.tmpdir(), 'ost-mod-'));
  const files = install(dest);
  for (const f of ['main.js', 'mod.json', 'model.js', 'parse.js', 'scan.mjs']) assert.ok(files.includes(f), f);
  const r = spawnSync(process.execPath, [path.join(dest, 'scan.mjs'), deep], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  checkFixture(JSON.parse(r.stdout));
  fs.rmSync(dest, { recursive: true, force: true });
});
