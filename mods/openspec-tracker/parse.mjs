// Parseo de tasks.md de OpenSpec. Puro: sin imports, válido en Node y en el runtime de mods.

const TASK_RE = /^\s*[-*+]\s+\[([ xX])\]\s+(.*)$/;
const SECTION_RE = /^##\s+(.*?)\s*#*\s*$/;
const FENCE_RE = /^\s*(```|~~~)/;
const ID_RE = /^(\d+(?:\.\d+)*)\.?\s+(.*)$/;

export function percent(done, total) {
  return total > 0 ? Math.round((done / total) * 100) : 0;
}

/** Parsea tasks.md: checkboxes agrupados por el encabezado `##` previo. */
export function parseTasks(markdown) {
  const sections = [];
  const tasks = [];
  let current = null;
  let fence = null;
  String(markdown ?? '')
    .split(/\r?\n/)
    .forEach((line, idx) => {
      const f = line.match(FENCE_RE);
      if (f) {
        if (!fence) fence = f[1];
        else if (f[1] === fence) fence = null;
        return;
      }
      if (fence) return;
      const s = line.match(SECTION_RE);
      if (s) {
        current = { title: s[1], tasks: [], done: 0, total: 0, percent: 0 };
        sections.push(current);
        return;
      }
      const t = line.match(TASK_RE);
      if (!t) return;
      if (!current) {
        current = { title: '', tasks: [], done: 0, total: 0, percent: 0 };
        sections.push(current);
      }
      const text = t[2].trim();
      const idm = text.match(ID_RE);
      const task = {
        done: t[1] !== ' ',
        text,
        id: idm ? idm[1] : null,
        label: idm ? idm[2] : text,
        indent: line.match(/^\s*/)[0].replace(/\t/g, '  ').length,
        line: idx + 1,
      };
      tasks.push(task);
      current.tasks.push(task);
      current.total += 1;
      if (task.done) current.done += 1;
    });
  const nonEmpty = sections.filter((s) => s.total > 0);
  for (const s of nonEmpty) s.percent = percent(s.done, s.total);
  return { sections: nonEmpty, tasks };
}
