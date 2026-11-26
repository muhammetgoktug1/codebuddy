// Components
import Sprite from "@/components/Sprite";

// Partials
import { byLabel } from "./moods";

// Styles
import Styles from "../styles.module.scss";

// the whole family on two shelves, the orange buddy front and center
const ROWS = [
  ["WALKING", "WORKING", "WAITING"],
  ["GRABBED", "IDLE", "DIZZY"],
];

const IconView = () => (
  <div className={Styles.icon}>
    <div className={Styles.iconFrame}>
      <div className={Styles.iconInner}>
        {ROWS.map((row) => (
          <div key={row.join()} className={Styles.shelf}>
            {row.map((label) => {
              const { color, pose } = byLabel(label);
              return <Sprite key={label} color={color} pose={pose} frame={label === "WORKING" ? 0 : 1} px={7} />;
            })}
          </div>
        ))}
      </div>
    </div>
  </div>
);

export default IconView;
