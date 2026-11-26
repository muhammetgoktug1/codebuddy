// Components
import StatusDot from "@/components/StatusDot";
import IconButton from "@/components/IconButton";

// Store
import useChatStore from "@/store/useChatStore";

// Utils
import { send } from "@/utils/bridge";
import { STATUS_LABEL } from "@/utils/palette";
import { cx } from "@/utils/shortcuts";

// Styles
import Styles from "../styles.module.scss";

const ChatHeader = ({ name, cwd }) => {
  const status = useChatStore((state) => state.status);

  // only hides the panel (and its terminals); the session keeps working
  const minimize = () => send("close-chat");

  return (
    <header className={Styles.header}>
      <StatusDot state={status} size={8} />
      <span className={Styles.name}>{name}</span>
      <span className={Styles.cwd}>{cwd}</span>
      <span className={cx(Styles.status, Styles[status])}>{STATUS_LABEL[status]}</span>
      <IconButton icon="minimize" label="Minimize" onClick={minimize} />
    </header>
  );
};

export default ChatHeader;
