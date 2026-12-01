// Components
import PixelIcon from "@/components/PixelIcon";
import Sprite from "@/components/Sprite";

// Partials
import Playground from "./Playground";
import { REPO, DOWNLOAD } from "./links";

// Styles
import Styles from "../styles.module.scss";

// what a buddy shows you, in the colors the app uses for it
const FACTS = [
  ["var(--buddy)", "Working", "it types on a tiny laptop while Claude works"],
  ["var(--wait)", "Waiting", "it calls you when Claude needs an answer"],
  ["var(--done)", "HP bar", "how much context is left in the conversation"],
  ["#5b8def", "Terminal", "its own shell in the same folder, next to the chat"],
];

const Hero = () => (
  <main className={Styles.hero}>
    <nav className={Styles.nav}>
      <span className={Styles.brand}>
        <Sprite color="#D97757" pose={{ facing: "front" }} px={2} />
        CodeBuddy
      </span>
      <div className={Styles.navLinks}>
        <a href={`${REPO}/releases`}>Releases</a>
        <a href={REPO}>
          <PixelIcon kind="github" size={14} />
          GitHub
        </a>
      </div>
    </nav>

    <div className={Styles.copy}>
      <h1 className={Styles.title}>
        CODE<span>BUDDY</span>
      </h1>
      <p className={Styles.tagline}>
        Pixel buddies for your Claude Code sessions. Each one runs a real claude in its own folder, walks along the bottom of your
        Mac&apos;s screen, and opens a full Claude Code chat when you click it.
      </p>
      <div className={Styles.actions}>
        <a className={Styles.download} href={DOWNLOAD}>
          Download for Mac
        </a>
        <a className={Styles.ghost} href={REPO}>
          <PixelIcon kind="github" size={14} />
          Source
        </a>
      </div>
      <p className={Styles.meta}>Apple Silicon &middot; needs Claude Code &middot; first launch: right-click, Open</p>
      <ul className={Styles.facts}>
        {FACTS.map(([color, term, text]) => (
          <li key={term}>
            <i style={{ background: color }} />
            <b>{term}</b>
            <span>{text}</span>
          </li>
        ))}
      </ul>
    </div>

    <Playground />
  </main>
);

export default Hero;
