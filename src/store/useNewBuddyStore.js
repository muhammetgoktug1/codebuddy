import { create } from "zustand";

// Utils
import { COLORS } from "@/utils/palette";

const useNewBuddyStore = create((set) => ({
  name: "",
  cwd: "",
  color: COLORS[0],
  resume: false,

  setName: (name) => set({ name }),
  setCwd: (cwd) => set((state) => ({ cwd, name: state.name.trim() ? state.name : cwd.split("/").pop() })),
  setColor: (color) => set({ color }),
  setResume: (resume) => set({ resume }),
}));

export default useNewBuddyStore;
