import { useEffect, useState } from "react";

// animation frame counter for the sprite (walk cycle, typing, blinking)
const useFrame = (ms = 160) => {
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setFrame((f) => f + 1), ms);
    return () => clearInterval(timer);
  }, [ms]);

  return frame;
};

export default useFrame;
