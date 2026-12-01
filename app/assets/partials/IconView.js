// Components
import Sprite from "@/components/Sprite";

// Styles
import Styles from "../styles.module.scss";

// the orange buddy hard at work behind its laptop, standing on the floor
const IconView = () => (
  <div className={Styles.icon}>
    <div className={Styles.iconFrame}>
      <div className={Styles.iconInner}>
        <div className={Styles.desk}>
          <Sprite color="#D97757" pose={{ state: "working", facing: "front" }} frame={0} px={20} />
        </div>
      </div>
    </div>
  </div>
);

export default IconView;
