import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import test from 'node:test';
import { hasDeltaSpecs } from '../mods/openspec-tracker/model.js';

const source = readFileSync(new URL('../mods/openspec-tracker/main.js', import.meta.url), 'utf8')
  .replace(/^import .*;$/gm, '')
  .replace('export default class', 'class');

test('archivado en segundo plano conserva la elección y el proyecto original', async () => {
  const calls = [], toasts = [];
  let root = '/original';
  let complete;
  const Tracker = runInNewContext(source + '\nOpenSpecTracker', {
    View: class {},
    spaces: () => [{ active: true, folder: root }],
    focused: () => null,
    panes: () => [],
    hasDeltaSpecs,
    notify: (toast) => toasts.push(toast),
    exec: (...args) => {
      calls.push(args);
      return new Promise((resolve, reject) => { complete = { resolve, reject }; });
    },
  });
  const tracker = Object.create(Tracker.prototype);
  const change = { name: 'example', artifacts: { specs: ['example'] } };
  function focus(path) {
    root = path;
    tracker.loc = { cwd: root, on: null };
    tracker.locKey = JSON.stringify(tracker.loc);
    tracker.data = { root, changes: [change] };
  }
  focus(root);
  Object.assign(tracker, { busy: new Set(), refresh() {}, shownName: change.name });
  let pending;
  const cx = { notify() {}, spawn(fn) { pending = fn(cx); } };

  tracker.archiveClick(change.name, cx);
  tracker.chooseArchive(null, cx);
  assert.equal(calls.length, 0);

  tracker.archiveClick(change.name, cx);
  tracker.chooseArchive(false, cx);
  tracker.archiveClick(change.name, cx);
  tracker.chooseArchive(false, cx);
  assert.equal(calls.length, 1);
  assert.ok(calls[0][1].includes('--skip-specs'));
  assert.equal(calls[0][2].cwd, '/original');

  focus('/other');
  complete.resolve({ code: 0 });
  await pending;
  assert.equal(tracker.shownName, change.name);
  assert.match(toasts[0].title, /original/);
  assert.equal(tracker.busy.size, 0);

  tracker.archiveClick(change.name, cx);
  tracker.chooseArchive(true, cx);
  assert.ok(!calls[1][1].includes('--skip-specs'));
  complete.reject(new Error('falló la sincronización'));
  await pending;
  assert.equal(calls.length, 2);
  assert.equal(tracker.busy.size, 0);
  assert.equal(toasts[1].level, 'error');

  change.artifacts.specs = false;
  tracker.archiveClick(change.name, cx);
  tracker.chooseArchive(true, cx);
  complete.resolve({ code: 0 });
  await pending;
  assert.match(toasts[2].body, /sin specs/);
});
