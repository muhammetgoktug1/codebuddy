// Components
import NameTag from "@/components/NameTag";
import Sprite from "@/components/Sprite";

// Partials
import HpBar from "./HpBar";

// Hooks
import useFrame from "@/hooks/useFrame";

// Store
import useCharacterStore from "@/store/useCharacterStore";

// Styles
import Styles from "../styles.module.scss";

// the grabbable part: name tag + sprite. Press, drag, release = throw; release in place = click (main decides)
const BuddyBody = ({ name, color }) => {
  const frame = useFrame();
  const pose = useCharacterStore((state) => state.pose);
  const { hoverEnter, hoverLeave, startDrag, endDrag, openMenu } = useCharacterStore.getState();

  const pointerDown = (e) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    startDrag();
  };

  const pointerUp = (e) => {
    if (e.button !== 0) return;
    endDrag();
  };

  const contextMenu = (e) => {
    e.preventDefault();
    openMenu();
  };

  return (
    <div
      className={Styles.body}
      onMouseEnter={hoverEnter}
      onMouseLeave={hoverLeave}
      onPointerDown={pointerDown}
      onPointerUp={pointerUp}
      onContextMenu={contextMenu}
    >
      <HpBar />
      <NameTag name={name} state={pose.state} />
      <Sprite color={color} pose={pose} frame={frame} px={6} />
    </div>
  );
};

export default BuddyBody;
