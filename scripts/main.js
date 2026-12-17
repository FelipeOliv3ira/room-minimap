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

    const label = concealed ? "???" : name;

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
