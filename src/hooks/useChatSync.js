import { useEffect } from "react";

// Store
import useChatStore from "@/store/useChatStore";

// Utils
import { on } from "@/utils/bridge";

// the one place where main-process events reach the chat panel's store
const useChatSync = () => {
  const setStatus = useChatStore((state) => state.setStatus);
  const setAnchor = useChatStore((state) => state.setAnchor);
  const setShellOpen = useChatStore((state) => state.setShellOpen);

  useEffect(() => {
    const offStatus = on("status", setStatus);
    const offAnchor = on("anchor", setAnchor);
    const offShell = on("shell-state", setShellOpen);
    return () => {
      offStatus();
      offAnchor();
      offShell();
    };
  }, [setStatus, setAnchor, setShellOpen]);
};

export default useChatSync;
