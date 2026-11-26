import { create } from "zustand";

// state of one chat panel: Claude's status, where the tail points (x within the panel), and whether the buddy's terminal is open
const useChatStore = create((set) => ({
  status: "idle",
  anchor: 380,
  shellOpen: false,

  setStatus: (status) => set({ status }),
  setAnchor: (anchor) => set({ anchor }),
  setShellOpen: (shellOpen) => set({ shellOpen }),
}));

export default useChatStore;
