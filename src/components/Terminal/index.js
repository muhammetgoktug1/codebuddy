import { useEffect, useRef } from "react";
import "@xterm/xterm/css/xterm.css";

// Utils
import { send, on, pathForFile } from "@/utils/bridge";
import { escapePath } from "@/utils/shortcuts";

// Styles
import Styles from "./styles.module.scss";

// Shift+Enter sends ESC+CR, the sequence Claude Code reads as a newline (what /terminal-setup configures)
const shiftEnter = (channel) => (e) => {
  if (e.key !== "Enter" || !e.shiftKey) return true;
  if (e.type === "keydown") send(`${channel}-input`, "\x1b\r");
  return false;
};

// one xterm wired to a pty in the main process over `${channel}-input|data|resize`
const setup = async (el, { color, channel, onReady, claude }) => {
  const [{ Terminal }, { FitAddon }] = await Promise.all([import("@xterm/xterm"), import("@xterm/addon-fit")]);
  const term = new Terminal({
    fontFamily: "Menlo, monospace",
    fontSize: 13,
    cursorBlink: true,
    macOptionIsMeta: true,
    theme: { background: "#1c1c22", cursor: color, cursorAccent: "#1c1c22", selectionBackground: `${color}55` },
  });
  const fit = new FitAddon();
  term.loadAddon(fit);
  term.open(el);
  if (claude) term.attachCustomKeyEventHandler(shiftEnter(channel));

  const resize = () => {
    fit.fit();
    send(`${channel}-resize`, { cols: term.cols, rows: term.rows });
  };

  // dropped files are pasted (not typed) like in a real terminal, so image paths become [Image #N] in Claude
  const drop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const paths = [...e.dataTransfer.files].map(pathForFile).filter(Boolean);
    if (!paths.length) return;
    term.paste(`${paths.map(escapePath).join(" ")} `);
    term.focus();
  };
  const focus = () => term.focus();

  const dataSub = term.onData((data) => send(`${channel}-input`, data));
  const offPty = on(`${channel}-data`, (data) => term.write(data));
  // follow the element, not the window: the layout around it can change size on its own
  const observer = new ResizeObserver(resize);
  observer.observe(el);
  el.addEventListener("drop", drop);
  if (claude) window.addEventListener("focus", focus);

  fit.fit();
  term.focus();
  onReady(term);

  return () => {
    dataSub.dispose();
    offPty();
    observer.disconnect();
    el.removeEventListener("drop", drop);
    window.removeEventListener("focus", focus);
    term.dispose();
  };
};

const Terminal = ({ color, channel, onReady, claude = false }) => {
  const el = useRef();

  useEffect(() => {
    const teardown = setup(el.current, { color, channel, onReady, claude });
    return () => {
      teardown.then((dispose) => dispose());
    };
  }, [color, channel, onReady, claude]);

  return <div ref={el} className={Styles.term} />;
};

export default Terminal;
