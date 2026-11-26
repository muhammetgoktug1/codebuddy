import { useEffect, useRef } from "react";
import "@xterm/xterm/css/xterm.css";

// Utils
import { send, on, pathForFile } from "@/utils/bridge";
import { escapePath } from "@/utils/shortcuts";

// Styles
import Styles from "../styles.module.scss";

// Shift+Enter sends ESC+CR, the sequence Claude Code reads as a newline (what /terminal-setup configures)
const shiftEnter = (e) => {
  if (e.key !== "Enter" || !e.shiftKey) return true;
  if (e.type === "keydown") send("pty-input", "\x1b\r");
  return false;
};

const setup = async (el, color) => {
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
  term.attachCustomKeyEventHandler(shiftEnter);

  const resize = () => {
    fit.fit();
    send("pty-resize", { cols: term.cols, rows: term.rows });
  };

  // dropped files are pasted (not typed) like in a real terminal, so image paths become [Image #N]
  const drop = (e) => {
    e.preventDefault();
    const paths = [...e.dataTransfer.files].map(pathForFile).filter(Boolean);
    if (!paths.length) return;
    term.paste(`${paths.map(escapePath).join(" ")} `);
    term.focus();
  };
  const dragOver = (e) => e.preventDefault();
  const focus = () => term.focus();

  const dataSub = term.onData((data) => send("pty-input", data));
  const offPty = on("pty-data", (data) => term.write(data));
  window.addEventListener("resize", resize);
  window.addEventListener("focus", focus);
  document.addEventListener("dragover", dragOver);
  document.addEventListener("drop", drop);

  resize();
  term.focus();
  send("chat-ready");

  return () => {
    dataSub.dispose();
    offPty();
    window.removeEventListener("resize", resize);
    window.removeEventListener("focus", focus);
    document.removeEventListener("dragover", dragOver);
    document.removeEventListener("drop", drop);
    term.dispose();
  };
};

const TerminalView = ({ color }) => {
  const el = useRef();

  useEffect(() => {
    const teardown = setup(el.current, color);
    return () => {
      teardown.then((dispose) => dispose());
    };
  }, [color]);

  return <div ref={el} className={Styles.term} />;
};

export default TerminalView;
