// Components
import IconButton from "@/components/IconButton";

// Store
import useChatStore from "@/store/useChatStore";

// Utils
import { send } from "@/utils/bridge";

// Styles
import Styles from "../styles.module.scss";

// hangs off the panel's right edge and opens the buddy's terminal; while it's open the tab steps aside
// (the terminal's own × closes it)
const TerminalTab = () => {
  const shellOpen = useChatStore((state) => state.shellOpen);

  if (shellOpen) return null;

  return (
    <div className={Styles.terminalTab}>
      <IconButton icon="terminal" label="Show terminal" className={Styles.tabButton} onClick={() => send("toggle-shell")} />
    </div>
  );
};

export default TerminalTab;
