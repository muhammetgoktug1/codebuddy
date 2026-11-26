// Utils
import { cx } from "@/utils/shortcuts";

// Styles
import Styles from "./styles.module.scss";

// buddy-colored dot: blinks while working, blinks yellow while waiting
const StatusDot = ({ state, size = 6 }) => (
  <span className={cx(Styles.dot, Styles[state])} style={{ width: size, height: size }} />
);

export default StatusDot;
