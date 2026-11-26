// the buddy family: one color per mood, shared by the icon and the README images
export const MOODS = [
  { label: "IDLE", color: "#D97757", pose: { facing: "front" }, say: ["note", "la la"] },
  { label: "WALKING", color: "#5B8DEF", pose: { moving: true } },
  { label: "WORKING", color: "#4CBF7A", pose: { state: "working" } },
  { label: "WAITING", color: "#E8C547", pose: { state: "waiting", facing: "front" }, say: ["waiting", ""] },
  { label: "GRABBED", color: "#E86FA8", pose: { mood: "grabbed", airborne: true }, say: ["note", "Wheee!"] },
  { label: "DIZZY", color: "#A174E8", pose: { mood: "dizzy" }, say: ["dizzy", "Ouch!"] },
];

export const byLabel = (label) => MOODS.find((m) => m.label === label);
