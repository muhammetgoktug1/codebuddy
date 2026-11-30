import { useEffect, useState } from "react";

// Hooks
import useQuery from "@/hooks/useQuery";

// Utils
import { on } from "@/utils/bridge";

// the buddy's window params (?name=…&color=…&size=…), kept current when Settings changes them
const useBuddy = () => {
  const query = useQuery();
  const [live, setLive] = useState({});
  useEffect(() => on("buddy", setLive), []);
  return { ...query, ...live };
};

export default useBuddy;
