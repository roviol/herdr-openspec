# OpenSpec Tracker

A native side panel for the [OpenSpec](https://github.com/Fission-AI/OpenSpec) workflow. It follows the project of the pane or space you're working in and shows the active change's tasks, live, as agents check them off. A second view gives an overview of how far every pending change has progressed. The UI text is in Spanish.

![OpenSpec Tracker](preview.png)

## What you see

The panel is a mod pane (`pane.split {mod}`) or a dialog (`mod.open`). It is drawn on the theme's `background` with 13px text. From top to bottom:

- **Header**, 42px, with a bottom `border` line. Bold "OpenSpec", the project folder's name in 11px `dim` (plus ` · <machine>` for a remote space), and on the right two pill tabs, "Activo" and "Panorama". The selected tab is `selected` and semibold; the other is `muted`, with a `hover` background. Last comes a 24px "⟳" refresh button, tinted `accent` while a scan runs.
- **Activo view** (the active change):
  - A title row: "‹" and "›" buttons (22px, `muted`), the change name (semibold, truncated), "n/m" (its position among the changes, 11px `dim`), and a pin chip. The chip reads "◇ auto" (chosen automatically), "◇ vista" (you navigated to it) or "◆ fijado" (pinned; shown in `accent` on an `accent` + `22` background).
  - A 6px rounded progress bar: `raised` track, `accent` fill, or `done` when complete. Beside it, "done/total" (12px semibold) and the percentage (`muted`).
  - When every task is done, a line in `done`: "✓ Todas las tareas completadas: listo para archivar".
  - A 1px divider, then a scrolling list. Each `##` section of `tasks.md` gets a semibold 12px title (shown in `done` when the section is complete) and its "done/total" in `dim`. Each task is a row with a 14px mark column: "✓" in `done` with `muted` text, "○" in `dim` when pending, and "▶" in `accent` for the next pending task. That row is semibold, on an `accent` + `18` background. Indented checkboxes are indented 6px per level.
- **Panorama view**: "N changes pendientes" with the total "done/total" and percentage over all changes, plus a 6px bar for the total. Below it, one row per change: an `accent` "●" for the active one, the name (12.5px), a status label, then a 4px mini bar, "done/total" and the percentage. The status labels are "en curso" (`working`), "sin iniciar" (`dim`), "listo para archivar" (`done`) and "sin tareas" (`blocked`). The footer reads "● activo · clic para ver sus tareas" in `dim`.
- **Notices** replace the body when needed: "Sin carpeta", "Leyendo proyecto…", "No se encontró un proyecto OpenSpec" (with the folder it looked in), "No hay changes pendientes", "No se pudo leer el proyecto" (`blocked`, with the error).

## How it behaves

- **Which project:** the cwd of the focused pane, else the focused terminal's cwd, else the active space's folder. If the focused pane is a mod pane (including this panel), it follows a terminal pane in the same tab, or keeps its last location. From there, the scanner walks up to the first folder that contains `openspec/`.
- **Which change is active:** the pinned one, if it still exists. Otherwise the most recently modified change that has unchecked tasks. Otherwise the most recently modified change. Pins are stored per `<machine>|<root>` in the mod's `localStorage["pins"]`. A pin on a change that has been archived is ignored.
- **Clicks:**
  - "Activo" / "Panorama" switch views; "⟳" rescans.
  - "‹" and "›" cycle through the changes (sorted by name).
  - The pin chip pins the shown change, or unpins it (and returns to automatic choice) if it is already pinned.
  - Clicking a Panorama row opens that change in Activo.
- **Scroll:** when a change opens, the list scrolls so the next pending task is visible (`scroll_to_item` on the row two below it).
- **Panorama order:** in progress, then not started, then complete, then without tasks. Within each group, most recently modified first.
- **Live updates:** for a local root, a `watchFolder(<root>/openspec)` loop rescans 150 ms after a change. A remote root is polled every 5 s while `window()?.visible !== false`. A change of focus to another project restarts the watch. Stale scan results are dropped by a generation counter.
- **Initial view:** `props().view` (`"active"` or `"overview"`). Without it, the view is "overview" when opened as an overlay, otherwise "active".
- Agent statuses (working, blocked, done, idle) are not shown. This panel tracks OpenSpec tasks, not agents.
- It never writes anything under `openspec/`.

## Built from

- `mods/openspec-tracker/mod.json`: `"place": "none"`, title "OpenSpec", `overlay: {kind: "dialog", width: 620, height: 460}` (a dialog sizes to its content otherwise, and the scrolling list contributes no height). Two `palette` entries:
  - "OpenSpec: seguimiento del change activo" → `pane.split {direction: "right", mod: "openspec-tracker", props: {view: "active"}}`
  - "OpenSpec: panorama de changes" → `mod.open {name: "openspec-tracker"}`
- `main.js`: the `View`. It uses `spaces()`, `panes()`, `focused()`, `theme()`, `props()`, `appHome()`, `checking()`, `window()`, `exec`, `readTextFile`, `watchFolder`, `localStorage`, `cx.spawn`, `cx.sleep`, `cx.timer.every`, `ScrollHandle` from `gpui-base`, and `track_scroll`. The lists are `v_flex().absolute().inset_0().overflow_y_scroll()` inside a `flex_1().min_h(0).relative()` box. Progress bars are a `relative` track with an `absolute` fill whose width is a percentage string.
- `model.js` (pure): `pickActive`, `sortForOverview`, `changeStatus`, `totals` and `bundleScanner`.
- `scan.mjs` + `parse.mjs`: a Node script that walks up to `openspec/` and lists `openspec/changes/*` (skipping `archive/`). For each change it records the latest mtime, which artifacts exist (proposal, design, specs, tasks) and the parsed `tasks.md`. It prints one JSON object and always exits 0.
  - The parser counts `- [ ]`, `- [x]` and `- [X]` checkboxes (also with `*` or `+`, and indented), groups them under the nearest `##`, and skips fenced code blocks.
  - **Programs it runs:**
    - Local: `exec("node", ["<appHome>/mods/openspec-tracker/scan.mjs", cwd])`.
    - Remote: `exec("node", ["--input-type=module", "-e", bundle, cwd], {on})`. The bundle is `scan.mjs` with `parse.mjs` inlined, built at runtime by `bundleScanner`, so nothing has to be installed on the remote machine.
- No art, no `keys.json`, no network access.

## Watch out

- **It runs a program and reads outside its folder.** It runs `node` through `exec`, on this computer or on the space's machine, and it reads project folders anywhere on disk (read-only). Node ≥ 18 must be on the `PATH` that `exec` sees, which OpenSpec's own CLI already requires.
- `scan.mjs` and `parse.mjs` must stay `.mjs`. Copied without a `package.json`, a `.js` file using `import` loads as CommonJS and fails.
- Don't read projects with the mods' `fs/promises`: it only reads inside home, and projects often live elsewhere (`E:\...`). Don't call the `openspec` CLI on every refresh either: it takes about 1.3 s per call on Windows and doesn't return the individual tasks.
- A mod pane's `cwd` is `null`. Without the "follow a terminal in the same tab" rule, focusing the panel makes it jump to the space's folder, which may be a different project.
- Remote spaces are polled, not watched (`watchFolder` is local only).
- Pane commands such as `pane.split` without a `pane` act on the focused pane.

## Done when

- `herdr-app check ~/.config/herdr-app/mods/openspec-tracker` passes, and `herdr-app status` shows no errors for it.
- Running the palette entry "OpenSpec: seguimiento del change activo" in a terminal inside an OpenSpec project opens a split on the right. It shows the project name, the most recently modified change with unchecked tasks, a bar with "done/total" and the percentage, and the sections and tasks, with the first unchecked task marked "▶".
- Changing `- [ ]` to `- [x]` in that `tasks.md` updates the bar and the marks within about a second, without clicking "⟳".
- "Panorama" lists every non-archived change with its status label and bar, plus the total. Clicking a row opens it in Activo.
- "◇ auto" → "◆ fijado" pins a change, and the pin survives closing and reopening the panel. Archiving the pinned change returns the panel to automatic choice.
- Focusing a terminal in another OpenSpec project switches the panel to that project. Focusing the panel itself does not.
- In a folder with no `openspec/` above it, the panel says "No se encontró un proyecto OpenSpec" and names the folder it looked in.
