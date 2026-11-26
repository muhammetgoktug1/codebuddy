import { useEffect } from "react";

// Store
import useCharacterStore from "@/store/useCharacterStore";

// Utils
import { on } from "@/utils/bridge";

// the one place where main-process events reach the buddy window's store
const useCharacterSync = () => {
  const setPose = useCharacterStore((state) => state.setPose);
  const showBubble = useCharacterStore((state) => state.showBubble);

  useEffect(() => {
    const offPose = on("pose", setPose);
    const offBubble = on("bubble", showBubble);
    return () => {
      offPose();
      offBubble();
    };
  }, [setPose, showBubble]);
};

export default useCharacterSync;
