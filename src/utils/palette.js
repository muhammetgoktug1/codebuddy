export const COLORS = ["#D97757", "#5B8DEF", "#4CBF7A", "#A174E8", "#E86FA8", "#E8C547", "#3FC1C9", "#E5534B"];

// the admin buddy is painted in a moving rainbow; CSS accents (borders, cursor) need one real color for it
export const RAINBOW = "rainbow";
export const accent = (color) => (color === RAINBOW ? "#A174E8" : color);

export const STATUS_LABEL = { idle: "idle", working: "working", waiting: "waiting" };
