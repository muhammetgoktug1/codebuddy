// Partials
import ColorPicker from "./ColorPicker";
import ContinueToggle from "./ContinueToggle";

// Store
import useNewBuddyStore from "@/store/useNewBuddyStore";

// Utils
import { send, invoke } from "@/utils/bridge";
import { cx } from "@/utils/shortcuts";

// Styles
import Styles from "../styles.module.scss";

const BuddyForm = () => {
  const name = useNewBuddyStore((state) => state.name);
  const cwd = useNewBuddyStore((state) => state.cwd);
  const setName = useNewBuddyStore((state) => state.setName);
  const setCwd = useNewBuddyStore((state) => state.setCwd);
  const ready = name.trim() && cwd;

  const pickFolder = async () => {
    const folder = await invoke("pick-folder");
    if (!folder) return;
    setCwd(folder);
  };

  const submit = (e) => {
    e.preventDefault();
    if (!ready) return;
    const { color, resume } = useNewBuddyStore.getState();
    send("create-buddy", { name: name.trim(), cwd, color, resume });
  };

  return (
    <form className={Styles.form} onSubmit={submit}>
      <label className={Styles.label} htmlFor="name">
        Name
      </label>
      <div className={Styles.field}>
        <input id="name" type="text" placeholder="e.g. Cloud" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
      </div>

      <label className={Styles.label} htmlFor="cwd">
        Working folder
      </label>
      <div className={Styles.row}>
        <div className={Styles.field}>
          <input id="cwd" type="text" placeholder="Pick a folder…" value={cwd} onClick={pickFolder} readOnly />
        </div>
        <button type="button" className={Styles.button} onClick={pickFolder}>
          Choose
        </button>
      </div>

      <label className={Styles.label}>Color</label>
      <ColorPicker />

      <ContinueToggle />

      <button className={cx(Styles.button, Styles.create)} disabled={!ready}>
        Create
      </button>
    </form>
  );
};

export default BuddyForm;
