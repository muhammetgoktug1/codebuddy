// Utils
import { cx } from "@/utils/shortcuts";

// Styles
import Styles from "./styles.module.scss";

const SEGMENTS = 10;

// HP = context left: drains in the buddy's color as the conversation fills Claude's context window
const HpBar = ({ used }) => {
  const hp = Math.max(0, 100 - used);
  const filled = Math.ceil((hp / 100) * SEGMENTS);
  const level = hp > 50 ? Styles.high : hp > 20 ? Styles.mid : Styles.low;

  return (
    <div className={Styles.hp} role="meter" aria-label="Context left" aria-valuenow={Math.round(hp)} aria-valuemin={0} aria-valuemax={100}>
      {Array.from({ length: SEGMENTS }, (_, i) => (
        <span key={i} className={cx(Styles.cell, i < filled && level)} />
      ))}
    </div>
  );
};

export default HpBar;
