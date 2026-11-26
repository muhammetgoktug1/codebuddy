// Components
import PixelFrame from "@/components/PixelFrame";
import PixelIcon from "@/components/PixelIcon";

// Utils
import { cx } from "@/utils/shortcuts";

// Styles
import Styles from "./styles.module.scss";

const Bubble = ({ kind, text, className }) => (
  <div className={cx(Styles.bubble, className)}>
    <PixelFrame innerClassName={cx(Styles.body, !text && Styles.iconOnly)}>
      <PixelIcon kind={kind} />
      {text && <span>{text}</span>}
    </PixelFrame>
    <span className={Styles.tail} />
  </div>
);

export default Bubble;
