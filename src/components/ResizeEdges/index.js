// Utils
import { send } from "@/utils/bridge";

// Styles
import Styles from "./styles.module.scss";

// pointer handlers that resize the chat row from one edge ("top", "left", "right", "top-left", "top-right");
// they only signal, main follows the cursor and lays out the chat (and the terminal beside it)
const resizeProps = (edge) => ({
  onPointerDown: (e) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    send("panel-resize-start", edge);
  },
  onPointerMove: (e) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) send("panel-resize");
  },
  // capture is also lost on release, so this is the one place a drag ends
  onLostPointerCapture: () => send("panel-resize-end"),
});

// invisible strips on a panel's edges, dragged like a window's; never the bottom, which stays on the buddy's head
const ResizeEdges = ({ edges }) => edges.map((edge) => <span key={edge} className={Styles[edge]} {...resizeProps(edge)} />);

export default ResizeEdges;
