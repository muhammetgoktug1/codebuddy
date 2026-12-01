// the buddies on the hero floor; at = starting spot across the floor (0..1), used = share of context used,
// phone = one of the three that fit a phone-wide floor
export const CAST = [
  {
    name: "API", color: "#5B8DEF", state: "idle", used: 72, at: 0.04, say: ["done", "All done!"], cwd: "~/projects/api",
    lines: [
      { mark: "prompt", text: "add rate limiting to /login" },
      { mark: "ok", text: "Update", path: "src/routes/auth.js" },
      { mark: "ok", text: "Write", path: "src/middleware/limit.js" },
      { mark: "ok", text: "Bash", path: "npm test (42 passed)" },
      { mark: "done", text: "Done. /login allows 5 tries a minute." },
    ],
  },
  {
    name: "MOBILE", color: "#4CBF7A", state: "idle", used: 20, at: 0.2, cwd: "~/projects/mobile",
    lines: [
      { mark: "prompt", text: "why does the model picker open empty?" },
      { mark: "ok", text: "Read", path: "src/screens/Picker.js" },
      { mark: "ok", text: "Read", path: "src/store/useModels.js" },
      { mark: "busy", text: "The list loads after the sheet opens..." },
    ],
  },
  {
    name: "DOCS", color: "#E8C547", state: "waiting", used: 45, at: 0.36, phone: true, say: ["waiting", "Waiting for you"], cwd: "~/projects/docs",
    lines: [
      { mark: "prompt", text: "rewrite the install guide" },
      { mark: "ok", text: "Read", path: "docs/install.md" },
      { mark: "wait", text: "Allow Edit on docs/install.md?" },
      { mark: "blank", text: "1. Yes   2. No, tell Claude why" },
    ],
  },
  {
    name: "WEB", color: "#D97757", state: "working", used: 34, at: 0.62, phone: true, cwd: "~/projects/web",
    lines: [
      { mark: "prompt", text: "add a dark mode toggle to settings" },
      { mark: "ok", text: "Read", path: "src/app/settings/page.js" },
      { mark: "ok", text: "Update", path: "src/store/usePrefsStore.js" },
      { mark: "ok", text: "Update", path: "src/styles/main.scss" },
      { mark: "busy", text: "Wiring the toggle into the header" },
    ],
  },
  {
    name: "BUDDY", color: "rainbow", state: "idle", used: 8, at: 0.8, phone: true, cwd: "~",
    lines: [
      { mark: "prompt", text: "what's on my plate today?" },
      { mark: "ok", text: "Bash", path: "gh pr list --author @me" },
      { mark: "done", text: "Two PRs waiting for review, one failing CI." },
    ],
  },
  {
    name: "INFRA", color: "#A174E8", state: "idle", used: 88, at: 0.93, cwd: "~/projects/infra",
    lines: [
      { mark: "prompt", text: "bump node to 24 everywhere" },
      { mark: "ok", text: "Update", path: ".nvmrc" },
      { mark: "ok", text: "Update", path: "Dockerfile" },
      { mark: "busy", text: "Checking the CI images" },
    ],
  },
];
