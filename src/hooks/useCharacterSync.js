import { useEffect } from "react";

// Store
import useCharacterStore from "@/store/useCharacterStore";

// Utils
import { on } from "@/utils/bridge";

// the one place where main-process events reach the buddy window's store
const useCharacterSync = () => {
  const setPose = useCharacterStore((state) => state.setPose);
  const showBubble = useCharacterStore((state) => state.showBubble);
  const setContext = useCharacterStore((state) => state.setContext);

  useEffect(() => {
    const offPose = on("pose", setPose);
    const offBubble = on("bubble", showBubble);
    const offContext = on("context", setContext);
    return () => {
      offPose();
      offBubble();
      offContext();
    };
  }, [setPose, showBubble, setContext]);
};

export default useCharacterSync;
