// Selección del change activo y orden del panorama. Puro: válido en Node y en el runtime de mods.

/** Estado de avance de un change. */
export function changeStatus(change) {
  if (!change.total) return 'no-tasks';
  if (change.done === change.total) return 'complete';
  if (change.done === 0) return 'not-started';
  return 'in-progress';
}

/**
 * Change activo: el fijado si sigue existiendo; si no, el más reciente con tareas
 * pendientes; si no hay, el más reciente.
 */
export function pickActive(changes, pinned) {
  if (!changes || !changes.length) return null;
  if (pinned) {
    const p = changes.find((c) => c.name === pinned);
    if (p) return p;
  }
  const byRecent = [...changes].sort((a, b) => b.mtime - a.mtime);
  return byRecent.find((c) => c.total > 0 && c.done < c.total) ?? byRecent[0];
}

const STATUS_ORDER = { 'in-progress': 0, 'not-started': 1, complete: 2, 'no-tasks': 3 };

/** Orden de la vista Panorama: en curso, no iniciados, completados, sin tareas; luego mtime desc. */
export function sortForOverview(changes) {
  return [...(changes ?? [])].sort(
    (a, b) =>
      STATUS_ORDER[changeStatus(a)] - STATUS_ORDER[changeStatus(b)] ||
      b.mtime - a.mtime ||
      a.name.localeCompare(b.name),
  );
}

/** El change tiene tareas y alguna sigue pendiente. */
export function hasPendingTasks(change) {
  return Boolean(change && change.total > 0 && change.done < change.total);
}

/** El change tiene carpeta `specs/` (delta specs que `openspec archive` sincronizaría). */
export function hasDeltaSpecs(change) {
  return Boolean(change?.artifacts?.specs);
}

/** Nombres de capacidad de las delta specs del change (`[]` si no tiene ninguna). */
export function deltaSpecNames(change) {
  const specs = change?.artifacts?.specs;
  return Array.isArray(specs) ? specs : [];
}

/** Hace falta confirmar antes de archivar: hay tareas pendientes o specs por sincronizar. */
export function needsArchiveConfirmation(change) {
  return hasPendingTasks(change) || hasDeltaSpecs(change);
}

/** Mensaje de confirmación con la cantidad de tareas pendientes. */
export function pendingTasksMessage(change) {
  const pending = Math.max((change?.total ?? 0) - (change?.done ?? 0), 0);
  return `${pending} tarea${pending === 1 ? '' : 's'} pendiente${pending === 1 ? '' : 's'}`;
}

/** Mensaje completo de confirmación: tareas pendientes y/o aviso de sincronización de specs. */
export function archiveConfirmationMessage(change) {
  const parts = [];
  if (hasPendingTasks(change)) parts.push(`¿Archivar con ${pendingTasksMessage(change)}?`);
  if (hasDeltaSpecs(change)) parts.push('Archivar sincronizará sus specs automáticamente.');
  return parts.join(' ') || '¿Archivar este change?';
}

/** Totales agregados de una lista de changes. */
export function totals(changes) {
  let done = 0;
  let total = 0;
  for (const c of changes ?? []) {
    done += c.done;
    total += c.total;
  }
  return { done, total };
}

const PARSE_IMPORT_RE = /^import\s*\{[^}]*\}\s*from\s*['"]\.\/parse\.mjs['"];?[ \t]*$/m;

/**
 * Script autocontenido para `node --input-type=module -e` (spaces remotos): el contenido de
 * parse.mjs, sin sus `export`, en lugar del import del escáner.
 */
export function bundleScanner(scan, parse) {
  if (!PARSE_IMPORT_RE.test(scan)) throw new Error("scan.mjs no importa ./parse.mjs como se esperaba");
  const inlined = String(parse).replace(/^export\s+/gm, "");
  return scan.replace(PARSE_IMPORT_RE, () => `// --- parse.mjs ---\n${inlined}\n// --- fin parse.mjs ---`);
}
