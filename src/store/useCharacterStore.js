import { create } from "zustand";

// Utils
import { send } from "@/utils/bridge";

let leaveTimer;

// state of one buddy window: pose from the main process, speech bubble, right-click menu, drag
const useCharacterStore = create((set, get) => ({
  pose: { state: "idle", facing: "right", moving: false, airborne: false, mood: "normal" },
  bubble: { kind: "done", text: "", ms: 0, visible: false },
  menuOpen: false,
  dragging: false,
  // share of Claude's context window in use; unknown until the status line first reports it
  context: { known: false, used: 0 },

  setPose: (pose) => set({ pose }),
  setContext: (used) => set({ context: { known: true, used } }),
  showBubble: ({ kind, text, ms }) => set({ bubble: { kind, text, ms: ms || 6000, visible: true } }),
  hideBubble: () => set((state) => ({ bubble: { ...state.bubble, visible: false } })),

  openMenu: () => {
    set((state) => ({ menuOpen: true, bubble: { ...state.bubble, visible: false } }));
    send("menu", true);
  },
  closeMenu: () => {
    if (!get().menuOpen) return;
    set({ menuOpen: false });
    send("menu", false);
    send("mouse-through", true);
  },

  startDrag: () => {
    set({ dragging: true });
    send("drag-start");
  },
  endDrag: () => {
    if (!get().dragging) return;
    set({ dragging: false });
    send("drag-end");
  },

  // the window ignores the mouse except over the buddy and its menu
  hoverEnter: () => {
    clearTimeout(leaveTimer);
    send("mouse-through", false);
  },
  hoverLeave: () => {
    // a fast drag can outrun the window for a frame; keep the mouse until the drop
    if (get().dragging) return;
    if (!get().menuOpen) return send("mouse-through", true);
    // moving from the buddy up to the menu crosses a small gap, so close only after a grace period
    leaveTimer = setTimeout(get().closeMenu, 350);
  },
}));

export default useCharacterStore;
