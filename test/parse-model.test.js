import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseTasks } from '../mods/openspec-tracker/parse.mjs';
import { pickActive, sortForOverview, changeStatus, totals } from '../mods/openspec-tracker/model.js';

test('parseTasks cuenta checkboxes y agrupa por sección', () => {
  const md = ['## 1. Setup', '- [x] 1.1 a', '- [ ] 1.2 b', '## 2. Core', '- [X] 2.1 c', '* [ ] 2.2 d', '+ [ ] 2.3 e'].join('\n');
  const r = parseTasks(md);
  assert.equal(r.tasks.length, 5);
  assert.equal(r.tasks.filter((t) => t.done).length, 2);
  assert.deepEqual(
    r.sections.map((s) => [s.title, s.done, s.total, s.percent]),
    [
      ['1. Setup', 1, 2, 50],
      ['2. Core', 1, 3, 33],
    ],
  );
  assert.equal(r.tasks[0].id, '1.1');
  assert.equal(r.tasks[0].label, 'a');
});

test('parseTasks ignora texto, bullets sin checkbox y bloques de código', () => {
  const md = ['## S', 'texto - [x] no', '- bullet', '```', '- [x] codigo', '```', '- [ ] real', '### Sub', '  - [x] indentada'].join('\r\n');
  const r = parseTasks(md);
  assert.deepEqual(r.tasks.map((t) => t.text), ['real', 'indentada']);
  assert.equal(r.tasks[1].indent, 2);
  assert.equal(r.sections.length, 1, '### no abre una sección nueva');
});

test('parseTasks acepta tareas antes de cualquier sección y entradas vacías', () => {
  const r = parseTasks('- [x] suelta\n## A\n- [ ] otra');
  assert.equal(r.sections.length, 2);
  assert.equal(r.sections[0].title, '');
  assert.deepEqual(parseTasks(null), { sections: [], tasks: [] });
});

const ch = (name, done, total, mtime) => ({ name, done, total, mtime });

test('pickActive: fijado > pendiente más reciente > más reciente', () => {
  const list = [ch('a', 1, 3, 100), ch('b', 0, 2, 200), ch('c', 2, 2, 300)];
  assert.equal(pickActive(list, null).name, 'b');
  assert.equal(pickActive(list, 'a').name, 'a');
  assert.equal(pickActive(list, 'zzz').name, 'b');
  assert.equal(pickActive([ch('x', 2, 2, 1), ch('y', 0, 0, 5)], null).name, 'y');
  assert.equal(pickActive([], null), null);
});

test('sortForOverview: en curso, sin iniciar, completados, sin tareas; luego mtime desc', () => {
  const list = [ch('done', 2, 2, 500), ch('none', 0, 0, 900), ch('ip-old', 1, 3, 100), ch('ns', 0, 3, 50), ch('ip-new', 1, 3, 400)];
  assert.deepEqual(
    sortForOverview(list).map((c) => c.name),
    ['ip-new', 'ip-old', 'ns', 'done', 'none'],
  );
  assert.equal(changeStatus(list[0]), 'complete');
  assert.equal(changeStatus(list[1]), 'no-tasks');
});

test('totals suma completadas y totales', () => {
  assert.deepEqual(totals([ch('a', 3, 10, 1), ch('b', 5, 5, 1)]), { done: 8, total: 15 });
});
