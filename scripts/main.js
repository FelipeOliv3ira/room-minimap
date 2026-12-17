const MODULE_ID = "room-minimap";
const FLAG_ACTIVE = "activeRoom";
const FLAG_CONFIG = "config";
const APP_ID = "room-minimap-window";

let RoomMinimap = null;
let currentApp = null;
let renderToken = 0;

const esc = s => String(s)
  .replace(/&/g, "&amp;")
  .replace(/</g, "&lt;")
  .replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;");

// ===== CLOSE =====

async function closeMinimap() {
  const app = currentApp;
  currentApp = null;

  if (app) {
    try { await app.close(); } catch (e) { /* ignore */ }
  }

  const stray = foundry.applications.instances.get(APP_ID);
  if (stray) {
    try { await stray.close(); } catch (e) { /* ignore */ }
  }
}

// ===== RENDER =====

async function renderMinimap(scene) {
  const myToken = ++renderToken;

  if (!scene) return closeMinimap();

  const active = scene.getFlag(MODULE_ID, FLAG_ACTIVE);

  let cfg = null;
  try {
    cfg = JSON.parse(scene.getFlag(MODULE_ID, FLAG_CONFIG) ?? "null");
  } catch (e) {
    cfg = null;
  }

  if (!cfg || !active) return closeMinimap();

  const rooms = cfg.rooms;
  const room = rooms[active];

  if (!room || !room.group) return closeMinimap();

  const group = cfg.groups[room.group];
  if (!group) return closeMinimap();

  const { CELL_W, CELL_H, GAP_X, GAP_Y } = cfg.style;
  const STEP_X = CELL_W + GAP_X;
  const STEP_Y = CELL_H + GAP_Y;

  const groupRooms = Object.entries(rooms)
    .filter(([name, data]) => data.group === room.group);

  const mapWidth = group.columns * STEP_X - GAP_X;
  const mapHeight = group.rows * STEP_Y - GAP_Y;

  // ===== CONNECTIONS =====

  let connections = "";

  for (const [name, data] of groupRooms) {
    for (const linkedName of (data.links || [])) {
      const linked = rooms[linkedName];

      if (!linked || linked.group !== room.group) continue;

      // Avoid drawing the same connection twice
      if (name.localeCompare(linkedName) > 0) continue;

      const x1 = (data.x - 1) * STEP_X + CELL_W / 2;
      const y1 = (data.y - 1) * STEP_Y + CELL_H / 2;

      const x2 = (linked.x - 1) * STEP_X + CELL_W / 2;
      const y2 = (linked.y - 1) * STEP_Y + CELL_H / 2;

      connections += `
        <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"
          stroke="#64748b" stroke-width="3" stroke-linecap="round" opacity="0.65" />
        <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"
          stroke="#a5b4c8" stroke-width="1" stroke-linecap="round" opacity="0.45" />
      `;
    }
  }

  // ===== ROOMS =====

  let nodes = "";

  for (const [name, data] of groupRooms) {
    const isActive = name === active;

    const x = (data.x - 1) * STEP_X;
    const y = (data.y - 1) * STEP_Y;

    nodes += `
      <div style="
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

        border:1px solid ${isActive ? "#62b9ff" : "#596273"};

        box-shadow:${isActive
          ? "0 0 15px #168bff70,inset 0 0 12px #399aff35"
          : "0 3px 8px #00000060"};

        color:${isActive ? "#e9f5ff" : "#c4ccd8"};

        font-family:Arial,sans-serif;
        font-size:11px;
        font-weight:600;
        text-align:center;
        padding:5px;
        overflow:hidden;
      ">
        <div style="
          font-size:9px;
          letter-spacing:2px;
          color:${isActive ? "#70c5ff" : "#78869a"};
        ">
          ${isActive ? "◆ ATUAL" : "◇ SALA"}
        </div>

        <div style="line-height:1.2;max-width:100%;overflow-wrap:anywhere;">
          ${esc(name)}
        </div>
      </div>
    `;
  }

  // ===== WINDOW CONTENT =====

  const html = `
    <div style="
      background:#10141b;
      padding:12px;
      border-radius:7px;
      color:#cbd5e1;
      font-family:Arial,sans-serif;
    ">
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
    </div>
  `;

  await closeMinimap();

  // A newer render started while we were closing the old window
  if (myToken !== renderToken) return;

  const width = mapWidth + 50;

  const app = new RoomMinimap(
    {
      id: APP_ID,
      position: {
        top: 20,
        left: window.innerWidth - width,
        width,
        height: "auto"
      },
      window: {
        resizable: true,
        minimizable: true
      }
    },
    html,
    group.title
  );

  currentApp = app;
  await app.render({ force: true });
}

// ===== INIT: window class + API =====

Hooks.once("init", () => {
  const { ApplicationV2 } = foundry.applications.api;

  RoomMinimap = class RoomMinimap extends ApplicationV2 {
    constructor(options, html, title) {
      super(options);
      this._mmHtml = html;
      this._mmTitle = title;
    }

    get title() {
      return this._mmTitle;
    }

    async _renderHTML(context, options) {
      return this._mmHtml;
    }

    _replaceHTML(result, content, options) {
      content.innerHTML = result;
    }

    async _onRender(context, options) {
      await super._onRender?.(context, options);
      this.element.style.background = "#10141b";
      this.element.style.border = "1px solid #3a4658";
    }
  };

  const module = game.modules.get(MODULE_ID);

  module.api = {
    /**
     * GM only. Stores the minimap config and the active place on the scene.
     * Every client reacts to the scene update and opens/updates/closes the window.
     */
    async setActive(choice, config, scene = canvas.scene) {
      if (!game.user.isGM) {
        throw new Error("Room Minimap: only the GM can change the active place.");
      }
      if (!scene) throw new Error("Room Minimap: no active scene.");

      await scene.update({
        [`flags.${MODULE_ID}.${FLAG_CONFIG}`]: JSON.stringify(config),
        [`flags.${MODULE_ID}.${FLAG_ACTIVE}`]: choice
      });
    },

    /** GM only. Removes the minimap from every client for this scene. */
    async clear(scene = canvas.scene) {
      if (!game.user.isGM) return;
      if (!scene) return;
      await scene.update({
        [`flags.${MODULE_ID}.-=${FLAG_ACTIVE}`]: null
      });
    },

    /** Any client. Redraws the minimap for the viewed scene. */
    refresh() {
      return renderMinimap(canvas.scene);
    }
  };
});

// ===== SYNC HOOKS (run on every client) =====

// Reload, late join, or scene change
Hooks.on("canvasReady", canvas => {
  renderMinimap(canvas.scene);
});

// GM changed the place
Hooks.on("updateScene", (scene, changes) => {
  if (scene.id !== canvas.scene?.id) return;
  if (!foundry.utils.hasProperty(changes, `flags.${MODULE_ID}`)) return;
  renderMinimap(scene);
});
