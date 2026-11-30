import { useRef } from "react";

// Utils
import { COLORS } from "@/utils/palette";
import { cx } from "@/utils/shortcuts";

// Styles
import Styles from "./styles.module.scss";

const ColorPicker = ({ color, onChange }) => {
  const input = useRef();
  const custom = !COLORS.includes(color);

  const openCustom = () => {
    input.current.value = color;
    input.current.click();
  };

  return (
    <div className={Styles.swatches}>
      {COLORS.map((c) => (
        <button
          key={c}
          type="button"
          aria-label={c}
          className={cx(Styles.swatch, c === color && Styles.selected)}
          style={{ background: c }}
          onClick={() => onChange(c)}
        />
      ))}
      <button type="button" aria-label="Custom color" className={cx(Styles.swatch, Styles.rainbow, custom && Styles.selected)} onClick={openCustom} />
      <input ref={input} type="color" tabIndex={-1} className={Styles.colorInput} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
};

export default ColorPicker;
