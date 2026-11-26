// Utils
import { ICONS } from "@/utils/sprite";

const PixelIcon = ({ kind, size = 14 }) => {
  const { fill, rows } = ICONS[kind];
  const cells = rows.flatMap((row, y) => [...row].map((c, x) => (c === "#" ? [x, y] : 0)).filter(Boolean));

  return (
    <svg viewBox="0 0 7 7" width={size} height={size} shapeRendering="crispEdges" fill={fill}>
      {cells.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" />
      ))}
    </svg>
  );
};

export default PixelIcon;
