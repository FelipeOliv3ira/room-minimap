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
  background: #10141b;
  border: 1px solid #3a4658;
  border-radius: 9px;
  box-shadow: 0 6px 20px #000000a0;
  color: #cbd5e1;
  font-family: Arial, sans-serif;
  user-select: none;
}
#${HUD_ID} .rmm-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 6px 10px;
  cursor: move;
  border-bottom: 1px solid #303846;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 2px;
  color: #b6c4d8;
}
#${HUD_ID} .rmm-toggle {
  all: unset;
  cursor: pointer;
  padding: 0 4px;
  font-size: 13px;
  line-height: 1;
  color: #8292a8;
}
#${HUD_ID} .rmm-toggle:hover { color: #e9f5ff; }
#${HUD_ID} .rmm-body { padding: 12px; }
#${HUD_ID}.rmm-collapsed .rmm-body { display: none; }
#${HUD_ID}.rmm-collapsed .rmm-header { border-bottom: none; }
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

      // GM sees paths that players can't see, faded and dashed
      const dim = isGM && !shownToPlayers;
      const dash = dim ? 'stroke-dasharray="4 5"' : "";

      const x1 = (data.x - 1) * STEP_X + CELL_W / 2;
      const y1 = (data.y - 1) * STEP_Y + CELL_H / 2;

      const x2 = (linked.x - 1) * STEP_X + CELL_W / 2;
      const y2 = (linked.y - 1) * STEP_Y + CELL_H / 2;

      connections += `
        <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${dash}
          stroke="#64748b" stroke-width="3" stroke-linecap="round" opacity="${dim ? 0.3 : 0.65}" />
        <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${dash}
          stroke="#a5b4c8" stroke-width="1" stroke-linecap="round" opacity="${dim ? 0.2 : 0.45}" />
      `;
    }
  }

  // ===== ROOMS =====

  let nodes = "";
  let anyHidden = false;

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

    const label = concealed ? "???" : name;

    const tag = isActive
      ? "◆ ATUAL"
      : (shadowed ? "◇ ESCONDIDA" : (gmHiddenMark ? "◇ OCULTA" : "◇ SALA"));

    const tagColor = isActive
      ? "#70c5ff"
      : ((shadowed || gmHiddenMark) ? "#e0b04a" : "#78869a");

    const borderColor = isActive
      ? "#62b9ff"
      : (shadowed ? "#6b5a35" : (gmHiddenMark ? "#b8923c" : "#596273"));

    const borderStyle = (shadowed || gmHiddenMark) ? "dashed" : "solid";

    const x = (data.x - 1) * STEP_X;
    const y = (data.y - 1) * STEP_Y;

    const canToggle = isGM && configHidden;

    nodes += `
      <div
        data-room="${esc(name)}"
        data-can-toggle="${canToggle ? 1 : 0}"
        title="${canToggle ? (unrevealed ? "Clique para revelar" : "Clique para ocultar de novo") : ""}"
        style="
          position:absolute;
          left:${x}px;
          top:${y}px;
          width:${CELL_W}px;
          height:${CELL_H}px;
          box-sizing:border-box;

          display:flex;
          flex-direction:column;
          align-items:center;
          justify-content:center;
          gap:5px;

          border-radius:9px;

          background:${isActive
            ? "linear-gradient(145deg,#164c7c,#0c2944)"
            : "linear-gradient(145deg,#292f3a,#171c25)"};

          border:1px ${borderStyle} ${borderColor};

          box-shadow:${isActive
            ? "0 0 15px #168bff70,inset 0 0 12px #399aff35"
            : "0 3px 8px #00000060"};

          color:${isActive ? "#e9f5ff" : "#c4ccd8"};
          opacity:${shadowed ? 0.55 : (concealed && !isActive ? 0.8 : 1)};
          cursor:${canToggle ? "pointer" : "default"};

          font-family:Arial,sans-serif;
          font-size:${concealed ? 16 : 11}px;
          font-weight:600;
          text-align:center;
          padding:5px;
          overflow:hidden;
        ">
        <div style="
          font-size:9px;
          letter-spacing:2px;
          color:${tagColor};
        ">
          ${tag}
        </div>

        <div style="
          line-height:1.2;
          max-width:100%;
          overflow-wrap:anywhere;
        ">
          ${esc(label)}
        </div>
      </div>
    `;
  }

  // ===== BODY CONTENT =====

  const gmHint = (isGM && anyHidden)
    ? `<div style="margin-top:6px;text-align:center;font-size:9px;color:#b8923c;">
         Mestre: clique em uma sala oculta para revelar. Tracejado = jogadores não veem
       </div>`
    : "";

  const html = `
    <div style="
      font-size:10px;
      letter-spacing:3px;
      color:#8292a8;
      margin-bottom:12px;
      text-align:center;
    ">
      ${esc(group.subtitle)}
    </div>

    <div style="
      position:relative;
      width:${mapWidth}px;
      height:${mapHeight}px;
      margin:auto;
    ">
      <svg
        width="${mapWidth}" height="${mapHeight}"
        viewBox="0 0 ${mapWidth} ${mapHeight}"
        style="position:absolute;inset:0;overflow:visible;pointer-events:none;"
      >
        ${connections}
      </svg>

      ${nodes}
    </div>

    <div style="
      margin-top:12px;
      border-top:1px solid #303846;
      padding-top:9px;
      display:flex;
      justify-content:center;
      gap:12px;
      font-size:9px;
      color:#8492a6;
    ">
      <span style="color:#62b9ff;">◆</span>
      LOCAL ATUAL
      <span style="color:#78869a;">◇</span>
      OUTRAS SALAS
    </div>
    ${gmHint}
  `;

  const hud = getHud();
  hud.style.width = `${mapWidth + 26}px`;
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
