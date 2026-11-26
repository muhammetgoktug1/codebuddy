// Utils
import { cx } from "@/utils/shortcuts";

// Styles
import Styles from "./styles.module.scss";

// a panel with stepped corners, a border in the buddy color and a hard shadow
const PixelFrame = ({ className, innerClassName, children }) => (
  <div className={cx(Styles.shadow, className)}>
    <div className={Styles.frame}>
      <div className={cx(Styles.inner, innerClassName)}>{children}</div>
    </div>
  </div>
);

export default PixelFrame;
