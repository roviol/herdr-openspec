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
