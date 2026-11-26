// Store
import useNewBuddyStore from "@/store/useNewBuddyStore";

// Utils
import { cx } from "@/utils/shortcuts";

// Styles
import Styles from "../styles.module.scss";

// starts the buddy with `claude --continue`: the folder's latest conversation
const ContinueToggle = () => {
  const resume = useNewBuddyStore((state) => state.resume);
  const setResume = useNewBuddyStore((state) => state.setResume);

  return (
    <label className={Styles.toggle}>
      <input type="checkbox" checked={resume} onChange={(e) => setResume(e.target.checked)} />
      <span className={cx(Styles.box, resume && Styles.checked)}>
        <svg viewBox="0 0 7 7" width="12" height="12" shapeRendering="crispEdges">
          <path d="M6 0h1v2H6zM5 2h1v1H5zM0 3h2v1H0zM4 3h1v1H4zM1 4h3v1H1zM2 5h1v1H2z" />
        </svg>
      </span>
      Continue last session
    </label>
  );
};

export default ContinueToggle;
