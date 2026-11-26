import { app, BrowserWindow, Tray, Menu, Notification, ipcMain, dialog, screen, nativeImage } from "electron";
import http from "node:http";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pty from "node-pty";

import { registerAppScheme, serveApp, appUrl } from "./lib/protocol.js";

const dir = path.dirname(fileURLToPath(import.meta.url));
const preload = path.join(dir, "preload.cjs");

const CHAR_W = 160;
const CHAR_H = 130;
const CHAT_W = 760;
const CHAT_H = 520;
const FPS = 30;
const GRAVITY = 0.9;

const buddies = new Map();
let tray;
let newWin;
let hookPort;
let settingsFile;
let quitting = false;

// Claude Code hooks POST /<buddyId>/<event> to this server
const startHookServer = () =>
  new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const [, id, event] = req.url.split("/");
      res.end("ok");
      const buddy = buddies.get(id);
      if (!buddy) return;
      onHook(buddy, event);
    });
    server.listen(0, "127.0.0.1", () => resolve(server.address().port));
  });

const writeSettings = () => {
  const cmd = (event) => ({
    hooks: [{ type: "command", command: `curl -s -m 2 -X POST "http://127.0.0.1:$CODEBUDDY_PORT/$CODEBUDDY_ID/${event}" >/dev/null 2>&1 || true` }],
  });
  const settings = {
    hooks: {
      UserPromptSubmit: [cmd("working")],
      PostToolUse: [{ matcher: "*", ...cmd("working") }],
      Notification: [cmd("waiting")],
      Stop: [cmd("done")],
    },
  };
  settingsFile = path.join(app.getPath("userData"), "hooks.json");
  fs.writeFileSync(settingsFile, JSON.stringify(settings));
};

const onHook = (buddy, event) => {
  if (event === "working") return setState(buddy, "working");
  if (event === "waiting") {
    setState(buddy, "waiting");
    return announce(buddy, "waiting", "Waiting for you");
  }
  if (event !== "done") return;
  setState(buddy, "idle");
  announce(buddy, "done", "All done!");
};

const setState = (buddy, state) => {
  buddy.state = state;
  sendPose(buddy);
  buddy.chatWin.webContents.send("status", state);
  refreshTray();
};

const announce = (buddy, kind, text) => {
  if (buddy.chatWin.isVisible()) return;
  buddy.charWin.webContents.send("bubble", { kind, text });
  const n = new Notification({ title: buddy.name, body: text, silent: false });
  n.on("click", () => openChat(buddy));
  n.show();
};

const sendPose = (buddy) => {
  const { state, dir: facing, moving, airborne } = buddy;
  const mood = buddy.drag ? "grabbed" : buddy.mood;
  buddy.charWin.webContents.send("pose", { state, facing, moving, airborne, mood });
};

// full-screen Spaces hide the Dock, so the floor drops to the screen's bottom edge there
let fullscreen = false;

const watchSpaces = () => {
  // executables can't run from inside app.asar; the packaged build unpacks this one next to it
  const watcher = spawn(path.join(dir.replace("app.asar", "app.asar.unpacked"), "native", "spacewatch"));
  watcher.on("error", (err) => console.error("spacewatch unavailable, buddies stay above the Dock:", err.message));
  watcher.stdout.on("data", (data) => {
    fullscreen = data.toString().trim().split("\n").pop() === "fullscreen";
  });
  app.on("will-quit", () => watcher.kill());
};

const ground = () => {
  const display = screen.getPrimaryDisplay();
  const workArea = fullscreen ? display.bounds : display.workArea;
  return { left: workArea.x, right: workArea.x + workArea.width - CHAR_W, floor: workArea.y + workArea.height - CHAR_H, top: workArea.y };
};

// shortcut: buddies live on the primary display only; span all displays if people ask
const tick = (buddy) => {
  const { left, right, floor, top } = ground();
  const now = Date.now();
  const before = `${buddy.moving}${buddy.airborne}${buddy.mood}`;

  if (buddy.drag) followCursor(buddy, top, floor);
  if (!buddy.drag) fall(buddy, left, right, floor, now);

  // stay put under an open chat so the popover keeps pointing at us
  buddy.moving = buddy.state === "idle" && !buddy.drag && !buddy.menuOpen && !buddy.airborne && !buddy.vx && now > buddy.pauseUntil && !buddy.chatWin.isVisible();
  if (buddy.moving) walk(buddy, left, right, now);
  if (!buddy.moving && !buddy.drag) maybeEmote(buddy, now);

  buddy.x = Math.max(left, Math.min(buddy.x, right));
  buddy.charWin.setPosition(Math.round(buddy.x), Math.round(buddy.y));
  if (buddy.mood === "dizzy" && now > buddy.moodUntil) buddy.mood = "normal";
  if (before !== `${buddy.moving}${buddy.airborne}${buddy.mood}`) sendPose(buddy);
  if ((buddy.airborne || buddy.vx) && buddy.id === openId) layoutChat();
};

const followCursor = (buddy, top, floor) => {
  const p = screen.getCursorScreenPoint();
  const x = p.x - buddy.drag.offX;
  const y = Math.max(top, Math.min(p.y - buddy.drag.offY, floor));
  buddy.vx = x - buddy.x; // last frame's motion becomes the throw velocity
  buddy.vy = y - buddy.y;
  buddy.x = x;
  buddy.y = y;
  buddy.airborne = true;
  if (buddy.drag.moved || Math.hypot(p.x - buddy.drag.startX, p.y - buddy.drag.startY) <= 4) return;
  buddy.drag.moved = true;
  // a real drag clears the stage: every open chat closes (sessions keep running)
  buddies.get(openId)?.chatWin.hide();
};

const fall = (buddy, left, right, floor, now) => {
  buddy.vy += GRAVITY;
  buddy.y += buddy.vy;
  buddy.x += buddy.vx;
  if (buddy.x <= left || buddy.x >= right) buddy.vx = -buddy.vx * 0.6; // bounce off screen edges
  buddy.airborne = buddy.y < floor;
  if (buddy.airborne) return;
  buddy.y = floor;
  if (buddy.vy > 18) {
    buddy.mood = "dizzy";
    buddy.moodUntil = now + 1800;
    buddy.pauseUntil = now + 2500;
    say(buddy, "dizzy", "Ouch!", 1800);
  }
  buddy.vy = buddy.vy > 6 ? -buddy.vy * 0.35 : 0; // small bounce, then settle
  buddy.airborne = buddy.vy < 0;
  buddy.vx *= 0.8;
  if (Math.abs(buddy.vx) < 0.5) buddy.vx = 0;
};

// every now and then an idle buddy hums or shows some love
const maybeEmote = (buddy, now) => {
  if (buddy.state !== "idle" || buddy.airborne || now < buddy.nextEmote) return;
  buddy.nextEmote = now + 20000 + Math.random() * 40000;
  const [kind, text] = [["note", "la la"], ["heart", ""], ["note", ""], ["heart", "hi!"]][Math.floor(Math.random() * 4)];
  say(buddy, kind, text, 2200);
  buddy.vy = -7;
};

const say = (buddy, kind, text, ms) => buddy.charWin.webContents.send("bubble", { kind, text, ms });

const walk = (buddy, left, right, now) => {
  if (Math.abs(buddy.target - buddy.x) < 3) {
    buddy.target = left + Math.random() * (right - left);
    buddy.pauseUntil = now + 1000 + Math.random() * 4000;
    return;
  }
  const facing = buddy.target > buddy.x ? "right" : "left";
  if (facing !== buddy.dir) {
    buddy.dir = facing;
    sendPose(buddy);
  }
  buddy.x += facing === "right" ? 1.6 : -1.6;
  if (!buddy.airborne && Math.random() < 0.004) buddy.vy = -11;
};

// only one chat is open at a time: it pops up above its buddy, tail pointing at the buddy's head
let openId;

const layoutChat = () => {
  const buddy = buddies.get(openId);
  if (!buddy) return;
  const { workArea } = screen.getPrimaryDisplay();
  const center = buddy.x + CHAR_W / 2;
  const x = Math.round(Math.max(workArea.x + 8, Math.min(center - CHAT_W / 2, workArea.x + workArea.width - CHAT_W - 8)));
  const y = Math.round(Math.max(workArea.y, ground().floor + 52 - CHAT_H));
  buddy.chatWin.setPosition(x, y);
  buddy.chatWin.webContents.send("anchor", Math.round(Math.max(24, Math.min(center - x, CHAT_W - 32))));
};

const openChat = (buddy) => {
  const previous = buddies.get(openId);
  openId = buddy.id;
  if (previous && previous !== buddy) previous.chatWin.hide();
  layoutChat();
  buddy.chatWin.show();
  buddy.chatWin.focus();
};

const forgetChat = (buddy) => {
  if (openId === buddy.id) openId = undefined;
};

const toggleChat = (buddy) => {
  if (!buddy.chatWin.isVisible()) return openChat(buddy);
  buddy.chatWin.hide();
};

// strip the parent Claude session's markers when the app itself is launched from inside Claude Code
const INHERITED = ["CLAUDECODE", "CLAUDE_CODE_ENTRYPOINT", "CLAUDE_CODE_SESSION_ID", "CLAUDE_CODE_CHILD_SESSION", "CLAUDE_CODE_SESSION_ATTENDED", "CLAUDE_CODE_CHILD_NOTES_DIR", "CLAUDE_CODE_MESSAGING_SOCKET", "CLAUDE_CODE_MESSAGING_TOKEN", "CLAUDE_CODE_EXECPATH", "CLAUDE_PID"];
const childEnv = (id) => {
  const env = { ...process.env, CODEBUDDY_ID: id, CODEBUDDY_PORT: String(hookPort) };
  INHERITED.forEach((k) => delete env[k]);
  return env;
};

const createBuddy = ({ name, cwd, color, resume }) => {
  const id = Math.random().toString(36).slice(2, 10);
  const { left, right, floor } = ground();

  let proc;
  try {
    proc = pty.spawn(process.env.SHELL, ["-l", "-i", "-c", `exec claude --settings '${settingsFile}'${resume ? " --continue" : ""}`], {
      name: "xterm-256color",
      cols: 100,
      rows: 30,
      cwd,
      env: childEnv(id),
    });
  } catch (err) {
    dialog.showErrorBox("Could not start buddy", err.message);
    return;
  }

  const charWin = new BrowserWindow({
    width: CHAR_W,
    height: CHAR_H,
    transparent: true,
    frame: false,
    hasShadow: false,
    resizable: false,
    focusable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    webPreferences: { preload },
  });
  charWin.setAlwaysOnTop(true, "floating");
  charWin.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  charWin.setIgnoreMouseEvents(true, { forward: true });
  charWin.loadURL(appUrl("character", { id, name, color }));

  const chatWin = new BrowserWindow({
    width: CHAT_W,
    height: CHAT_H,
    title: name,
    show: false,
    frame: false,
    transparent: true,
    hasShadow: false,
    resizable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    webPreferences: { preload },
  });
  chatWin.setAlwaysOnTop(true, "floating");
  chatWin.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  chatWin.loadURL(appUrl("chat", { id, name, cwd: cwd.replace(app.getPath("home"), "~"), color }));
  // X only hides the window; the session keeps working in the background
  chatWin.on("close", (e) => {
    if (quitting) return;
    e.preventDefault();
    chatWin.hide();
  });
  chatWin.on("hide", () => forgetChat(buddy));

  const buddy = {
    id, name, cwd, color, proc, charWin, chatWin,
    state: "idle", dir: "right", moving: false, airborne: true,
    x: left + Math.random() * (right - left), y: floor - 200, vy: 0,
    target: 0, pauseUntil: Date.now() + 1500,
    vx: 0, drag: undefined, mood: "normal", moodUntil: 0, nextEmote: Date.now() + 15000,
    pending: [], ready: false,
  };
  buddy.target = buddy.x;
  buddies.set(id, buddy);

  proc.onData((data) => {
    if (chatWin.isDestroyed()) return; // late output while the app is quitting
    if (!buddy.ready) return buddy.pending.push(data);
    chatWin.webContents.send("pty-data", data);
  });
  proc.onExit(() => removeBuddy(buddy));

  buddy.timer = setInterval(() => tick(buddy), 1000 / FPS);
  charWin.webContents.once("did-finish-load", () => sendPose(buddy));
  openChat(buddy);
  refreshTray();
};

const removeBuddy = (buddy) => {
  if (!buddies.delete(buddy.id)) return;
  clearInterval(buddy.timer);
  if (quitting) return;
  buddy.charWin.destroy();
  buddy.chatWin.destroy();
  try { buddy.proc.kill(); } catch {}
  forgetChat(buddy);
  refreshTray();
};

const byEvent = (e) => [...buddies.values()].find((b) => b.charWin.webContents === e.sender || b.chatWin.webContents === e.sender);

ipcMain.on("chat-ready", (e) => {
  const buddy = byEvent(e);
  if (!buddy) return;
  buddy.ready = true;
  e.sender.send("status", buddy.state);
  if (buddy.id === openId) layoutChat(); // the first anchor may have been sent before the page listened
  buddy.pending.forEach((d) => e.sender.send("pty-data", d));
  buddy.pending = [];
});
ipcMain.on("pty-input", (e, data) => byEvent(e)?.proc.write(data));
ipcMain.on("pty-resize", (e, { cols, rows }) => byEvent(e)?.proc.resize(cols, rows));
ipcMain.on("mouse-through", (e, through) => byEvent(e)?.charWin.setIgnoreMouseEvents(through, { forward: true }));
ipcMain.on("toggle-chat", (e) => {
  const buddy = byEvent(e);
  if (!buddy) return;
  toggleChat(buddy);
});
ipcMain.on("close-chat", (e) => byEvent(e)?.chatWin.hide());
ipcMain.on("drag-start", (e) => {
  const buddy = byEvent(e);
  if (!buddy) return;
  const p = screen.getCursorScreenPoint();
  buddy.drag = { offX: p.x - buddy.x, offY: p.y - buddy.y, startX: p.x, startY: p.y, moved: false };
  sendPose(buddy);
});
// a release without movement is a click: hop and toggle the chat; otherwise it's a throw
ipcMain.on("drag-end", (e) => {
  const buddy = byEvent(e);
  if (!buddy?.drag) return;
  const { moved } = buddy.drag;
  buddy.drag = undefined;
  buddy.target = buddy.x;
  sendPose(buddy);
  if (moved) {
    if (Math.hypot(buddy.vx, buddy.vy) > 15) say(buddy, "note", "Wheee!", 1500);
    return;
  }
  buddy.vx = 0;
  buddy.vy = -12;
  toggleChat(buddy);
});
ipcMain.on("menu", (e, open) => {
  const buddy = byEvent(e);
  if (!buddy) return;
  buddy.menuOpen = open;
});
ipcMain.on("open-chat", (e) => {
  const buddy = byEvent(e);
  if (!buddy) return;
  openChat(buddy);
});
ipcMain.on("end-session", (e) => {
  const buddy = byEvent(e);
  if (!buddy) return;
  removeBuddy(buddy);
});

ipcMain.handle("pick-folder", async () => {
  const res = await dialog.showOpenDialog(newWin, { properties: ["openDirectory", "createDirectory"] });
  return res.canceled ? "" : res.filePaths[0];
});
ipcMain.on("close-new", () => newWin?.close());
ipcMain.on("create-buddy", (e, data) => {
  newWin?.close();
  createBuddy(data);
});

const openNewWindow = () => {
  if (newWin) return newWin.focus();
  newWin = new BrowserWindow({
    width: 440,
    height: 420,
    title: "New Buddy",
    frame: false,
    transparent: true,
    hasShadow: false,
    resizable: false,
    alwaysOnTop: true,
    webPreferences: { preload },
  });
  newWin.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  newWin.loadURL(appUrl("new"));
  newWin.on("closed", () => (newWin = undefined));
};

// menu bar icon drawn from the same pixel grid as the buddy (black = template mask)
const TRAY_GRID = ["..##########..", "..#.######.#..", "###.######.###", "##############", "..##########..", "...#.#..#.#...", "...#.#..#.#..."];
const trayIcon = () => {
  const w = 16, h = 16, top = 4;
  const buf = Buffer.alloc(w * h * 4);
  TRAY_GRID.forEach((row, y) => [...row].forEach((c, x) => {
    if (c !== "#") return;
    buf[((y + top) * w + x + 1) * 4 + 3] = 255;
  }));
  const img = nativeImage.createFromBitmap(buf, { width: w, height: h });
  img.setTemplateImage(true);
  return img;
};

const STATE_LABEL = { idle: "idle", working: "working", waiting: "waiting" };

const refreshTray = () => {
  const list = [...buddies.values()].map((b) => ({
    label: `${b.name} · ${STATE_LABEL[b.state]}`,
    click: () => openChat(b),
  }));
  tray.setTitle(` ${buddies.size}`);
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: "New buddy…", accelerator: "CommandOrControl+N", click: openNewWindow },
      ...(list.length ? [{ type: "separator" }, ...list] : []),
      { type: "separator" },
      { label: "Quit", click: () => app.quit() },
    ])
  );
};

app.on("before-quit", () => {
  quitting = true;
  buddies.forEach((b) => b.proc.kill());
});
app.on("window-all-closed", () => {}); // stay alive in the menu bar

registerAppScheme();

app.whenReady().then(async () => {
  serveApp(path.join(dir, "out"));
  app.dock.hide();
  hookPort = await startHookServer();
  watchSpaces();
  writeSettings();
  tray = new Tray(trayIcon());
  refreshTray();
  openNewWindow();
});
