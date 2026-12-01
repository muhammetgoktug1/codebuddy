// Components
import PixelFrame from "@/components/PixelFrame";
import StatusDot from "@/components/StatusDot";
import IconButton from "@/components/IconButton";

// Utils
import { accent } from "@/utils/palette";

// Styles
import Styles from "../styles.module.scss";

const STATUS = { idle: "idle", working: "working", waiting: "waiting" };

// a chat panel the way the app pops it over a buddy; line marks are drawn pixels, never text glyphs
const ChatMock = ({ buddy, left, bottom, width, tail, onClose }) => (
  <div className={Styles.chat} style={{ left, bottom, width, "--buddy": accent(buddy.color), "--tail": `${tail}px` }}>
    <PixelFrame className={Styles.chatWindow} innerClassName={Styles.chatInner}>
      <header className={Styles.chatHeader}>
        <StatusDot state={buddy.state} size={8} />
        <b>{buddy.name}</b>
        <small>{buddy.cwd}</small>
        <em className={Styles[buddy.state]}>{STATUS[buddy.state]}</em>
        <IconButton icon="minimize" label="Minimize" onClick={onClose} />
      </header>
      <div className={Styles.chatBody}>
        {buddy.lines.map(({ mark, text, path }) => (
          <p key={text} className={Styles.line}>
            <i className={Styles[mark]} />
            {text} {path && <span className={Styles.dim}>{path}</span>}
          </p>
        ))}
      </div>
    </PixelFrame>
    <span className={Styles.chatTail} />
  </div>
);

export default ChatMock;
