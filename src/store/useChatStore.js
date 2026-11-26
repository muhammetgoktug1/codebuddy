import { create } from "zustand";

// state of one chat panel: Claude's status and where the tail points (x within the panel)
const useChatStore = create((set) => ({
  status: "idle",
  anchor: 380,

  setStatus: (status) => set({ status }),
  setAnchor: (anchor) => set({ anchor }),
}));

export default useChatStore;
