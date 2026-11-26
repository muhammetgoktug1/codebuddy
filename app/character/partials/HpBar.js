// Store
import useCharacterStore from "@/store/useCharacterStore";

// Utils
import { cx } from "@/utils/shortcuts";

// Styles
import Styles from "../styles.module.scss";

const SEGMENTS = 10;

// HP = context left: drains as the conversation fills Claude's context window
const HpBar = () => {
  const context = useCharacterStore((state) => state.context);

  if (!context.known) return null;

  const hp = Math.max(0, 100 - context.used);
  const filled = Math.ceil((hp / 100) * SEGMENTS);
  const level = hp > 50 ? Styles.hpHigh : hp > 20 ? Styles.hpMid : Styles.hpLow;

  return (
    <div className={Styles.hp} role="meter" aria-label="Context left" aria-valuenow={Math.round(hp)} aria-valuemin={0} aria-valuemax={100}>
      {Array.from({ length: SEGMENTS }, (_, i) => (
        <span key={i} className={cx(Styles.hpCell, i < filled && level)} />
      ))}
    </div>
  );
};

export default HpBar;
