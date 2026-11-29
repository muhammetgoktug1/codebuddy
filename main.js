import { app, BrowserWindow, Tray, Menu, Notification, ipcMain, dialog, screen, nativeImage, shell } from "electron";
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
const CHAR_H = 170;
const CHAT_W = 760;
const TAB_W = 40; // the "+" tab hangs off the chat panel's right edge, inside the chat window
const SHELL_MIN_W = 380; // initial size only; the terminal is laid out to half the screen
const WIN_GAP = 6;
const CHAT_H = 520;
const FPS = 30;
const GRAVITY = 0.9;

const buddies = new Map();
let tray;
let newWin;
let hookPort;
let settingsFile;
let quitting = false;
let savedFile;

// session ids end up in a shell command, so only plain uuid-like ids are accepted
const SESSION_ID = /^[0-9a-f-]{8,64}$/i;

// buddies survive a restart: name, folder, color and Claude session, so each one resumes its conversation
const saveBuddies = () => {
  const list = [...buddies.values()].map(({ name, cwd, color, sessionId }) => ({ name, cwd, color, sessionId }));
  fs.writeFileSync(savedFile, JSON.stringify(list, null, 2));
};

const restoreBuddies = () => {
  let list = [];
  try {
    list = JSON.parse(fs.readFileSync(savedFile, "utf8"));
  } catch {
    return false;
  }
  list.filter((b) => b?.name && b.cwd && fs.existsSync(b.cwd)).forEach((b) => createBuddy({ ...b, restoring: true }));
  return buddies.size > 0;
};

// Claude Code hooks (and the status line wrapper) POST /<buddyId>/<event> to this server
const startHookServer = () =>
  new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const [, id, event] = req.url.split("/");
      let body = "";
      req.on("data", (chunk) => (body += chunk));
      req.on("end", () => {
        res.end("ok");
        const buddy = buddies.get(id);
        if (!buddy) return;
        if (event === "status") return onStatusLine(buddy, body);
        // only hooks: the status line already reports a session before any message, and Claude doesn't save those
        rememberSession(buddy, body);
        onHook(buddy, event, body);
      });
    });
    server.listen(0, "127.0.0.1", () => resolve(server.address().port));
  });

const writeSettings = () => {
  const cmd = (event) => ({
    hooks: [{ type: "command", command: `curl -s -m 2 -X POST --data-binary @- "http://127.0.0.1:$CODEBUDDY_PORT/$CODEBUDDY_ID/${event}" >/dev/null 2>&1 || true` }],
  });
  const settings = {
    // only Claude Code's status line gets the real context usage, so it goes through statusline.sh
    statusLine: { type: "command", command: `sh '${writeStatusLineScript()}'`, padding: 0 },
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

// posts the status line JSON to the buddy (for its HP bar), then runs the user's own status line unchanged
const writeStatusLineScript = () => {
  const file = path.join(app.getPath("userData"), "statusline.sh");
  fs.writeFileSync(
    file,
    `input=$(cat)
printf '%s' "$input" | curl -s -m 1 -X POST --data-binary @- "http://127.0.0.1:$CODEBUDDY_PORT/$CODEBUDDY_ID/status" >/dev/null 2>&1 &
[ -n "$CODEBUDDY_STATUSLINE" ] && printf '%s' "$input" | sh -c "$CODEBUDDY_STATUSLINE"
exit 0
`
  );
  return file;
};

// shortcut: only the user-level ~/.claude/settings.json status line is chained; project-level ones are skipped
const userStatusLine = () => {
  try {
    const settings = JSON.parse(fs.readFileSync(path.join(app.getPath("home"), ".claude", "settings.json"), "utf8"));
    return settings.statusLine?.command || "";
  } catch {
    return "";
  }
};

// hook and status line payloads carry Claude's session id; saved so the buddy can resume it after a restart
const rememberSession = (buddy, body) => {
  let sessionId;
  try {
    sessionId = JSON.parse(body).session_id;
  } catch {
    return;
  }
  if (!SESSION_ID.test(sessionId || "") || sessionId === buddy.sessionId) return;
  buddy.sessionId = sessionId;
  saveBuddies();
};

// context used, as Claude Code reports it to the status line; drives the HP bar over the buddy
const onStatusLine = (buddy, body) => {
  let used;
  try {
    used = JSON.parse(body).context_window?.used_percentage;
  } catch {
    return;
  }
  if (typeof used !== "number" || used === buddy.context) return;
  buddy.context = used;
  buddy.charWin.webContents.send("context", used);
};

// Claude also sends a Notification after sitting idle for a while ("Claude is waiting for your input");
// that one isn't a question for the user, so it must not flip a finished buddy to "waiting"
const isIdleReminder = (body) => {
  try {
    const { notification_type: type, message } = JSON.parse(body);
    return type === "idle_prompt" || /waiting for your input/i.test(message || "");
  } catch {
    return false;
  }
};

const onHook = (buddy, event, body) => {
  if (event === "working") return setState(buddy, "working");
  if (event === "waiting") {
    if (isIdleReminder(body)) return;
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
    const lines = data.toString().trim().split("\n");
    const space = lines.filter((l) => l !== "mouseup").pop();
    if (space) fullscreen = space === "fullscreen";
    // a release outside our windows (e.g. over the menu bar) never reaches the buddy, so the helper reports it
    if (lines.includes("mouseup")) buddies.forEach(endDrag);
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
  if (buddy.charWin.isDestroyed()) return;
  const { left, right, floor, top } = ground();
  const now = Date.now();
  const before = `${buddy.moving}${buddy.airborne}${buddy.mood}`;

  if (buddy.drag) followCursor(buddy, top, floor);
  if (!buddy.drag) fall(buddy, left, right, floor, now);

  // stay put under an open chat so the popover keeps pointing at us
  buddy.moving = buddy.state === "idle" && !buddy.drag && !buddy.menuOpen && !buddy.hovered && !buddy.airborne && !buddy.vx && now > buddy.pauseUntil && !buddy.chatWin.isVisible();
  if (buddy.moving) walk(buddy, left, right, now);
  if (!buddy.moving && !buddy.drag) maybeEmote(buddy, now);

  buddy.x = Math.max(left, Math.min(buddy.x, right));
  buddy.charWin.setPosition(Math.round(buddy.x), Math.round(buddy.y));
  if (buddy.mood !== "normal" && now > buddy.moodUntil) buddy.mood = "normal";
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
  const open = buddies.get(openId);
  if (open) hideChat(open);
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

// chat alone: centered over the buddy, kept on screen
const soloRow = (center, left, right) => {
  const width = CHAT_W + TAB_W;
  return { chatX: Math.round(Math.max(left, Math.min(center - CHAT_W / 2, right - width))), chatW: width };
};

// chat + terminal: they split the screen in half, Claude always on the left and the terminal on the right
// (when the buddy sits on the right half, the chat's tail stops at the panel's right edge)
const splitRow = (left, right) => {
  const half = Math.floor((right - left - WIN_GAP) / 2);
  return { chatX: left, chatW: half, shellX: left + half + WIN_GAP, shellW: right - left - WIN_GAP - half };
};

const layoutChat = () => {
  const buddy = buddies.get(openId);
  if (!buddy) return;
  const { workArea } = screen.getPrimaryDisplay();
  const left = workArea.x + 8;
  const right = workArea.x + workArea.width - 8;
  const y = Math.round(Math.max(workArea.y, ground().floor + 92 - CHAT_H));
  const center = buddy.x + CHAR_W / 2;
  const shellOpen = Boolean(buddy.shell?.visible);
  const row = shellOpen ? splitRow(left, right) : soloRow(center, left, right);
  buddy.chatWin.setBounds({ x: row.chatX, y, width: row.chatW, height: CHAT_H });
  if (shellOpen) buddy.shell.win.setBounds({ x: row.shellX, y, width: row.shellW, height: CHAT_H });
  // the panel is the chat window minus the tab strip on its right (the tab is gone while the terminal is open)
  const panelW = row.chatW - (shellOpen ? 0 : TAB_W);
  buddy.chatWin.webContents.send("anchor", Math.round(Math.max(24, Math.min(center - row.chatX, panelW - 32))));
  buddy.chatWin.webContents.send("shell-state", shellOpen);
};

const openChat = (buddy) => {
  const previous = buddies.get(openId);
  openId = buddy.id;
  if (previous && previous !== buddy) hideChat(previous);
  layoutChat();
  if (buddy.shell?.visible) buddy.shell.win.showInactive();
  buddy.chatWin.show();
  buddy.chatWin.focus();
};

// the terminal hides with its chat and comes back with it
const forgetChat = (buddy) => {
  buddy.shell?.win.hide();
  if (openId === buddy.id) openId = undefined;
};

// the buddy's terminal: its own pixel window right of the chat, toggled by the tab on the chat's edge.
// Toggling only hides it, so the shell session survives; its × (or `exit`) really ends it.
const toggleShell = (buddy) => {
  if (!buddy.shell) return createShell(buddy);
  buddy.shell.visible = !buddy.shell.visible;
  layoutChat();
  if (!buddy.shell.visible) return buddy.shell.win.hide();
  buddy.shell.win.show();
};

const createShell = (buddy) => {
  const win = new BrowserWindow({
    type: "panel",
    width: SHELL_MIN_W,
    height: CHAT_H,
    show: false,
    frame: false,
    transparent: true,
    hasShadow: false,
    resizable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    webPreferences: { preload },
  });
  win.setAlwaysOnTop(true, "floating");
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  win.loadURL(appUrl("shell", { name: buddy.name, cwd: buddy.cwd.replace(app.getPath("home"), "~"), color: buddy.color }));
  win.on("blur", () => scheduleAutoHide(buddy));
  buddy.shell = { win, proc: undefined, visible: true };
  layoutChat();
  win.show();
};

const closeShell = (buddy) => {
  const { shell } = buddy;
  if (!shell) return;
  buddy.shell = undefined;
  try { shell.proc?.kill(); } catch {}
  if (!shell.win.isDestroyed()) shell.win.destroy();
  if (buddy.id === openId) layoutChat();
};

const toggleChat = (buddy) => {
  if (!buddy.chatWin.isVisible()) return openChat(buddy);
  hideChat(buddy);
};

const hideChat = (buddy) => buddy.chatWin.hide();

// clicking another app tucks the chat (and its terminal) away; moving between them doesn't
const scheduleAutoHide = (buddy) =>
  setTimeout(() => {
    if (quitting || !buddy.chatWin.isVisible()) return;
    const focused = BrowserWindow.getFocusedWindow();
    if (focused && (focused === buddy.chatWin || focused === buddy.shell?.win)) return;
    hideChat(buddy);
  }, 150);

// strip the parent Claude session's markers when the app itself is launched from inside Claude Code
const INHERITED = ["CLAUDECODE", "CLAUDE_CODE_ENTRYPOINT", "CLAUDE_CODE_SESSION_ID", "CLAUDE_CODE_CHILD_SESSION", "CLAUDE_CODE_SESSION_ATTENDED", "CLAUDE_CODE_CHILD_NOTES_DIR", "CLAUDE_CODE_MESSAGING_SOCKET", "CLAUDE_CODE_MESSAGING_TOKEN", "CLAUDE_CODE_EXECPATH", "CLAUDE_PID"];
const childEnv = (id) => {
  const env = { ...process.env, CODEBUDDY_ID: id, CODEBUDDY_PORT: String(hookPort), CODEBUDDY_STATUSLINE: userStatusLine() };
  INHERITED.forEach((k) => delete env[k]);
  return env;
};

const createBuddy = ({ name, cwd, color, resume, sessionId, restoring }) => {
  const id = Math.random().toString(36).slice(2, 10);
  const { left, right, floor } = ground();

  let proc;
  try {
    proc = pty.spawn(process.env.SHELL, ["-l", "-i", "-c", `exec claude --settings '${settingsFile}'${claudeResumeFlag({ resume, sessionId })}`], {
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

  // panel = NSPanel: opens over a full-screen app in the current Space instead of jumping to the desktop
  const chatWin = new BrowserWindow({
    type: "panel",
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
    hideChat(buddy);
  });
  chatWin.on("hide", () => forgetChat(buddy));
  chatWin.on("blur", () => scheduleAutoHide(buddy));

  const buddy = {
    id, name, cwd, color, proc, charWin, chatWin,
    state: "idle", dir: "right", moving: false, airborne: true,
    x: left + Math.random() * (right - left), y: floor - 200, vy: 0,
    target: 0, pauseUntil: Date.now() + 1500,
    shell: undefined, sessionId,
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
  if (!restoring) openChat(buddy);
  saveBuddies();
  refreshTray();
};

// Claude keeps each conversation at ~/.claude/projects/<folder>/<session id>.jsonl
const sessionSaved = (sessionId) => {
  const projects = path.join(app.getPath("home"), ".claude", "projects");
  try {
    return fs.readdirSync(projects).some((folder) => fs.existsSync(path.join(projects, folder, `${sessionId}.jsonl`)));
  } catch {
    return false;
  }
};

// restored buddies resume their own session (if Claude saved it); "Continue last session" picks the folder's latest
const claudeResumeFlag = ({ resume, sessionId }) => {
  if (SESSION_ID.test(sessionId || "") && sessionSaved(sessionId)) return ` --resume ${sessionId}`;
  return resume ? " --continue" : "";
};

const removeBuddy = (buddy) => {
  if (!buddies.delete(buddy.id)) return;
  clearInterval(buddy.timer);
  // quitting keeps the saved list so every buddy comes back next launch; ending a session forgets it
  if (quitting) return;
  saveBuddies();
  buddy.charWin.destroy();
  buddy.chatWin.destroy();
  try { buddy.proc.kill(); } catch {}
  closeShell(buddy);
  forgetChat(buddy);
  refreshTray();
};

const byEvent = (e) => [...buddies.values()].find((b) => b.charWin.webContents === e.sender || b.chatWin.webContents === e.sender);

// the buddy that owns a terminal window
const shellOwner = (e) => [...buddies.values()].find((b) => b.shell?.win.webContents === e.sender);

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
// the buddy window takes the mouse only while the cursor is over the buddy, which is also when it stops walking
ipcMain.on("mouse-through", (e, through) => {
  const buddy = byEvent(e);
  if (!buddy) return;
  buddy.hovered = !through;
  buddy.charWin.setIgnoreMouseEvents(through, { forward: true });
});
ipcMain.on("toggle-chat", (e) => {
  const buddy = byEvent(e);
  if (!buddy) return;
  toggleChat(buddy);
});
ipcMain.on("close-chat", (e) => {
  const buddy = byEvent(e);
  if (!buddy) return;
  hideChat(buddy);
});

ipcMain.on("toggle-shell", (e) => {
  const buddy = byEvent(e);
  if (!buddy) return;
  toggleShell(buddy);
});
// the terminal window reports its size once xterm is up; the shell starts at that size
ipcMain.on("shell-open", (e, { cols, rows }) => {
  const buddy = shellOwner(e);
  if (!buddy || buddy.shell.proc) return;
  const { shell } = buddy;
  try {
    shell.proc = pty.spawn(process.env.SHELL, ["-l"], { name: "xterm-256color", cols, rows, cwd: buddy.cwd, env: childEnv(buddy.id) });
  } catch (err) {
    dialog.showErrorBox("Could not open terminal", err.message);
    closeShell(buddy);
    return;
  }
  shell.proc.onData((data) => {
    if (!shell.win.isDestroyed()) shell.win.webContents.send("shell-data", data);
  });
  shell.proc.onExit(() => {
    if (quitting || buddy.shell !== shell) return;
    closeShell(buddy);
  });
});
ipcMain.on("shell-input", (e, data) => shellOwner(e)?.shell.proc?.write(data));
ipcMain.on("shell-resize", (e, { cols, rows }) => shellOwner(e)?.shell.proc?.resize(cols, rows));
ipcMain.on("shell-close", (e) => {
  const buddy = shellOwner(e);
  if (!buddy) return;
  closeShell(buddy);
});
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
  if (!buddy) return;
  endDrag(buddy);
});

const endDrag = (buddy) => {
  if (!buddy.drag) return;
  const { moved } = buddy.drag;
  buddy.drag = undefined;
  buddy.target = buddy.x;
  sendPose(buddy);
  if (moved) {
    if (Math.hypot(buddy.vx, buddy.vy) > 15) say(buddy, "note", "Wheee!", 1500);
    return;
  }
  // a click: no hop, just a quick glance left and right
  buddy.vx = 0;
  buddy.mood = "looking";
  buddy.moodUntil = Date.now() + 700;
  sendPose(buddy);
  toggleChat(buddy);
};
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
    type: "panel",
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
  buddies.forEach((b) => {
    // the 30fps movement timer would otherwise touch windows Electron is destroying ("Object has been destroyed")
    clearInterval(b.timer);
    b.proc.kill();
    b.shell?.proc?.kill();
  });
});
app.on("window-all-closed", () => {}); // stay alive in the menu bar

// links clicked in a terminal go to the user's own browser, not a bare Electron window
app.on("web-contents-created", (_, contents) => {
  contents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) shell.openExternal(url);
    return { action: "deny" };
  });
});

registerAppScheme();

// `npm start` keeps its own buddies and settings, apart from the installed app
if (!app.isPackaged) app.setPath("userData", `${app.getPath("userData")} Dev`);

app.whenReady().then(async () => {
  serveApp(path.join(dir, "out"));
  app.dock.hide();
  hookPort = await startHookServer();
  watchSpaces();
  writeSettings();
  tray = new Tray(trayIcon());
  savedFile = path.join(app.getPath("userData"), "buddies.json");
  refreshTray();
  if (!restoreBuddies()) openNewWindow();
});
