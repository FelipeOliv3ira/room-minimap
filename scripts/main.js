const MODULE_ID = "room-minimap";
const FLAG_ACTIVE = "activeRoom";
const FLAG_CONFIG = "config";
const FLAG_REVEALED = "revealed";
const HUD_ID = "room-minimap-hud";

const esc = s => String(s)
  .replace(/&/g, "&amp;")
  .replace(/</g, "&lt;")
  .replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;");

// ============================================================
//  STYLE (injected once)
// ============================================================

const CSS = `
#${HUD_ID} {
  position: fixed;
  top: 12px;
  right: 60px;
  z-index: 35;
  pointer-events: auto;
  box-sizing: border-box;
  background: linear-gradient(180deg, #1a2a6e 0%, #0c1440 100%);
  border: 2px solid #d9c27a;
  border-radius: 10px;
  box-shadow:
    inset 0 0 0 2px #0a1034,
    inset 0 0 0 3px #8c7a42,
    0 8px 26px #000000b0,
    0 0 22px #3a56c040;
  color: #e6ecff;
  font-family: "Modesto Condensed", "Palatino Linotype", "Book Antiqua", Georgia, serif;
  user-select: none;
  animation: rmm-in 0.35s ease-out;
}

#${HUD_ID} .rmm-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 7px 10px 6px;
  cursor: move;
  border-bottom: 1px solid #8c7a4266;
  background: linear-gradient(180deg, #ffffff14, #ffffff00);
}
#${HUD_ID} .rmm-header::before { content: ""; width: 18px; }

#${HUD_ID} .rmm-title {
  flex: 1;
  text-align: center;
  font-size: 15px;
  font-weight: 700;
  letter-spacing: 3px;
  text-transform: uppercase;
  color: #f6e7a8;
  text-shadow: 0 1px 0 #000, 0 0 8px #f2d57e55;
}
#${HUD_ID} .rmm-title::before { content: "✦"; margin-right: 8px; color: #d9c27a; }
#${HUD_ID} .rmm-title::after  { content: "✦"; margin-left: 8px;  color: #d9c27a; }

#${HUD_ID} .rmm-toggle {
  all: unset;
  cursor: pointer;
  width: 18px;
  text-align: center;
  font-size: 13px;
  line-height: 1;
  color: #cbbf8a;
}
#${HUD_ID} .rmm-toggle:hover { color: #fff3c4; }

#${HUD_ID} .rmm-body { padding: 10px; }
#${HUD_ID}.rmm-collapsed .rmm-body { display: none; }
#${HUD_ID}.rmm-collapsed .rmm-header { border-bottom: none; }

#${HUD_ID} .rmm-sub {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-bottom: 10px;
  font-size: 11px;
  font-style: italic;
  letter-spacing: 3px;
  text-transform: uppercase;
  color: #9fb0e6;
}
#${HUD_ID} .rmm-sub::before,
#${HUD_ID} .rmm-sub::after {
  content: "";
  flex: 1;
  height: 1px;
  background: linear-gradient(90deg, transparent, #8c7a42aa);
}
#${HUD_ID} .rmm-sub::after { transform: scaleX(-1); }

#${HUD_ID} .rmm-mapframe {
  padding: 14px;
  border: 1px solid #8c7a4288;
  border-radius: 7px;
  background-color: #0a1236;
  background-image:
    linear-gradient(#ffffff08 1px, transparent 1px),
    linear-gradient(90deg, #ffffff08 1px, transparent 1px),
    radial-gradient(ellipse at 50% 40%, #1c2f78 0%, #0a1236 78%);
  background-size: 22px 22px, 22px 22px, auto;
  box-shadow: inset 0 0 18px #000000aa;
}
#${HUD_ID} .rmm-map { position: relative; margin: auto; }

#${HUD_ID} .rmm-node {
  position: absolute;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 5px;
  border-radius: 7px;
  background: linear-gradient(180deg, #2c449a 0%, #142155 100%);
  border: 1px solid #9fb0e6;
  box-shadow: inset 0 1px 0 #ffffff33, inset 0 0 0 1px #0a1034, 0 3px 8px #000000a0;
  color: #e6ecff;
  text-align: center;
  transition: transform 0.15s, filter 0.15s;
}
#${HUD_ID} .rmm-clickable { cursor: pointer; }
#${HUD_ID} .rmm-clickable:hover { transform: translateY(-1px); filter: brightness(1.18); }

#${HUD_ID} .rmm-tag {
  font-size: 8px;
  letter-spacing: 2px;
  text-transform: uppercase;
  color: #9fb0e6;
}
#${HUD_ID} .rmm-label {
  max-width: 100%;
  font-size: 13px;
  font-weight: 700;
  line-height: 1.15;
  overflow-wrap: anywhere;
  text-shadow: 0 1px 0 #000;
}

/* Current place */
#${HUD_ID} .rmm-active {
  background: linear-gradient(180deg, #4b5fb8 0%, #1b2a6e 100%);
  border-color: #f6e7a8;
  box-shadow: inset 0 1px 0 #ffffff55, inset 0 0 0 1px #0a1034, 0 0 14px #f2d57e90;
  animation: rmm-pulse 2.4s ease-in-out infinite;
}
#${HUD_ID} .rmm-active .rmm-tag { color: #f6e7a8; }
#${HUD_ID} .rmm-active .rmm-label { color: #ffffff; }
#${HUD_ID} .rmm-pointer {
  position: absolute;
  left: -15px;
  top: 50%;
  transform: translate(0, -50%);
  font-size: 13px;
  color: #f6e7a8;
  text-shadow: 0 0 6px #f2d57e;
  animation: rmm-point 1s ease-in-out infinite;
}

/* Unknown room (players) */
#${HUD_ID} .rmm-concealed {
  background: linear-gradient(180deg, #3a2f66 0%, #171232 100%);
  border-color: #8a79c4;
}
#${HUD_ID} .rmm-concealed .rmm-tag { color: #8a79c4; }
#${HUD_ID} .rmm-concealed .rmm-label {
  font-size: 22px;
  letter-spacing: 4px;
  color: #cdbfff;
}

/* GM only */
#${HUD_ID} .rmm-gmhidden { border-style: dashed; border-color: #e0b04a; }
#${HUD_ID} .rmm-gmhidden .rmm-tag { color: #e0b04a; }
#${HUD_ID} .rmm-shadowed {
  border-style: dashed;
  border-color: #8a7a50;
  opacity: 0.5;
  filter: saturate(0.5);
}
#${HUD_ID} .rmm-shadowed .rmm-tag { color: #cbb26a; }

#${HUD_ID} .rmm-legend {
  display: flex;
  justify-content: center;
  gap: 14px;
  margin-top: 10px;
  padding-top: 8px;
  border-top: 1px solid #8c7a4255;
  font-size: 9px;
  letter-spacing: 2px;
  text-transform: uppercase;
  color: #9fb0e6;
}
#${HUD_ID} .rmm-gem { color: #f6e7a8; }
#${HUD_ID} .rmm-gem-unknown { color: #cdbfff; }
#${HUD_ID} .rmm-hint {
  margin-top: 6px;
  text-align: center;
  font-size: 9px;
  letter-spacing: 1px;
  color: #e0b04a;
}

@keyframes rmm-in {
  from { opacity: 0; transform: translateY(-8px); }
  to   { opacity: 1; transform: translateY(0); }
}
@keyframes rmm-pulse {
  0%, 100% { box-shadow: inset 0 1px 0 #ffffff55, inset 0 0 0 1px #0a1034, 0 0 8px #f2d57e60; }
  50%      { box-shadow: inset 0 1px 0 #ffffff55, inset 0 0 0 1px #0a1034, 0 0 20px #f2d57ec0; }
}
@keyframes rmm-point {
  0%, 100% { transform: translate(0, -50%); }
  50%      { transform: translate(4px, -50%); }
}
@media (prefers-reduced-motion: reduce) {
  #${HUD_ID}, #${HUD_ID} * { animation: none !important; transition: none !important; }
}
`;

function injectStyle() {
  if (document.getElementById(`${HUD_ID}-style`)) return;
  const style = document.createElement("style");
  style.id = `${HUD_ID}-style`;
  style.textContent = CSS;
  document.head.appendChild(style);
}

// ============================================================
//  CLIENT-SIDE HUD STATE (position / collapsed)
// ============================================================

function loadHudState() {
  try {
    return game.settings.get(MODULE_ID, "hudState") ?? {};
  } catch (e) {
    return {};
  }
}

function saveHudState(patch) {
  try {
    game.settings.set(MODULE_ID, "hudState", { ...loadHudState(), ...patch });
  } catch (e) { /* ignore */ }
}

// ============================================================
//  HUD ELEMENT
// ============================================================

function removeHud() {
  document.getElementById(HUD_ID)?.remove();
}

function getHud() {
  let hud = document.getElementById(HUD_ID);
  if (hud) return hud;

  hud = document.createElement("div");
  hud.id = HUD_ID;
  hud.innerHTML = `
    <div class="rmm-header">
      <span class="rmm-title"></span>
      <button type="button" class="rmm-toggle" title="Minimizar / expandir">▾</button>
    </div>
    <div class="rmm-body"></div>
  `;

  (document.getElementById("interface") ?? document.body).appendChild(hud);

  const header = hud.querySelector(".rmm-header");
  const toggle = hud.querySelector(".rmm-toggle");
  const body = hud.querySelector(".rmm-body");

  // Restore position / collapsed state
  const st = loadHudState();

  if (Number.isFinite(st.left) && Number.isFinite(st.top)) {
    hud.style.left = `${Math.max(0, Math.min(st.left, window.innerWidth - 80))}px`;
    hud.style.top = `${Math.max(0, Math.min(st.top, window.innerHeight - 40))}px`;
    hud.style.right = "auto";
  }

  const applyCollapsed = collapsed => {
    hud.classList.toggle("rmm-collapsed", collapsed);
    toggle.textContent = collapsed ? "▸" : "▾";
  };

  applyCollapsed(!!st.collapsed);

  toggle.addEventListener("click", () => {
    const collapsed = !hud.classList.contains("rmm-collapsed");
    applyCollapsed(collapsed);
    saveHudState({ collapsed });
  });

  // Dragging
  header.addEventListener("pointerdown", ev => {
    if (ev.target.closest(".rmm-toggle")) return;

    const rect = hud.getBoundingClientRect();
    const dx = ev.clientX - rect.left;
    const dy = ev.clientY - rect.top;

    header.setPointerCapture(ev.pointerId);

    const move = e => {
      const left = Math.max(0, Math.min(e.clientX - dx, window.innerWidth - 80));
      const top = Math.max(0, Math.min(e.clientY - dy, window.innerHeight - 40));
      hud.style.left = `${left}px`;
      hud.style.top = `${top}px`;
      hud.style.right = "auto";
    };

    const up = () => {
      header.removeEventListener("pointermove", move);
      header.removeEventListener("pointerup", up);
      saveHudState({
        left: parseInt(hud.style.left, 10),
        top: parseInt(hud.style.top, 10)
      });
    };

    header.addEventListener("pointermove", move);
    header.addEventListener("pointerup", up);
  });

  // GM: click a hidden room to reveal / hide it
  body.addEventListener("click", ev => {
    if (!game.user.isGM) return;
    const node = ev.target.closest("[data-room][data-can-toggle='1']");
    if (!node) return;
    game.modules.get(MODULE_ID)?.api?.toggleReveal(node.dataset.room);
  });

  return hud;
}


// ============================================================
//  VISIBILITY (fog beyond unrevealed hidden rooms)
// ============================================================

/**
 * Decides what PLAYERS can see.
 * - Starts at the active room and walks through the links.
 * - An unrevealed hidden room is shown (as ???) but the walk stops there:
 *   rooms and paths behind it stay completely invisible.
 * - The active room always expands (the party is there).
 * - Rooms not connected to the active room are not affected.
 * Returns { visible, expanded }:
 *   visible  = rooms drawn for players
 *   expanded = rooms whose connections are drawn for players
 */
function computeVisibility(rooms, names, active, revealed, fog) {
  const all = new Set(names);

  if (!fog) {
    return { visible: new Set(all), expanded: new Set(all) };
  }

  const adj = new Map(names.map(n => [n, new Set()]));

  for (const n of names) {
    for (const l of (rooms[n].links || [])) {
      if (!all.has(l)) continue;
      adj.get(n).add(l);
      adj.get(l).add(n);
    }
  }

  const isBlocked = n => rooms[n].hidden === true && !revealed.has(n);

  // Everything connected to the active room, ignoring blocking
  const component = new Set([active]);
  const stack = [active];

  while (stack.length) {
    const n = stack.pop();
    for (const m of adj.get(n)) {
      if (!component.has(m)) {
        component.add(m);
        stack.push(m);
      }
    }
  }

  const visible = new Set();
  const expanded = new Set();

  // Rooms with no path to the active room keep the old behavior (always shown)
  for (const n of names) {
    if (!component.has(n)) {
      visible.add(n);
      expanded.add(n);
    }
  }

  visible.add(active);
  const queue = [active];

  while (queue.length) {
    const n = queue.shift();

    // Unrevealed hidden room: visible as ???, but nothing beyond it
    if (n !== active && isBlocked(n)) continue;

    expanded.add(n);

    for (const m of adj.get(n)) {
      if (!visible.has(m)) {
        visible.add(m);
        queue.push(m);
      }
    }
  }

  return { visible, expanded };
}

// ============================================================
//  RENDER
// ============================================================

function renderMinimap(scene) {
  if (!scene) return removeHud();

  const active = scene.getFlag(MODULE_ID, FLAG_ACTIVE);

  let cfg = null;
  try {
    cfg = JSON.parse(scene.getFlag(MODULE_ID, FLAG_CONFIG) ?? "null");
  } catch (e) {
    cfg = null;
  }

  if (!cfg || !active) return removeHud();

  const rooms = cfg.rooms;
  const room = rooms[active];

  if (!room || !room.group) return removeHud();

  const group = cfg.groups[room.group];
  if (!group) return removeHud();

  const isGM = game.user.isGM;
  const revealed = new Set(scene.getFlag(MODULE_ID, FLAG_REVEALED) ?? []);

  const { CELL_W, CELL_H, GAP_X, GAP_Y } = cfg.style;
  const STEP_X = CELL_W + GAP_X;
  const STEP_Y = CELL_H + GAP_Y;

  const groupRooms = Object.entries(rooms)
    .filter(([name, data]) => data.group === room.group);

  const mapWidth = group.columns * STEP_X - GAP_X;
  const mapHeight = group.rows * STEP_Y - GAP_Y;

  // ===== VISIBILITY =====

  const fog = cfg.fogBeyondHidden !== false;

  const { visible, expanded } = computeVisibility(
    rooms,
    groupRooms.map(([name]) => name),
    active,
    revealed,
    fog
  );

  // ===== CONNECTIONS =====

  let connections = "";
  const seenLinks = new Set();

  for (const [name, data] of groupRooms) {
    for (const linkedName of (data.links || [])) {
      const linked = rooms[linkedName];

      if (!linked || linked.group !== room.group) continue;

      // Avoid drawing the same connection twice
      const key = [name, linkedName].sort().join("||");
      if (seenLinks.has(key)) continue;
      seenLinks.add(key);

      // Players only see a path if both ends are visible
      // and at least one end is a room they actually know.
      const shownToPlayers =
        visible.has(name) &&
        visible.has(linkedName) &&
        (expanded.has(name) || expanded.has(linkedName));

      if (!isGM && !shownToPlayers) continue;

      // GM sees paths that players can't see, faded
      const dim = isGM && !shownToPlayers;
      const touchesActive = name === active || linkedName === active;

      const x1 = (data.x - 1) * STEP_X + CELL_W / 2;
      const y1 = (data.y - 1) * STEP_Y + CELL_H / 2;

      const x2 = (linked.x - 1) * STEP_X + CELL_W / 2;
      const y2 = (linked.y - 1) * STEP_Y + CELL_H / 2;

      if (dim) {
        connections += `
          <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"
            stroke="#8a8f9c" stroke-width="2" stroke-linecap="round"
            stroke-dasharray="2 7" opacity="0.4" />
        `;
      } else {
        connections += `
          <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"
            stroke="#f2d57e" stroke-width="7" stroke-linecap="round"
            opacity="${touchesActive ? 0.2 : 0.09}" />
          <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"
            stroke="${touchesActive ? "#fff3c4" : "#e8d58f"}"
            stroke-width="${touchesActive ? 3 : 2.5}" stroke-linecap="round"
            stroke-dasharray="1 7" opacity="${touchesActive ? 1 : 0.7}" />
        `;
      }
    }
  }

  // ===== ROOMS =====

  let nodes = "";
  let anyHidden = false;
  let anyConcealed = false;

  for (const [name, data] of groupRooms) {
    const isActive = name === active;

    const configHidden = data.hidden === true;
    if (configHidden) anyHidden = true;

    const seenByPlayers = visible.has(name);

    // Rooms behind a ??? room do not exist for players
    if (!isGM && !seenByPlayers) continue;

    const shadowed = isGM && !seenByPlayers;     // GM only: players can't see it
    const unrevealed = configHidden && !revealed.has(name);
    const concealed = unrevealed && !isGM;       // players see "???"
    const gmHiddenMark = unrevealed && isGM && !shadowed;

    if (concealed) anyConcealed = true;

    const label = concealed ? "???" : (data.name ?? name);

    const tag = isActive
      ? "◆ ATUAL"
      : (shadowed ? "◇ ESCONDIDA" : (gmHiddenMark ? "◇ OCULTA" : "◇ SALA"));

    const canToggle = isGM && configHidden;

    const classes = ["rmm-node"];
    if (isActive) classes.push("rmm-active");
    if (concealed) classes.push("rmm-concealed");
    if (shadowed) classes.push("rmm-shadowed");
    if (gmHiddenMark) classes.push("rmm-gmhidden");
    if (canToggle) classes.push("rmm-clickable");

    const x = (data.x - 1) * STEP_X;
    const y = (data.y - 1) * STEP_Y;

    nodes += `
      <div
        class="${classes.join(" ")}"
        data-room="${esc(name)}"
        data-can-toggle="${canToggle ? 1 : 0}"
        title="${canToggle ? (unrevealed ? "Clique para revelar" : "Clique para ocultar de novo") : ""}"
        style="left:${x}px;top:${y}px;width:${CELL_W}px;height:${CELL_H}px;"
      >
        ${isActive ? '<span class="rmm-pointer">▶</span>' : ""}
        <div class="rmm-tag">${tag}</div>
        <div class="rmm-label">${esc(label)}</div>
      </div>
    `;
  }

  // ===== BODY CONTENT =====

  const gmHint = (isGM && anyHidden)
    ? `<div class="rmm-hint">
         Mestre: clique em uma sala oculta para revelar · tracejado = jogadores não veem
       </div>`
    : "";

  const unknownLegend = anyConcealed
    ? `<span><span class="rmm-gem-unknown">?</span> NÃO EXPLORADA</span>`
    : "";

  const html = `
    <div class="rmm-sub">${esc(group.subtitle)}</div>

    <div class="rmm-mapframe">
      <div class="rmm-map" style="width:${mapWidth}px;height:${mapHeight}px;">
        <svg
          width="${mapWidth}" height="${mapHeight}"
          viewBox="0 0 ${mapWidth} ${mapHeight}"
          style="position:absolute;inset:0;overflow:visible;pointer-events:none;"
        >
          ${connections}
        </svg>

        ${nodes}
      </div>
    </div>

    <div class="rmm-legend">
      <span><span class="rmm-gem">◆</span> LOCAL ATUAL</span>
      <span><span class="rmm-gem">◇</span> OUTRAS SALAS</span>
      ${unknownLegend}
    </div>
    ${gmHint}
  `;

  const hud = getHud();
  hud.style.width = `${mapWidth + 54}px`;
  hud.querySelector(".rmm-title").textContent = group.title;
  hud.querySelector(".rmm-body").innerHTML = html;
}

// ============================================================
//  REVEAL HELPERS (GM)
// ============================================================

async function setRevealed(name, value, scene = canvas.scene) {
  if (!game.user.isGM) {
    throw new Error("Room Minimap: only the GM can reveal rooms.");
  }
  if (!scene) throw new Error("Room Minimap: no active scene.");

  const set = new Set(scene.getFlag(MODULE_ID, FLAG_REVEALED) ?? []);

  if (value) set.add(name);
  else set.delete(name);

  await scene.setFlag(MODULE_ID, FLAG_REVEALED, [...set]);
}

// ============================================================
//  INIT: settings + API
// ============================================================

Hooks.once("init", () => {
  injectStyle();

  game.settings.register(MODULE_ID, "hudState", {
    scope: "client",
    config: false,
    type: Object,
    default: {}
  });

  const module = game.modules.get(MODULE_ID);

  module.api = {
    /**
     * GM only. Stores the config and the active place on the scene.
     * Every client reacts and shows/updates/hides the minimap.
     */
    async setActive(choice, config, scene = canvas.scene) {
      if (!game.user.isGM) {
        throw new Error("Room Minimap: only the GM can change the active place.");
      }
      if (!scene) throw new Error("Room Minimap: no active scene.");

      const update = {
        [`flags.${MODULE_ID}.${FLAG_CONFIG}`]: JSON.stringify(config),
        [`flags.${MODULE_ID}.${FLAG_ACTIVE}`]: choice
      };

      // Optional: entering a hidden room reveals it
      if (config?.autoRevealCurrent && config.rooms?.[choice]?.hidden) {
        const set = new Set(scene.getFlag(MODULE_ID, FLAG_REVEALED) ?? []);
        set.add(choice);
        update[`flags.${MODULE_ID}.${FLAG_REVEALED}`] = [...set];
      }

      await scene.update(update);
    },

    /** GM only. Hides the minimap on every client for this scene. */
    async clear(scene = canvas.scene) {
      if (!game.user.isGM || !scene) return;
      await scene.update({ [`flags.${MODULE_ID}.-=${FLAG_ACTIVE}`]: null });
    },

    /** GM only. Reveal / hide / toggle a room (by name). */
    reveal: (name, scene) => setRevealed(name, true, scene),
    hide: (name, scene) => setRevealed(name, false, scene),
    toggleReveal(name, scene = canvas.scene) {
      const set = new Set(scene?.getFlag(MODULE_ID, FLAG_REVEALED) ?? []);
      return setRevealed(name, !set.has(name), scene);
    },

    /** GM only. Reveal every room / hide every room again. */
    async revealAll(scene = canvas.scene) {
      if (!game.user.isGM || !scene) return;
      let cfg = null;
      try { cfg = JSON.parse(scene.getFlag(MODULE_ID, FLAG_CONFIG) ?? "null"); } catch (e) { /* ignore */ }
      if (!cfg) return;
      await scene.setFlag(MODULE_ID, FLAG_REVEALED, Object.keys(cfg.rooms));
    },
    async resetReveals(scene = canvas.scene) {
      if (!game.user.isGM || !scene) return;
      await scene.setFlag(MODULE_ID, FLAG_REVEALED, []);
    },

    /** Any client. Redraws the minimap for the viewed scene. */
    refresh() {
      renderMinimap(canvas.scene);
    }
  };
});

// ============================================================
//  SYNC HOOKS (run on every client)
// ============================================================

// Reload, late join, or scene change
Hooks.on("canvasReady", canvas => {
  renderMinimap(canvas.scene);
});

// GM changed the place or revealed a room
Hooks.on("updateScene", (scene, changes) => {
  if (scene.id !== canvas.scene?.id) return;
  if (!foundry.utils.hasProperty(changes, `flags.${MODULE_ID}`)) return;
  renderMinimap(scene);
});

// ============================================================
//  GM EDITOR: groups, places, backgrounds and links
// ============================================================

const LIBRARY_SETTING = "editorLibrary";
const EDITOR_CSS = `
.rmm-editor { color:#262626; font-family:"Signika",sans-serif; font-size:13px; }
.rmm-editor p,.rmm-editor li,.rmm-editor label,.rmm-editor h3,.rmm-editor small {color:#262626 !important;}
.rmm-editor input,.rmm-editor select {color:#202020 !important;background:#f0eee8 !important;}
.rmm-editor button {color:#202020 !important;}
.rmm-editor .rmm-editor-grid { display:grid; grid-template-columns:1fr 1fr; gap:12px; }
.rmm-editor .rmm-editor-card { border:1px solid var(--color-border); border-radius:6px; padding:10px; }
.rmm-editor .rmm-editor-card h3 { margin-top:0; }
.rmm-editor .rmm-editor-actions { display:flex; flex-wrap:wrap; gap:6px; margin-top:10px; }
.rmm-editor .rmm-editor-actions button { flex:1; min-width:120px; }
.rmm-editor .rmm-editor-links { max-height:180px; overflow:auto; border:1px solid var(--color-border); padding:6px; }
.rmm-editor .rmm-editor-links label { display:flex; gap:6px; align-items:center; }
.rmm-editor input, .rmm-editor select { width:100%; }
@media(max-width:650px){ .rmm-editor .rmm-editor-grid {grid-template-columns:1fr;} }
`;

function editorLibrary() {
  let lib;
  try { lib = foundry.utils.deepClone(game.settings.get(MODULE_ID, LIBRARY_SETTING) ?? { groups:{}, places:{} }); }
  catch (e) { lib = { groups:{}, places:{} }; }
  lib.groups ??= {}; lib.places ??= {};
  // Backward compatibility: old places were keyed by their displayed name.
  // Keep those keys as stable IDs; newly-created places receive independent IDs.
  for (const [id, place] of Object.entries(lib.places)) {
    place.id ??= id;
    place.name ??= id;
    place.links ??= [];
  }
  return lib;
}

async function saveEditorLibrary(data) {
  await game.settings.set(MODULE_ID, LIBRARY_SETTING, data);
}

function editorSelectOptions(items, selected) {
  return Object.entries(items).map(([key, value]) =>
    `<option value="${esc(key)}" ${key === selected ? "selected" : ""}>${esc(value.name ?? key)}</option>`
  ).join("");
}

const RMM_DIALOG_IDS = ["rmm-editor-main", "rmm-editor-group", "rmm-editor-place", "rmm-confirm-action"];
function closeRmmDialog(id) { if (ui.windows?.[id]) ui.windows[id].close(); }
function closeRmmDialogs(except = null) { for (const id of RMM_DIALOG_IDS) if (id !== except) closeRmmDialog(id); }
function confirmRmmAction(title, message) {
  closeRmmDialog("rmm-confirm-action");
  return new Promise(resolve => {
    new Dialog({ id:"rmm-confirm-action", title, content:`<p>${message}</p>`, buttons:{
      yes:{label:"Confirmar",icon:'<i class="fas fa-check"></i>',callback:()=>resolve(true)},
      no:{label:"Cancelar",icon:'<i class="fas fa-times"></i>',callback:()=>resolve(false)}
    }, default:"no", close:()=>resolve(false) }).render(true);
  });
}
function openRmmImagePicker(targetInput) {
  const picker = new FilePicker({type:"image", current:targetInput.value || "assets/", callback:path=>{
    targetInput.value=path; targetInput.dispatchEvent(new Event("change",{bubbles:true}));
  }});
  picker.render(true);
}

function openGroupEditor(groupKey = null) {
  closeRmmDialogs("rmm-editor-group");
  if (!game.user.isGM) return ui.notifications.error("Apenas o Mestre pode editar o minimapa.");
  const lib = editorLibrary();
  const old = groupKey ? lib.groups[groupKey] : { name:"Nova Região", title:"NOVA REGIÃO", subtitle:"Descrição", columns:5, rows:5 };
  new Dialog({
    id: "rmm-editor-group", title: groupKey ? `Editar região: ${groupKey}` : "Criar região",
    content: `<form class="rmm-editor">
      <div class="form-group"><label>Nome da região (identificador)</label><input name="key" value="${esc(groupKey ?? old.name)}" ${groupKey ? "readonly" : ""} required></div>
      <div class="form-group"><label>Título exibido no minimapa</label><input name="title" value="${esc(old.title ?? old.name)}" required></div>
      <div class="form-group"><label>Subtítulo</label><input name="subtitle" value="${esc(old.subtitle ?? "")}"></div>
      <div class="form-group"><label>Colunas</label><input name="columns" type="number" min="1" max="30" value="${Number(old.columns ?? 5)}" required></div>
      <div class="form-group"><label>Linhas</label><input name="rows" type="number" min="1" max="30" value="${Number(old.rows ?? 5)}" required></div>
    </form>`,
    buttons: {
      save: { label:"Salvar região", icon:'<i class="fas fa-save"></i>', callback: async html => {
        const f = html[0].querySelector("form"); const fd = new FormData(f);
        const key = String(fd.get("key")).trim();
        if (!key) return ui.notifications.error("Informe o nome da região.");
        lib.groups[key] = { name:key, title:String(fd.get("title")).trim(), subtitle:String(fd.get("subtitle")).trim(), columns:Math.max(1,Number(fd.get("columns"))||5), rows:Math.max(1,Number(fd.get("rows"))||5) };
        await saveEditorLibrary(lib); ui.notifications.info("Região salva."); openEditor();
      }}, cancel:{ label:"Cancelar" }
    }, default:"save"
  }).render(true);
}

function openPlaceEditor(placeId = null, initialGroup = null) {
  closeRmmDialogs("rmm-editor-place");
  if (!game.user.isGM) return ui.notifications.error("Apenas o Mestre pode editar o minimapa.");
  const lib = editorLibrary();
  const old = placeId ? lib.places[placeId] : { name:"Novo Lugar", group:initialGroup ?? Object.keys(lib.groups)[0] ?? null, a:"", b:"", x:1, y:1, hidden:true, links:[] };
  if (!old) return ui.notifications.error("Lugar não encontrado.");
  const groupOptions = `<option value="__RMM_UNGROUPED__" ${old.group == null ? "selected" : ""}>Lugares Avulsos (sem minimapa)</option>` + Object.entries(lib.groups).map(([key,g])=>`<option value="${esc(key)}" ${old.group===key?"selected":""}>${esc(g.name??key)}</option>`).join("");
  const linkOptions = Object.entries(lib.places).filter(([id,p])=>id!==placeId && p.group===old.group).map(([id,p])=>`<label><input type="checkbox" name="links" value="${esc(id)}" ${(old.links??[]).includes(id)?"checked":""}> ${esc(p.name??id)} <small>(${esc(id)})</small></label>`).join("");
  new Dialog({
    id:"rmm-editor-place", title:placeId ? `Editar lugar: ${old.name}` : "Criar lugar",
    content:`<form class="rmm-editor">
      <div class="form-group"><label>Nome do lugar</label><input name="name" value="${esc(old.name)}" required></div>
      <div class="form-group"><label>Grupo</label><select name="group">${groupOptions}</select></div>
      <div class="form-group"><label>Background A (imagem do mapa/cena)</label><div style="display:flex;gap:5px"><input name="a" value="${esc(old.a??"")}" placeholder="assets/backgrounds/maps/Room.png"><button type="button" data-browse="a">Buscar imagem</button></div><img class="rmm-preview-a" src="${esc(old.a??"")}" style="max-width:100%;max-height:100px;display:${old.a?"block":"none"};margin-top:5px"></div>
      <div class="form-group"><label>Background B (terreno/fundo)</label><div style="display:flex;gap:5px"><input name="b" value="${esc(old.b??"")}" placeholder="assets/backgrounds/terrains/Stone.png"><button type="button" data-browse="b">Buscar imagem</button></div><img class="rmm-preview-b" src="${esc(old.b??"")}" style="max-width:100%;max-height:100px;display:${old.b?"block":"none"};margin-top:5px"></div>
      <div class="rmm-editor-grid"><div class="form-group"><label>Coluna X</label><input name="x" type="number" min="1" value="${Number(old.x??1)}"></div><div class="form-group"><label>Linha Y</label><input name="y" type="number" min="1" value="${Number(old.y??1)}"></div></div>
      <div class="form-group"><label><input name="hidden" type="checkbox" ${old.hidden===false?"":"checked"}> Lugar oculto até ser revelado</label></div>
      <div class="form-group"><label>Conectar a estes lugares do mesmo grupo</label><div class="rmm-editor-links">${linkOptions||"<em>Crie outros lugares neste grupo para configurar conexões.</em>"}</div></div>
    </form>`,
    buttons:{ save:{label:"Salvar lugar",icon:'<i class="fas fa-save"></i>',callback:async html=>{
      const f=html[0].querySelector("form"), fd=new FormData(f), name=String(fd.get("name")??"").trim();
      if(!name) return ui.notifications.error("Informe o nome do lugar.");
      const selected=String(fd.get("group")??"__RMM_UNGROUPED__"), group=selected==="__RMM_UNGROUPED__"?null:selected;
      const duplicate=Object.entries(lib.places).find(([id,p])=>id!==placeId && String(p.name??id).trim().toLocaleLowerCase()===name.toLocaleLowerCase() && p.group!==group);
      if(duplicate) return ui.notifications.error(`Não é possível usar "${name}" neste grupo: esse nome já existe em outro grupo (${duplicate[1].group==null?"Lugares Avulsos":lib.groups[duplicate[1].group]?.name??duplicate[1].group}).`);
      const id=placeId ?? foundry.utils.randomID();
      lib.places[id]={id,name,group,a:String(fd.get("a")??"").trim(),b:String(fd.get("b")??"").trim(),x:Math.max(1,Number(fd.get("x"))||1),y:Math.max(1,Number(fd.get("y"))||1),hidden:fd.has("hidden"),links:fd.getAll("links").map(String)};
      for(const [other,p] of Object.entries(lib.places)) if(other!==id) p.links=(p.links??[]).filter(n=>n!==id);
      for(const linked of lib.places[id].links) if(lib.places[linked]) lib.places[linked].links=[...new Set([...(lib.places[linked].links??[]),id])];
      await saveEditorLibrary(lib); ui.notifications.info("Lugar salvo."); openEditor(group);
    }},cancel:{label:"Cancelar"}},default:"save",
    render:html=>{const root=html[0];for(const field of ["a","b"]){const input=root.querySelector(`[name="${field}"]`);root.querySelector(`[data-browse="${field}"]`)?.addEventListener("click",()=>openRmmImagePicker(input));input?.addEventListener("change",()=>{const img=root.querySelector(`.rmm-preview-${field}`);img.src=input.value;img.style.display=input.value?"block":"none";img.onerror=()=>{img.style.display="none";};img.onload=()=>{img.style.display=input.value?"block":"none";};});}}
  }).render(true);
}

function openEditor(selectedGroup = "__RMM_ALL__") {
  closeRmmDialogs("rmm-editor-main");
  if (!game.user.isGM) return ui.notifications.error("Apenas o Mestre pode abrir o editor do minimapa.");
  const lib=editorLibrary(), groups=lib.groups??{}, places=lib.places??{};
  lib.tileAId ??= "Wry7xawfCm24XNIQ"; lib.tileBId ??= "Pn1MkVaHshryJKOd";
  const groupOptions=`<option value="__RMM_ALL__">Todos os grupos</option><option value="__RMM_UNGROUPED__" ${selectedGroup===null?"selected":""}>Lugares Avulsos (sem minimapa)</option>`+Object.entries(groups).map(([id,g])=>`<option value="${esc(id)}" ${selectedGroup===id?"selected":""}>${esc(g.name??id)}</option>`).join("");
  const filter=selectedGroup===null?null:selectedGroup;
  const filtered=Object.entries(places).filter(([id,p])=>filter===null?p.group==null:filter==="__RMM_ALL__"?true:p.group===filter);
  const initialFilter=selectedGroup===null?"__RMM_UNGROUPED__":selectedGroup??"__RMM_ALL__";
  const placeOptions=filtered.map(([id,p])=>`<option value="${esc(id)}">${esc(p.name??id)} · ${esc(id.slice(0,6))}</option>`).join("");
  const groupRows=Object.entries(groups).map(([id,g])=>`<li><b>${esc(g.name??id)}</b> — ${esc(g.subtitle??"")} (${g.columns}×${g.rows})</li>`).join("");
  const placeRows=filtered.map(([id,p])=>`<li><b>${esc(p.name??id)}</b> — ${p.group==null?"LUGAR AVULSO":esc(groups[p.group]?.name??p.group)} · (${p.x}, ${p.y}) ${p.hidden?"[oculto]":""}</li>`).join("");
  new Dialog({id:"rmm-editor-main",title:"Room Minimap — Editor do Mestre",content:`<div class="rmm-editor"><style>${EDITOR_CSS}</style><p>Gerencie regiões, lugares, backgrounds e conexões. Os lugares são identificados internamente, permitindo nomes repetidos dentro do mesmo grupo.</p>
    <div class="rmm-editor-grid"><section class="rmm-editor-card"><h3>Grupos</h3><div class="form-group"><label>Selecionar grupo para editar</label><select name="group">${editorSelectOptions(groups,selectedGroup)}</select></div><div class="rmm-editor-actions"><button type="button" data-action="new-group">＋ Criar grupo</button><button type="button" data-action="edit-group">Editar selecionado</button><button type="button" data-action="delete-group">Excluir grupo</button></div><ul>${groupRows||"<li>Nenhum grupo criado.</li>"}</ul></section>
    <section class="rmm-editor-card"><h3>Lugares</h3><div class="form-group"><label>Filtrar lugares por grupo</label><select name="place-filter">${groupOptions.replace(`value="__RMM_ALL__"`,`value="__RMM_ALL__" ${initialFilter==="__RMM_ALL__"?"selected":""}`)}</select></div><div class="form-group"><label>Selecionar lugar</label><select name="place">${placeOptions}</select></div><div class="rmm-editor-actions"><button type="button" data-action="new-place">＋ Criar lugar neste grupo</button><button type="button" data-action="edit-place">Editar selecionado</button><button type="button" data-action="delete-place">Excluir lugar</button></div><ul>${placeRows||"<li>Nenhum lugar neste grupo.</li>"}</ul></section></div>
    <section class="rmm-editor-card" style="margin-top:12px"><h3>Tiles de background da cena</h3><div class="rmm-editor-grid"><div class="form-group"><label>ID do Tile A</label><input name="tileAId" value="${esc(lib.tileAId)}"></div><div class="form-group"><label>ID do Tile B</label><input name="tileBId" value="${esc(lib.tileBId)}"></div></div><button type="button" data-action="save-tileids">Salvar IDs dos Tiles</button></section>
    <div class="rmm-editor-actions"><button type="button" data-action="activate">Ativar lugar selecionado</button><button type="button" data-action="clear">Esconder minimapa dos jogadores</button><button type="button" data-action="reveal-all">Revelar todas as salas</button><button type="button" data-action="reset-reveals">Ocultar todas novamente</button></div><p><small>Para aplicar backgrounds, configure os IDs dos Tiles. O minimapa não exige Tiles para funcionar.</small></p></div>`,buttons:{close:{label:"Fechar"}},render:html=>{
      const root=html[0], filterEl=root.querySelector('[name="place-filter"]'), placeEl=root.querySelector('[name="place"]');
      filterEl.addEventListener("change",()=>{const val=filterEl.value;const next=Object.entries(editorLibrary().places).filter(([id,p])=>val==="__RMM_ALL__"?true:val==="__RMM_UNGROUPED__"?p.group==null:p.group===val);placeEl.innerHTML=next.map(([id,p])=>`<option value="${esc(id)}">${esc(p.name??id)} · ${esc(id.slice(0,6))}</option>`).join("");});
      root.querySelectorAll("[data-action]").forEach(btn=>btn.addEventListener("click",async()=>{
        const action=btn.dataset.action,g=root.querySelector('[name="group"]')?.value,p=placeEl.value,filterValue=filterEl.value,current=editorLibrary();
        const chosenGroup=filterValue==="__RMM_UNGROUPED__"?null:filterValue==="__RMM_ALL__"?null:filterValue;
        if(action==="save-tileids"){current.tileAId=String(root.querySelector("[name=tileAId]").value).trim();current.tileBId=String(root.querySelector("[name=tileBId]").value).trim();await saveEditorLibrary(current);ui.notifications.info("IDs dos Tiles salvos.");return;}
        if(action==="new-group")return openGroupEditor();
        if(action==="edit-group")return g?openGroupEditor(g):ui.notifications.warn("Selecione um grupo.");
        if(action==="delete-group"){if(!g)return;if(!Object.values(current.places).some(x=>x.group===g)&&await confirmRmmAction("Excluir grupo",`Excluir o grupo <b>${esc(g)}</b>?`)){delete current.groups[g];await saveEditorLibrary(current);openEditor("__RMM_ALL__");}else if(Object.values(current.places).some(x=>x.group===g))ui.notifications.warn("Remova ou mova os lugares deste grupo antes de excluí-lo.");return;}
        if(action==="new-place")return openPlaceEditor(null,chosenGroup);
        if(action==="edit-place")return p?openPlaceEditor(p):ui.notifications.warn("Selecione um lugar.");
        if(action==="delete-place"){if(!p)return;if(await confirmRmmAction("Excluir lugar",`Excluir o lugar <b>${esc(current.places[p]?.name??p)}</b>?`)){delete current.places[p];for(const room of Object.values(current.places))room.links=(room.links??[]).filter(n=>n!==p);await saveEditorLibrary(current);openEditor(filterValue==="__RMM_ALL__"?"__RMM_ALL__":chosenGroup);}return;}
        const scene=canvas.scene;if(!scene)return ui.notifications.error("Nenhuma cena ativa.");
        if(action==="clear"){await game.modules.get(MODULE_ID).api.clear(scene);ui.notifications.info("Minimapa ocultado.");return;}
        if(action==="reveal-all"){const cfg=scene.getFlag(MODULE_ID,FLAG_CONFIG);if(cfg)await game.modules.get(MODULE_ID).api.revealAll(scene);return;}
        if(action==="reset-reveals"){await game.modules.get(MODULE_ID).api.resetReveals(scene);return;}
        if(action==="activate"){
          if(!p||!current.places[p])return ui.notifications.warn("Selecione um lugar.");
          const place=current.places[p],group=place.group==null?null:current.groups[place.group];if(place.group!=null&&!group)return ui.notifications.error("O grupo deste lugar não existe.");
          const config={groups:group?{[place.group]:group}:{},rooms:Object.fromEntries(Object.entries(current.places).map(([id,r])=>[id,{group:r.group,x:r.x,y:r.y,hidden:r.hidden===true,links:r.links??[]} ])),style:{CELL_W:112,CELL_H:66,GAP_X:30,GAP_Y:26},autoRevealCurrent:false,fogBeyondHidden:true};
          await game.modules.get(MODULE_ID).api.setActive(p,config,scene);
          const updates=[],ta=scene.tiles.get(current.tileAId),tb=scene.tiles.get(current.tileBId);if(place.a&&ta)updates.push({_id:ta.id,"texture.src":place.a});if(place.b&&tb)updates.push({_id:tb.id,"texture.src":place.b});if(updates.length)await scene.updateEmbeddedDocuments("Tile",updates);if((place.a&&!ta)||(place.b&&!tb))ui.notifications.warn("Minimapa ativado, mas um ou mais Tiles configurados não foram encontrados. Confira os IDs.");ui.notifications.info(`Minimapa ativado: ${place.name}`);return;
        }
      }));
    }}).render(true);
}

Hooks.once("init", () => {
  game.settings.register(MODULE_ID, LIBRARY_SETTING, { scope:"world", config:false, type:Object, default:{groups:{},places:{}} });
  const module=game.modules.get(MODULE_ID);
  if(module?.api) module.api.openEditor=openEditor;
});

Hooks.once("ready", () => {
  const module=game.modules.get(MODULE_ID);
  if(module?.api) module.api.openEditor=openEditor;
});
