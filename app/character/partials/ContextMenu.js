import { useState } from "react";

// Components
import PixelFrame from "@/components/PixelFrame";

// Hooks
import useQuery from "@/hooks/useQuery";

// Store
import useCharacterStore from "@/store/useCharacterStore";

// Utils
import { send } from "@/utils/bridge";
import { cx } from "@/utils/shortcuts";

// Styles
import Styles from "../styles.module.scss";

// ending a session can't be undone, so it takes a second click
const MenuItems = () => {
  const [confirm, setConfirm] = useState(false);
  const closeMenu = useCharacterStore((state) => state.closeMenu);
  // the admin buddy can't be sent away
  const { admin } = useQuery();

  const openSettings = () => {
    closeMenu();
    send("open-settings");
  };

  const endSession = () => {
    if (!confirm) return setConfirm(true);
    send("end-session");
  };

  return (
    <>
      <button type="button" className={Styles.item} onClick={openSettings}>
        Settings
      </button>
      {!admin && (
      <button type="button" className={cx(Styles.item, Styles.danger, confirm && Styles.confirm)} onClick={endSession}>
        {confirm ? "Really bye?" : "Bye buddy"}
      </button>
      )}
    </>
  );
};

const ContextMenu = () => {
  const menuOpen = useCharacterStore((state) => state.menuOpen);
  const hoverEnter = useCharacterStore((state) => state.hoverEnter);
  const hoverLeave = useCharacterStore((state) => state.hoverLeave);

  if (!menuOpen) return null;

  return (
    <div className={Styles.menu} onMouseEnter={hoverEnter} onMouseLeave={hoverLeave}>
      <PixelFrame innerClassName={Styles.menuBody}>
        <MenuItems />
      </PixelFrame>
    </div>
  );
};

export default ContextMenu;
