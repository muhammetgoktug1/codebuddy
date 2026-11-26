// Styles
import Styles from "./styles.module.scss";

const CloseButton = ({ onClick }) => (
  <button type="button" className={Styles.close} onClick={onClick} aria-label="Close">
    <svg viewBox="0 0 5 5" width="10" height="10" shapeRendering="crispEdges">
      <path d="M0 0h1v1H0zM4 0h1v1H4zM1 1h1v1H1zM3 1h1v1H3zM2 2h1v1H2zM1 3h1v1H1zM3 3h1v1H3zM0 4h1v1H0zM4 4h1v1H4z" />
    </svg>
  </button>
);

export default CloseButton;
