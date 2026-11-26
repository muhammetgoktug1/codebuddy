// Components
import StatusDot from "@/components/StatusDot";

// Styles
import Styles from "./styles.module.scss";

const NameTag = ({ name, state }) => (
  <div className={Styles.shadow}>
    <div className={Styles.tag}>
      <StatusDot state={state} />
      {name}
    </div>
  </div>
);

export default NameTag;
