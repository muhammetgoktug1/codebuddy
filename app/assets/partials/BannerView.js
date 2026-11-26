// Components
import Sprite from "@/components/Sprite";
import Bubble from "@/components/Bubble";
import NameTag from "@/components/NameTag";
import PixelFrame from "@/components/PixelFrame";
import StatusDot from "@/components/StatusDot";

// Styles
import Styles from "../styles.module.scss";

const CAST = [
  { x: 120, color: "#5B8DEF", name: "API", say: ["done", "All done!"] },
  { x: 330, color: "#4CBF7A", name: "MOBILE", pose: { moving: true, facing: "left" } },
  { x: 560, color: "#E8C547", name: "DOCS", state: "waiting", say: ["waiting", "Waiting for you"] },
  { x: 790, color: "#A174E8", name: "INFRA", pose: { facing: "front" } },
  { x: 1010, color: "#D97757", name: "WEB", state: "working", pose: { state: "working" } },
];

// fake transcript; line marks are drawn pixels, never text glyphs
const LINES = [
  { mark: "prompt", text: "add a dark mode toggle to settings", path: "" },
  { mark: "ok", text: "Read", path: "src/app/settings/page.js" },
  { mark: "ok", text: "Update", path: "src/store/usePrefsStore.js" },
  { mark: "ok", text: "Update", path: "src/styles/main.scss" },
  { mark: "busy", text: "Wiring the toggle into the header", path: "" },
];

const ChatMock = () => (
  <div className={Styles.chat} style={{ "--buddy": "#D97757" }}>
    <PixelFrame className={Styles.chatPanel} innerClassName={Styles.chatInner}>
      <header className={Styles.chatHeader}>
        <StatusDot state="working" size={8} />
        <b>WEB</b>
        <small>~/projects/web</small>
        <em>working</em>
      </header>
      <div className={Styles.chatBody}>
        {LINES.map(({ mark, text, path }) => (
          <p key={text + path} className={Styles.line}>
            <i className={Styles[mark]} />
            {text} <span className={Styles.dim}>{path}</span>
          </p>
        ))}
      </div>
    </PixelFrame>
    <span className={Styles.chatTail} />
  </div>
);

const BannerView = () => (
  <div className={Styles.banner}>
    <h1 className={Styles.title}>
      CODE<span>BUDDY</span>
    </h1>
    <p className={Styles.tagline}>
      Your Claude Code sessions, alive on your desktop.
      <br />
      One pixel buddy per session &mdash; click to chat, toss them around.
    </p>
    <div className={Styles.floor} />
    {CAST.map(({ x, color, name, state, pose, say }) => (
      <div key={name} className={Styles.actor} style={{ left: x, "--buddy": color }}>
        {say && <Bubble kind={say[0]} text={say[1]} className={Styles.actorBubble} />}
        <NameTag name={name} state={state} />
        <Sprite color={color} pose={pose} px={7} />
      </div>
    ))}
    <ChatMock />
  </div>
);

export default BannerView;
