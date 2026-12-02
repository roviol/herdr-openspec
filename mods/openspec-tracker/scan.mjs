// Escáner de proyectos OpenSpec para el mod de herdr-app. Se ejecuta con Node en la máquina del space
// (.mjs: ESM sin necesidad de package.json, funciona copiado tal cual):
//   node scan.mjs <cwd>
//   node --input-type=module -e "<bundle armado por main.js>" <cwd>
// Escribe un único JSON en stdout y siempre termina con código 0. Solo lectura.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseTasks, percent } from './parse.mjs';

const ARTIFACTS = ['proposal', 'design', 'specs', 'tasks'];

function isDir(p) {
  try {
    return fs.statSync(p).isDirectory();
  } catch {
    return false;
  }
}

function findRoot(start) {
  let dir = path.resolve(start);
  for (;;) {
    if (isDir(path.join(dir, 'openspec'))) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

function maxMtime(dir, depth = 0) {
  let max = 0;
  let entries;
  try {
    max = fs.statSync(dir).mtimeMs;
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return max;
  }
  for (const e of entries) {
    const p = path.join(dir, e.name);
    try {
      max = Math.max(max, e.isDirectory() ? (depth < 4 ? maxMtime(p, depth + 1) : 0) : fs.statSync(p).mtimeMs);
    } catch {
      /* ignorar */
    }
  }
  return max;
}

// Nombres de capacidad (subcarpetas con spec.md) bajo specs/, o false si no hay ninguna.
// false (no []) para conservar la semántica truthy/falsy que ya usan hasDeltaSpecs y la UI.
function deltaSpecNames(dir) {
  const specsDir = path.join(dir, 'specs');
  if (!isDir(specsDir)) return false;
  let entries;
  try {
    entries = fs.readdirSync(specsDir, { withFileTypes: true });
  } catch {
    return false;
  }
  const names = entries
    .filter((e) => e.isDirectory() && fs.existsSync(path.join(specsDir, e.name, 'spec.md')))
    .map((e) => e.name)
    .sort();
  return names.length ? names : false;
}

function readChange(dir) {
  const artifacts = {};
  for (const a of ARTIFACTS) {
    artifacts[a] = a === 'specs' ? deltaSpecNames(dir) : fs.existsSync(path.join(dir, `${a}.md`));
  }
  let parsed = { sections: [], tasks: [] };
  if (artifacts.tasks) {
    try {
      parsed = parseTasks(fs.readFileSync(path.join(dir, 'tasks.md'), 'utf8'));
    } catch {
      /* ignorar */
    }
  }
  const done = parsed.tasks.filter((t) => t.done).length;
  const total = parsed.tasks.length;
  return {
    name: path.basename(dir),
    mtime: Math.round(maxMtime(dir)),
    artifacts,
    done,
    total,
    percent: percent(done, total),
    sections: parsed.sections.map((s) => ({
      title: s.title,
      done: s.done,
      total: s.total,
      tasks: s.tasks.map((t) => ({ done: t.done, text: t.text, indent: t.indent })),
    })),
  };
}

export function scan(start) {
  const root = findRoot(start);
  if (!root) return { root: null, tried: path.resolve(start), changes: [] };
  const changesDir = path.join(root, 'openspec', 'changes');
  let entries = [];
  try {
    entries = fs.readdirSync(changesDir, { withFileTypes: true });
  } catch {
    /* sin changes */
  }
  const changes = entries
    .filter((e) => e.isDirectory() && e.name !== 'archive' && !e.name.startsWith('.'))
    .map((e) => readChange(path.join(changesDir, e.name)))
    .sort((a, b) => a.name.localeCompare(b.name));
  return { root, changesDir, sep: path.sep, changes };
}

/** Igual que scan, pero solo lee openspec/changes/archive/, más reciente primero. Solo lectura. */
export function scanArchive(start) {
  const root = findRoot(start);
  if (!root) return { root: null, tried: path.resolve(start), changes: [] };
  const archiveDir = path.join(root, 'openspec', 'changes', 'archive');
  let entries = [];
  try {
    entries = fs.readdirSync(archiveDir, { withFileTypes: true });
  } catch {
    /* sin archivados */
  }
  const changes = entries
    .filter((e) => e.isDirectory() && !e.name.startsWith('.'))
    .map((e) => readChange(path.join(archiveDir, e.name)))
    .sort((a, b) => b.mtime - a.mtime);
  return { root, archiveDir, sep: path.sep, changes };
}

// Con `node -e código <cwd> [--archive]` el cwd llega en argv[1]; con `node scan.js <cwd> [--archive]`, en argv[2].
const evaluated = process.execArgv.some((a) => a === '-e' || a === '--eval' || a.startsWith('--eval='));
const isMain =
  evaluated ||
  (() => {
    try {
      return !!process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
    } catch {
      return false;
    }
  })();

if (isMain) {
  let out;
  try {
    const args = evaluated ? process.argv.slice(1) : process.argv.slice(2);
    const archive = args.includes('--archive');
    const start = args.find((a) => a !== '--archive') || process.cwd();
    out = archive ? scanArchive(start) : scan(start);
  } catch (e) {
    out = { error: String(e && e.message ? e.message : e) };
  }
  process.stdout.write(JSON.stringify(out));
}
