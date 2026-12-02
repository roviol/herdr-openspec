// OpenSpec Tracker: panel de herdr-app que sigue los changes de OpenSpec del pane/space enfocado.
// Vista "Activo" (tareas del change activo) y vista "Panorama" (avance de todos los changes).
import { View, div } from "gpui-kit";
import { v_flex, h_flex, ScrollHandle, InputState, Input } from "gpui-base";
import { spaces, panes, focused, exec, readTextFile, watchFolder, theme, props, appHome, checking, window, run, knownAgents } from "herdr";
import { pickActive, sortForOverview, changeStatus, totals, bundleScanner, needsArchiveConfirmation, archiveConfirmationMessage, hasDeltaSpecs, deltaSpecNames } from "./model.js";

const MOD = "openspec-tracker";
const REMOTE_POLL_MS = 5000;
const DEBOUNCE_MS = 150;

// Basada en los mods shipped `files` y `changes`. Diferencia: si el foco está en un pane de mod
// (este mismo panel, por ejemplo), sin cwd propio, se sigue a un terminal de la misma pestaña o
// se conserva la ubicación anterior, en lugar de saltar a la carpeta del space.
function location(prev) {
  const space = spaces().find((s) => s.active), f = focused();
  const all = panes();
  const pane = f?.pane ? all.find((p) => p.pane === f.pane) : null;
  const on = f?.pane === null ? (f.terminal?.includes("/") ? f.terminal.split("/")[0] : null) : space?.machine ?? null;
  if (pane?.cwd) return { cwd: pane.cwd, on };
  if (pane && !pane.terminal) {
    const sibling = all.find((p) => p.tab === pane.tab && p.terminal && p.cwd);
    if (sibling) return { cwd: sibling.cwd, on };
    if (prev?.cwd) return prev;
  }
  return { cwd: f?.cwd || space?.folder || null, on };
}

const basename = (p) => String(p ?? "").split(/[\\/]/).filter(Boolean).pop() ?? "";
const pct = (d, t) => (t > 0 ? Math.round((d / t) * 100) : 0);

const STATUS = {
  "in-progress": { label: "en curso", color: "working" },
  "not-started": { label: "sin iniciar", color: "dim" },
  complete: { label: "listo para archivar", color: "done" },
  "no-tasks": { label: "sin tareas", color: "blocked" },
};

function readPins() {
  try {
    const v = JSON.parse(localStorage.getItem("pins") ?? "{}");
    return v && typeof v === "object" && !Array.isArray(v) ? v : {};
  } catch {
    return {};
  }
}

export default class OpenSpecTracker extends View {
  init(_props, cx) {
    const p = props() ?? {};
    this.view = p.view === "overview" || p.view === "active" || p.view === "archived" ? p.view : p.overlay ? "overview" : "active";
    this.data = null; // último resultado del escáner
    this.error = null;
    this.loading = false;
    this.locKey = null;
    this.loc = null;
    this.gen = 0;
    this.watch = null; // { dir, pending }
    this.shownName = null; // change navegado en Activo (null = activo)
    this.scrollTo = true; // desplazar hasta la siguiente pendiente en el próximo render
    this.scroll = ScrollHandle.new();
    this.pins = readPins();
    this.scanSource = null;
    this.busy = {}; // name -> "archiving" mientras corre una acción sobre ese change
    this.confirmArchive = null; // name a la espera de confirmación para archivar
    this.actionError = null; // { name, message } del último Archivar/Sincronizar/Aplicar/Actualizar fallido
    this.updatePrompt = null; // name del change con el campo de "Actualizar" abierto
    this.updateText = ""; // texto tecleado en ese campo
    this.updateInput = InputState.new({ placeholder: "qué tarea, punto o spec ajustar (opcional)" });
    this.updateInput.on("change", (_e, cx) => { this.updateText = this.updateInput.value(); cx.notify(); });
    this.updateInput.on("submit", (_e, cx) => this.confirmUpdate(cx));
    this.contextOpen = false; // visor de contexto (proposal/design/specs) expandido en Activo
    this.contextArtifact = null; // "proposal" | "design" | <nombre de capacidad de delta spec>
    this.contextCache = {}; // `${change}:${artifact}` -> texto leído, o null mientras carga
    this.contextScroll = ScrollHandle.new();
    this.archivedData = null; // último resultado del escáner de archivados (carga perezosa)
    this.archivedLoading = false;
    this.archivedError = null;
    this.archivedGen = 0;
    this.archiveScanSource = null;
    this.archivedShownName = null; // change archivado abierto en detalle
    this.archivedScroll = ScrollHandle.new();
    if (checking()) return;
    cx.timer.every(REMOTE_POLL_MS, (cx) => {
      if (this.loc?.on && window()?.visible !== false) this.refresh(cx);
    });
    this.refresh(cx);
  }

  // ---------- datos ----------

  refresh(cx) {
    if (checking()) return;
    const loc = location(this.loc), key = JSON.stringify(loc);
    if (key !== this.locKey) {
      this.locKey = key;
      this.loc = loc;
      this.data = null;
      this.error = null;
      this.shownName = null;
      this.scrollTo = true;
      this.stopWatch();
    }
    if (!loc.cwd) return;
    const gen = ++this.gen;
    this.loading = true;
    cx.spawn(async (cx) => {
      let result, error = null;
      try {
        result = await this.runScan(loc);
      } catch (e) {
        error = String(e?.message ?? e);
      }
      if (gen !== this.gen) return; // respuesta obsoleta
      this.loading = false;
      if (error || result?.error) {
        this.error = error || result.error;
      } else {
        this.error = null;
        this.data = result;
        if (result.root && !loc.on) this.startWatch(result.root + result.sep + "openspec", cx);
      }
      cx.notify();
    });
  }

  async runScan(loc) {
    const dir = `${appHome()}/mods/${MOD}`;
    let r;
    if (!loc.on) {
      r = await exec("node", [`${dir}/scan.mjs`, loc.cwd], { timeout: 15000 });
    } else {
      // Remoto: el script viaja con -e, así que se arma autocontenido (scan.mjs + parse.mjs).
      if (!this.scanSource) {
        const [scan, parse] = await Promise.all([readTextFile(`${dir}/scan.mjs`), readTextFile(`${dir}/parse.mjs`)]);
        if (!scan || !parse) throw new Error(`No se pudo leer scan.mjs o parse.mjs en ${dir}`);
        this.scanSource = bundleScanner(scan, parse);
      }
      r = await exec("node", ["--input-type=module", "-e", this.scanSource, loc.cwd], { on: loc.on, timeout: 20000 });
    }
    if (r.code !== 0) throw new Error((r.stderr || r.stdout || `node terminó con código ${r.code}`).trim().slice(0, 400));
    return JSON.parse(r.stdout);
  }

  startWatch(dir, cx) {
    if (this.watch?.dir === dir) return;
    this.stopWatch();
    const watch = { dir, pending: null };
    this.watch = watch;
    cx.spawn(async (cx) => {
      try {
        while (this.watch === watch) {
          watch.pending = watchFolder(dir);
          const paths = await watch.pending;
          if (this.watch !== watch) return;
          if (!paths.length) continue; // reclamado o cancelado: volver a observar
          await cx.sleep(DEBOUNCE_MS); // agrupar ráfagas de eventos
          if (this.watch !== watch) return;
          this.refresh(cx);
        }
      } catch {
        if (this.watch === watch) this.watch = null; // sin observador: queda el refresco manual
      }
    });
  }

  stopWatch() {
    this.watch?.pending?.cancel?.();
    this.watch = null;
  }

  async close() {
    this.gen++;
    this.archivedGen++;
    this.stopWatch();
  }

  // ---------- estado derivado ----------

  pinKey() {
    return `${this.loc?.on ?? ""}|${this.data?.root ?? ""}`;
  }

  get pinned() {
    const name = this.pins[this.pinKey()] ?? null;
    return name && this.data?.changes?.some((c) => c.name === name) ? name : null;
  }

  setPin(name) {
    const k = this.pinKey();
    if (name) this.pins[k] = name;
    else delete this.pins[k];
    localStorage.setItem("pins", JSON.stringify(this.pins));
  }

  get changes() {
    return this.data?.changes ?? [];
  }

  get active() {
    return pickActive(this.changes, this.pinned);
  }

  get shown() {
    return (this.shownName && this.changes.find((c) => c.name === this.shownName)) || this.active;
  }

  show(name, cx) {
    this.shownName = name;
    this.scrollTo = true;
    this.view = "active";
    this.contextOpen = false;
    this.contextArtifact = null;
    cx.notify();
  }

  cycle(dir, cx) {
    const list = this.changes;
    if (!list.length) return;
    const i = list.findIndex((c) => c.name === this.shown?.name);
    this.show(list[(i + dir + list.length) % list.length].name, cx);
  }

  togglePin(cx) {
    const name = this.shown?.name;
    if (!name) return;
    if (this.pinned === name) {
      this.setPin(null);
      this.shownName = null;
    } else {
      this.setPin(name);
      this.shownName = name;
    }
    this.scrollTo = true;
    cx.notify();
  }

  // ---------- acciones: archivar y sincronizar ----------

  // Pide confirmación si hace falta; si no, archiva directamente.
  archiveClick(name, cx) {
    if (this.busy[name]) return;
    const change = this.changes.find((c) => c.name === name);
    if (change && needsArchiveConfirmation(change)) {
      this.confirmArchive = name;
      cx.notify();
      return;
    }
    this.runArchive(name, cx);
  }

  confirmArchiveYes(cx) {
    const name = this.confirmArchive;
    this.confirmArchive = null;
    if (name) this.runArchive(name, cx);
    else cx.notify();
  }

  confirmArchiveNo(cx) {
    this.confirmArchive = null;
    cx.notify();
  }

  // Desde la confirmación: en vez de archivar, cancela y abre el agente de sincronización
  // (la misma pregunta que /opsx:archive hace por consola, sin que el usuario tenga que
  // acordarse de pulsar "Sincronizar" por su cuenta antes de "Archivar").
  confirmArchiveSyncFirst(cx) {
    const name = this.confirmArchive;
    this.confirmArchive = null;
    if (name) this.requestSync(name, cx);
    else cx.notify();
  }

  runArchive(name, cx) {
    if (this.busy[name]) return;
    this.busy = { ...this.busy, [name]: "archiving" };
    if (this.actionError?.name === name) this.actionError = null;
    cx.notify();
    const loc = this.loc;
    cx.spawn(async (cx) => {
      let message = null;
      try {
        const r = await exec("openspec", ["archive", name, "--yes", "--json"], { cwd: loc?.cwd, on: loc?.on, timeout: 30000 });
        if (r.code !== 0) message = (r.stderr || r.stdout || `openspec terminó con código ${r.code}`).trim().slice(0, 400);
      } catch (e) {
        message = String(e?.message ?? e);
      }
      const { [name]: _drop, ...rest } = this.busy;
      this.busy = rest;
      if (message) {
        this.actionError = { name, message };
      } else {
        this.actionError = null;
        if (this.shownName === name) this.shownName = null;
        this.refresh(cx);
      }
      cx.notify();
    });
  }

  // Resuelve qué agente instalado usar (igual que el mod "new-menu") y abre una pestaña nueva
  // con esa tarea como primer mensaje ("task" en tab.new es el argv del agente; sin argv no
  // llega a nadie). Usado por Sincronizar, Aplicar y Actualizar: el mod nunca edita artefactos
  // ni specs por sí mismo, siempre delega en una pestaña de agente nueva.
  openAgentTab(name, task, slashLabel, cx) {
    const loc = this.loc;
    if (!loc?.cwd) return;
    if (this.actionError?.name === name) this.actionError = null;
    cx.spawn(async (cx) => {
      let agent, error = null;
      try {
        const agents = await knownAgents({ on: loc.on });
        agent = agents.find((a) => a.installed);
        if (!agent) error = `No hay un agente instalado para abrir ${slashLabel}.`;
      } catch (e) {
        error = String(e?.message ?? e);
      }
      if (error) {
        this.actionError = { name, message: error };
      } else {
        run("tab.new", { name: agent.name, folder: loc.cwd, argv: agent.run, task, focus: true });
      }
      cx.notify();
    });
  }

  // Abre una pestaña de agente con la tarea de sincronizar: el mod nunca escribe specs.
  requestSync(name, cx) {
    this.openAgentTab(name, `/opsx:sync ${name}`, "/opsx:sync", cx);
  }

  // Abre una pestaña de agente con la tarea de retomar la implementación: el mod nunca
  // implementa tareas por sí mismo.
  requestApply(name, cx) {
    this.openAgentTab(name, `/opsx:apply ${name}`, "/opsx:apply", cx);
  }

  // ---------- acción: actualizar (ajustar un punto puntual del plan) ----------

  updateClick(name, cx) {
    this.updatePrompt = name;
    this.updateText = "";
    this.updateInput.set_value("");
    cx.timer.after(50, () => this.updateInput.focus());
    cx.notify();
  }

  cancelUpdate(cx) {
    this.updatePrompt = null;
    this.updateText = "";
    this.updateInput.set_value("");
    cx.notify();
  }

  confirmUpdate(cx) {
    const name = this.updatePrompt;
    if (!name) return;
    this.updatePrompt = null;
    const text = this.updateText.trim();
    this.updateText = "";
    const task = text ? `/opsx:update ${name} ${text}` : `/opsx:update ${name}`;
    this.openAgentTab(name, task, "/opsx:update", cx);
  }

  // ---------- visor de contexto (proposal/design/specs), bajo demanda ----------

  // Artefactos de contexto disponibles para un change, en el orden en que se muestran.
  contextArtifacts(c) {
    const list = [];
    if (c?.artifacts?.proposal) list.push({ id: "proposal", label: "Proposal" });
    if (c?.artifacts?.design) list.push({ id: "design", label: "Design" });
    for (const name of deltaSpecNames(c)) list.push({ id: `spec:${name}`, label: name });
    return list;
  }

  contextPath(c, artifactId) {
    const root = this.data?.root;
    if (!root || !c) return null;
    const sep = this.data.sep || "/";
    const base = `${root}${sep}openspec${sep}changes${sep}${c.name}`;
    if (artifactId === "proposal") return `${base}${sep}proposal.md`;
    if (artifactId === "design") return `${base}${sep}design.md`;
    if (artifactId?.startsWith("spec:")) return `${base}${sep}specs${sep}${artifactId.slice(5)}${sep}spec.md`;
    return null;
  }

  toggleContext(cx) {
    this.contextOpen = !this.contextOpen;
    if (this.contextOpen && !this.contextArtifact) {
      const first = this.contextArtifacts(this.shown)[0];
      if (first) this.selectContext(first.id, cx);
    }
    cx.notify();
  }

  // Lee bajo demanda el artefacto elegido y lo cachea por change+artefacto, así cambiar de
  // artefacto no vuelve a leer el anterior ni, al volver a él, lo relee.
  selectContext(artifactId, cx) {
    this.contextArtifact = artifactId;
    const c = this.shown;
    const key = `${c.name}:${artifactId}`;
    if (!(key in this.contextCache)) {
      this.contextCache = { ...this.contextCache, [key]: null }; // null: cargando
      const path = this.contextPath(c, artifactId);
      const on = this.loc?.on;
      cx.spawn(async (cx) => {
        let text = null;
        try {
          text = path ? await readTextFile(path, { on }) : null;
        } catch {
          text = null;
        }
        this.contextCache = { ...this.contextCache, [key]: text ?? "(no se pudo leer este archivo)" };
        cx.notify();
      });
    }
    cx.notify();
  }

  // Control para expandir/colapsar el visor; si el change no tiene ningún artefacto de
  // contexto, muestra un aviso en vez de un control inactivo.
  contextToggleBar(t, c) {
    const arts = this.contextArtifacts(c);
    if (!arts.length) return div().flex_none().px(10).py(6).text_size(11).text_color(t.dim).child("Sin proposal, design ni specs para este change.");
    return div().id("ost-context-toggle").flex_none().px(10).py(6).text_size(11).cursor_pointer()
      .text_color(this.contextOpen ? t.accent : t.dim).hover((s) => s.bg(t.hover))
      .on_click((_e, cx) => this.toggleContext(cx))
      .child(this.contextOpen ? "▾ Ocultar contexto (proposal/design/specs)" : "▸ Ver contexto (proposal/design/specs)");
  }

  // Capa secundaria de solo lectura: no reduce el espacio de la lista de tareas (vive a un
  // lado, con su propio scroll), y solo se arma cuando contextOpen es verdadero.
  contextPanel(t, c) {
    const arts = this.contextArtifacts(c);
    const text = this.contextCache[`${c.name}:${this.contextArtifact}`];
    const lines = typeof text === "string" ? text.replace(/\n$/, "").split("\n").slice(0, 5000) : [];
    return v_flex().id("ost-context-panel").w(340).flex_none().min_h(0).border_l(1).border_color(t.border)
      .child(h_flex().flex_none().px(8).py(6).gap(4).flex_wrap().children(arts.map((a) =>
        div().id(`ost-context-art-${a.id.replace(/[^a-z0-9]/gi, "-")}`).h(20).px(6).flex().items_center().rounded(5).cursor_pointer().text_size(11)
          .when(this.contextArtifact === a.id, (e) => e.bg(t.selected).text_color(t.foreground))
          .when(this.contextArtifact !== a.id, (e) => e.text_color(t.dim).hover((s) => s.bg(t.hover)))
          .on_click((_e, cx) => this.selectContext(a.id, cx))
          .child(a.label))))
      .child(div().h(1).flex_none().bg(t.border))
      .child(div().flex_1().min_h(0).relative()
        .child(v_flex().id("ost-context-text").absolute().inset_0().overflow_y_scroll().track_scroll(this.contextScroll).p(10)
          .children(text === null
            ? [div().text_size(11.5).text_color(t.dim).child("Leyendo…")]
            : lines.map((l) => div().text_size(11.5).text_color(t.muted).child(l || " ")))));
  }

  // ---------- vista Archivados (carga perezosa, separada del escaneo activo) ----------

  refreshArchived(cx) {
    if (checking() || !this.loc?.cwd) return;
    const gen = ++this.archivedGen;
    this.archivedLoading = true;
    const loc = this.loc;
    cx.spawn(async (cx) => {
      let result, error = null;
      try {
        result = await this.runArchiveScan(loc);
      } catch (e) {
        error = String(e?.message ?? e);
      }
      if (gen !== this.archivedGen) return; // respuesta obsoleta
      this.archivedLoading = false;
      if (error || result?.error) {
        this.archivedError = error || result.error;
      } else {
        this.archivedError = null;
        this.archivedData = result;
      }
      cx.notify();
    });
  }

  async runArchiveScan(loc) {
    const dir = `${appHome()}/mods/${MOD}`;
    let r;
    if (!loc.on) {
      r = await exec("node", [`${dir}/scan.mjs`, loc.cwd, "--archive"], { timeout: 15000 });
    } else {
      if (!this.archiveScanSource) {
        const [scan, parse] = await Promise.all([readTextFile(`${dir}/scan.mjs`), readTextFile(`${dir}/parse.mjs`)]);
        if (!scan || !parse) throw new Error(`No se pudo leer scan.mjs o parse.mjs en ${dir}`);
        this.archiveScanSource = bundleScanner(scan, parse);
      }
      r = await exec("node", ["--input-type=module", "-e", this.archiveScanSource, loc.cwd, "--archive"], { on: loc.on, timeout: 20000 });
    }
    if (r.code !== 0) throw new Error((r.stderr || r.stdout || `node terminó con código ${r.code}`).trim().slice(0, 400));
    return JSON.parse(r.stdout);
  }

  get archivedChanges() {
    return this.archivedData?.changes ?? [];
  }

  openView(id, cx) {
    this.view = id;
    this.scrollTo = true;
    if (id === "archived" && !this.archivedData && !this.archivedLoading) this.refreshArchived(cx);
    cx.notify();
  }

  showArchived(name, cx) {
    this.archivedShownName = name;
    cx.notify();
  }

  // ---------- UI ----------

  render(cx) {
    if (!checking() && JSON.stringify(location(this.loc)) !== this.locKey) this.refresh(cx);
    const t = theme();
    return v_flex().id("ost-root").size_full().min_h(0).overflow_hidden().bg(t.background).text_color(t.foreground).text_size(13)
      .child(this.header(t))
      .child(this.body(t));
  }

  header(t) {
    const tab = (id, label) => {
      const on = this.view === id;
      return div().id(`ost-tab-${id}`).h(24).px(9).flex().items_center().rounded(6).cursor_pointer().text_size(12)
        .when(on, (e) => e.bg(t.selected).text_color(t.foreground).font_semibold())
        .when(!on, (e) => e.text_color(t.muted).hover((s) => s.bg(t.hover)))
        .on_click((_e, cx) => this.openView(id, cx))
        .child(label);
    };
    const project = this.data?.root ? basename(this.data.root) : this.loc?.cwd ? basename(this.loc.cwd) : "—";
    return h_flex().h(42).flex_none().px(12).gap(6).items_center().border_b(1).border_color(t.border)
      .child(div().font_semibold().flex_none().child("OpenSpec"))
      .child(div().min_w(0).truncate().text_size(11).text_color(t.dim).child(project + (this.loc?.on ? ` · ${this.loc.on}` : "")))
      .child(div().flex_1())
      .child(tab("active", "Activo"))
      .child(tab("overview", "Panorama"))
      .child(tab("archived", "Archivados"))
      .child(div().id("ost-refresh").w(24).h(24).flex().flex_none().items_center().justify_center().rounded(6).cursor_pointer()
        .text_color((this.view === "archived" ? this.archivedLoading : this.loading) ? t.accent : t.muted).hover((s) => s.bg(t.hover)).tooltip("Refrescar")
        .on_click((_e, cx) => (this.view === "archived" ? this.refreshArchived(cx) : this.refresh(cx)))
        .child("⟳"));
  }

  notice(t, title, detail, color) {
    return v_flex().flex_1().p(16).gap(6)
      .child(div().font_semibold().text_color(t[color] ?? t.foreground).child(title))
      .when(Boolean(detail), (e) => e.child(div().text_size(12).text_color(t.muted).child(detail)));
  }

  body(t) {
    if (checking()) return this.notice(t, "OpenSpec Tracker", "Vista previa de check.", "muted");
    if (!this.loc?.cwd) return this.notice(t, "Sin carpeta", "Enfoca un terminal o un space con carpeta.", "muted");
    if (this.view === "archived") return this.archivedBody(t);
    if (this.error && !this.data) return this.notice(t, "No se pudo leer el proyecto", this.error, "blocked");
    if (!this.data) return this.notice(t, "Leyendo proyecto…", this.loc.cwd, "muted");
    if (!this.data.root) return this.notice(t, "No se encontró un proyecto OpenSpec", `Ni ${this.data.tried} ni sus carpetas superiores contienen openspec/.`, "muted");
    if (!this.changes.length) return this.notice(t, "No hay changes pendientes", "openspec/changes/ no tiene changes fuera de archive/.", "muted");
    return this.view === "overview" ? this.overview(t) : this.activeView(t);
  }

  archivedBody(t) {
    if (this.archivedError && !this.archivedData) return this.notice(t, "No se pudo leer los archivados", this.archivedError, "blocked");
    if (!this.archivedData) return this.notice(t, "Leyendo archivados…", this.loc.cwd, "muted");
    if (!this.archivedData.root) return this.notice(t, "No se encontró un proyecto OpenSpec", `Ni ${this.archivedData.tried} ni sus carpetas superiores contienen openspec/.`, "muted");
    if (!this.archivedChanges.length) return this.notice(t, "No hay changes archivados", "openspec/changes/archive/ no existe o está vacía.", "muted");
    const shown = this.archivedShownName && this.archivedChanges.find((c) => c.name === this.archivedShownName);
    return shown ? this.archivedDetail(t, shown) : this.archivedList(t);
  }

  bar(t, done, total, height = 6) {
    const color = total > 0 && done === total ? t.done : t.accent;
    return div().h(height).w_full().flex_none().rounded(height / 2).overflow_hidden().bg(t.raised).relative()
      .when(total > 0 && done > 0, (e) => e.child(div().absolute().top(0).left(0).h_full().w(`${(done / total) * 100}%`).rounded(height / 2).bg(color)));
  }

  // Lista desplazable que ocupa el resto del panel.
  scrollArea(id, rows, scroll = this.scroll) {
    return div().flex_1().min_h(0).relative()
      .child(v_flex().id(id).absolute().inset_0().overflow_y_scroll().track_scroll(scroll).px(8).pb(10).children(rows));
  }

  // Controles de Archivar/Sincronizar para un change, más la confirmación inline y el error de
  // la última acción fallida sobre ese mismo change. Usado en Panorama y en el header de Activo.
  actionRow(t, c, { stop } = {}) {
    const busy = this.busy[c.name];
    const btn = (id, label, color, tooltip, onClick) =>
      div().id(id).h(20).px(6).flex().flex_none().items_center().justify_center().rounded(5).text_size(11)
        .cursor_pointer().text_color(busy ? t.dim : color).tooltip(tooltip)
        .when(!busy, (e) => e.hover((s) => s.bg(t.hover)))
        .on_click((e, cx) => { if (stop) cx.stop_propagation(); if (!busy) onClick(cx); })
        .child(busy ? "…" : label);

    if (this.confirmArchive === c.name) {
      const row = h_flex().gap(6).items_center()
        .child(btn(`ost-confirm-yes-${c.name}`, "Confirmar", t.blocked, "Archivar de todas formas", (cx) => this.confirmArchiveYes(cx)));
      if (hasDeltaSpecs(c)) {
        row.child(btn(`ost-confirm-sync-${c.name}`, "Sincronizar primero", t.accent, "Cancelar el archivado y abrir un agente con /opsx:sync", (cx) => this.confirmArchiveSyncFirst(cx)));
      }
      row.child(btn(`ost-confirm-no-${c.name}`, "Cancelar", t.dim, "No archivar", (cx) => this.confirmArchiveNo(cx)));
      return v_flex().id(`ost-confirm-${c.name}`).flex_none().gap(4).text_size(11)
        .child(div().text_color(t.blocked).child(archiveConfirmationMessage(c)))
        .child(row);
    }
    const row = h_flex().id(`ost-actions-${c.name}`).flex_none().gap(4).items_center()
      .child(btn(`ost-apply-${c.name}`, "Aplicar", t.accent, "Abrir un agente con /opsx:apply para retomar la implementación", (cx) => this.requestApply(c.name, cx)))
      .child(btn(`ost-archive-${c.name}`, "Archivar", t.foreground, "Archivar este change (openspec archive)", (cx) => this.archiveClick(c.name, cx)))
      .child(btn(`ost-sync-${c.name}`, "Sincronizar", t.foreground, "Abrir un agente con /opsx:sync para fusionar las specs", (cx) => this.requestSync(c.name, cx)));
    if (this.actionError?.name === c.name) {
      return v_flex().gap(2)
        .child(row)
        .child(div().text_size(11).text_color(t.blocked).truncate().child(this.actionError.message));
    }
    return row;
  }

  // Botón "Actualizar" o, si está abierto, su campo de texto con Confirmar/Cancelar. Solo en
  // la vista Activo (no en las filas de Panorama): es una acción sobre el change mostrado.
  updateRow(t, c) {
    if (this.updatePrompt !== c.name) {
      return div().id(`ost-update-open-${c.name}`).h(20).px(6).flex().flex_none().items_center().justify_center().rounded(5).text_size(11)
        .cursor_pointer().text_color(t.foreground).tooltip("Abrir un agente con /opsx:update para ajustar un punto puntual")
        .hover((s) => s.bg(t.hover)).on_click((_e, cx) => this.updateClick(c.name, cx)).child("Actualizar");
    }
    return h_flex().id(`ost-update-${c.name}`).flex_none().gap(6).items_center()
      .child(Input.new(this.updateInput).flex_1().h(24).px(8).items_center().rounded(5).border_1().border_color(t.accent).bg(t.background).text_size(12))
      .child(div().id(`ost-update-ok-${c.name}`).h(22).px(8).flex().flex_none().items_center().justify_center().rounded(5).cursor_pointer().text_size(11)
        .text_color(t.accent).hover((s) => s.bg(t.hover)).on_click((_e, cx) => this.confirmUpdate(cx)).child("Confirmar"))
      .child(div().id(`ost-update-cancel-${c.name}`).h(22).px(8).flex().flex_none().items_center().justify_center().rounded(5).cursor_pointer().text_size(11)
        .text_color(t.dim).hover((s) => s.bg(t.hover)).on_click((_e, cx) => this.cancelUpdate(cx)).child("Cancelar"));
  }

  activeView(t) {
    const c = this.shown;
    const pinned = this.pinned === c.name;
    const auto = !pinned && this.active?.name === c.name;
    const idx = this.changes.findIndex((x) => x.name === c.name);
    const navBtn = (id, label, dir) => div().id(id).w(22).h(22).flex().flex_none().items_center().justify_center().rounded(5).cursor_pointer()
      .text_color(t.muted).hover((s) => s.bg(t.hover)).on_click((_e, cx) => this.cycle(dir, cx)).child(label);

    const head = v_flex().flex_none().px(12).pt(10).pb(8).gap(6)
      .child(h_flex().gap(4).items_center()
        .child(navBtn("ost-prev", "‹", -1))
        .child(div().flex_1().min_w(0).truncate().font_semibold().child(c.name))
        .child(div().flex_none().text_size(11).text_color(t.dim).child(`${idx + 1}/${this.changes.length}`))
        .child(navBtn("ost-next", "›", 1))
        .child(div().id("ost-pin").h(22).px(7).flex().flex_none().items_center().rounded(5).cursor_pointer().text_size(11)
          .when(pinned, (e) => e.bg(t.accent + "22").text_color(t.accent))
          .when(!pinned, (e) => e.text_color(t.dim).hover((s) => s.bg(t.hover)))
          .tooltip(pinned ? "Liberar: volver a la selección automática" : "Fijar este change como activo")
          .on_click((_e, cx) => this.togglePin(cx))
          .child(pinned ? "◆ fijado" : auto ? "◇ auto" : "◇ vista")))
      .child(h_flex().gap(6).items_center()
        .child(this.actionRow(t, c))
        .child(this.updateRow(t, c)));

    if (!c.total) {
      const arts = Object.entries(c.artifacts ?? {});
      const body = v_flex().flex_1().min_h(0)
        .child(v_flex().flex_1().min_h(0).px(12).gap(8)
          .child(div().text_color(t.blocked).child("Este change aún no tiene tareas (tasks.md)."))
          .child(h_flex().gap(10).flex_wrap().children(arts.map(([k, v]) =>
            div().text_size(12).text_color(v ? t.done : t.dim).child(`${v ? "✓" : "○"} ${k}`)))))
        .child(this.contextToggleBar(t, c));
      return v_flex().flex_1().min_h(0)
        .child(head)
        .child(h_flex().flex_1().min_h(0)
          .child(body)
          .when(this.contextOpen, (e) => e.child(this.contextPanel(t, c))));
    }

    head.child(h_flex().gap(10).items_center()
      .child(div().flex_1().child(this.bar(t, c.done, c.total)))
      .child(div().flex_none().text_size(12).font_semibold().child(`${c.done}/${c.total}`))
      .child(div().flex_none().w(36).text_size(12).text_color(t.muted).child(`${pct(c.done, c.total)}%`)));
    if (c.done === c.total) head.child(div().text_size(12).text_color(t.done).child("✓ Todas las tareas completadas: listo para archivar"));

    const rows = [];
    let next = null, nextRow = -1;
    for (const s of c.sections) for (const task of s.tasks) if (!next && !task.done) next = task;
    c.sections.forEach((s, si) => {
      const complete = s.done === s.total;
      rows.push(h_flex().id(`ost-sec-${si}`).flex_none().pt(si ? 12 : 4).pb(4).px(4).gap(8).items_center()
        .child(div().flex_1().min_w(0).truncate().text_size(12).font_semibold().text_color(complete ? t.done : t.foreground).child(s.title || "(sin sección)"))
        .child(div().flex_none().text_size(11).text_color(t.dim).child(`${s.done}/${s.total}`)));
      s.tasks.forEach((task, ti) => {
        const isNext = task === next;
        if (isNext) nextRow = rows.length;
        rows.push(h_flex().id(`ost-t-${si}-${ti}`).flex_none().py(3).pr(4).pl(8 + Math.min(task.indent, 8) * 6).gap(8).items_start().rounded(6)
          .when(isNext, (e) => e.bg(t.accent + "18"))
          .child(div().flex_none().w(14).text_size(12)
            .text_color(task.done ? t.done : isNext ? t.accent : t.dim)
            .child(task.done ? "✓" : isNext ? "▶" : "○"))
          .child(div().flex_1().min_w(0).text_size(12)
            .when(task.done, (e) => e.text_color(t.muted))
            .when(isNext, (e) => e.font_semibold())
            .child(task.text)));
      });
    });
    if (this.scrollTo) {
      this.scrollTo = false;
      if (nextRow >= 0) this.scroll.scroll_to_item(Math.min(rows.length - 1, nextRow + 2));
    }
    const body = v_flex().flex_1().min_h(0)
      .child(this.scrollArea("ost-tasks", rows))
      .child(this.contextToggleBar(t, c));
    return v_flex().flex_1().min_h(0).child(head).child(div().h(1).flex_none().bg(t.border))
      .child(h_flex().flex_1().min_h(0)
        .child(body)
        .when(this.contextOpen, (e) => e.child(this.contextPanel(t, c))));
  }

  overview(t) {
    const list = sortForOverview(this.changes);
    const sum = totals(list);
    const activeName = this.active?.name;
    const head = v_flex().flex_none().px(12).pt(10).pb(10).gap(6)
      .child(h_flex().gap(8).items_center()
        .child(div().flex_1().font_semibold().child(`${list.length} change${list.length === 1 ? "" : "s"} pendiente${list.length === 1 ? "" : "s"}`))
        .child(div().text_size(12).font_semibold().child(`${sum.done}/${sum.total}`))
        .child(div().w(36).text_size(12).text_color(t.muted).child(`${pct(sum.done, sum.total)}%`)))
      .child(this.bar(t, sum.done, sum.total));

    const rows = list.map((c) => {
      const st = STATUS[changeStatus(c)];
      const isActive = c.name === activeName;
      return v_flex().id(`ost-c-${c.name}`).flex_none().px(8).py(7).gap(5).rounded(7).cursor_pointer()
        .hover((s) => s.bg(t.hover))
        .on_click((_e, cx) => this.show(c.name, cx))
        .child(h_flex().gap(8).items_center()
          .child(div().flex_none().w(8).text_size(10).text_color(t.accent).child(isActive ? "●" : ""))
          .child(div().flex_1().min_w(0).truncate().text_size(12.5).when(isActive, (e) => e.font_semibold()).child(c.name))
          .child(div().flex_none().text_size(11).text_color(t[st.color] ?? t.muted).child(st.label)))
        .child(h_flex().pl(16).gap(10).items_center()
          .child(div().flex_1().child(c.total ? this.bar(t, c.done, c.total, 4) : div().h(4)))
          .child(div().flex_none().w(52).text_size(11).text_color(t.muted).child(c.total ? `${c.done}/${c.total}` : "—"))
          .child(div().flex_none().w(32).text_size(11).text_color(t.muted).child(c.total ? `${pct(c.done, c.total)}%` : "")))
        .child(div().pl(16).child(this.actionRow(t, c, { stop: true })));
    });
    rows.push(div().flex_none().pt(8).px(8).text_size(11).text_color(t.dim).child("● activo · clic para ver sus tareas"));
    return v_flex().flex_1().min_h(0).child(head).child(div().h(1).flex_none().bg(t.border)).child(this.scrollArea("ost-changes", rows));
  }

  // ---------- vista Archivados: lista y detalle, ambos de solo lectura ----------

  archivedList(t) {
    const list = this.archivedChanges;
    const head = v_flex().flex_none().px(12).pt(10).pb(10)
      .child(div().font_semibold().child(`${list.length} change${list.length === 1 ? "" : "s"} archivado${list.length === 1 ? "" : "s"}`));

    const rows = list.map((c) =>
      v_flex().id(`ost-arch-${c.name}`).flex_none().px(8).py(7).gap(5).rounded(7).cursor_pointer()
        .hover((s) => s.bg(t.hover))
        .on_click((_e, cx) => this.showArchived(c.name, cx))
        .child(div().min_w(0).truncate().text_size(12.5).child(c.name))
        .child(h_flex().gap(10).items_center()
          .child(div().flex_1().child(c.total ? this.bar(t, c.done, c.total, 4) : div().h(4)))
          .child(div().flex_none().w(52).text_size(11).text_color(t.muted).child(c.total ? `${c.done}/${c.total}` : "—"))
          .child(div().flex_none().w(32).text_size(11).text_color(t.muted).child(c.total ? `${pct(c.done, c.total)}%` : ""))));
    rows.push(div().flex_none().pt(8).px(8).text_size(11).text_color(t.dim).child("solo lectura · clic para ver sus tareas"));
    return v_flex().flex_1().min_h(0).child(head).child(div().h(1).flex_none().bg(t.border)).child(this.scrollArea("ost-archived", rows, this.archivedScroll));
  }

  archivedDetail(t, c) {
    const head = v_flex().flex_none().px(12).pt(10).pb(8).gap(6)
      .child(h_flex().gap(4).items_center()
        .child(div().id("ost-arch-back").h(22).px(7).flex().flex_none().items_center().rounded(5).cursor_pointer().text_size(11)
          .text_color(t.dim).hover((s) => s.bg(t.hover)).on_click((_e, cx) => this.showArchived(null, cx)).child("‹ Archivados"))
        .child(div().flex_1().min_w(0).truncate().font_semibold().child(c.name)));
    if (c.total) {
      head.child(h_flex().gap(10).items_center()
        .child(div().flex_1().child(this.bar(t, c.done, c.total)))
        .child(div().flex_none().text_size(12).font_semibold().child(`${c.done}/${c.total}`))
        .child(div().flex_none().w(36).text_size(12).text_color(t.muted).child(`${pct(c.done, c.total)}%`)));
    }
    if (!c.total) {
      const arts = Object.entries(c.artifacts ?? {});
      return v_flex().flex_1().min_h(0).child(head)
        .child(h_flex().px(12).gap(10).flex_wrap().children(arts.map(([k, v]) =>
          div().text_size(12).text_color(v ? t.done : t.dim).child(`${v ? "✓" : "○"} ${k}`))));
    }
    const rows = [];
    c.sections.forEach((s, si) => {
      rows.push(h_flex().id(`ost-arch-sec-${si}`).flex_none().pt(si ? 12 : 4).pb(4).px(4).gap(8).items_center()
        .child(div().flex_1().min_w(0).truncate().text_size(12).font_semibold().child(s.title || "(sin sección)"))
        .child(div().flex_none().text_size(11).text_color(t.dim).child(`${s.done}/${s.total}`)));
      s.tasks.forEach((task, ti) => {
        rows.push(h_flex().id(`ost-arch-t-${si}-${ti}`).flex_none().py(3).pr(4).pl(8 + Math.min(task.indent, 8) * 6).gap(8).items_start()
          .child(div().flex_none().w(14).text_size(12).text_color(task.done ? t.done : t.dim).child(task.done ? "✓" : "○"))
          .child(div().flex_1().min_w(0).text_size(12).when(task.done, (e) => e.text_color(t.muted)).child(task.text)));
      });
    });
    return v_flex().flex_1().min_h(0).child(head).child(div().h(1).flex_none().bg(t.border)).child(this.scrollArea("ost-archived-tasks", rows, this.archivedScroll));
  }
}
