"use client";

import { Suspense, useEffect, useState } from "react";

// Components
import PixelFrame from "@/components/PixelFrame";
import Terminal from "@/components/Terminal";
import IconButton from "@/components/IconButton";
import ResizeEdges from "@/components/ResizeEdges";

// Hooks
import useQuery from "@/hooks/useQuery";
import useBuddy from "@/hooks/useBuddy";

// Utils
import { send, on } from "@/utils/bridge";
import { accent } from "@/utils/palette";

// Styles
import Styles from "./styles.module.scss";

// the main process starts the shell once xterm knows its size
const openShell = (term) => send("shell-open", { cols: term.cols, rows: term.rows });

// × ends this terminal while others are open; the last one only hides and comes back as it was (exit ends it)
const closeShell = () => send("shell-hide");

// one more terminal: a second column on the right, or under this one; main offers each only while there's room
const splitRight = () => send("shell-new", "right");
const splitDown = () => send("shell-new", "down");

// a lone terminal's right edge sits on the screen's, so only its top and the split (its left edge) move;
// in a grid main sends each terminal the edges it really has on the group's outside
const EDGES = ["top", "left", "top-left"];

// a file dropped outside the terminal must not navigate the window away
const swallowDrop = (e) => e.preventDefault();

// one of a buddy's extra terminals, lined up right of its chat panel
const ShellView = () => {
  // the terminal keeps its first color: a new one would rebuild xterm and lose the scrollback
  const { color: termColor } = useQuery();
  const { name, cwd, color } = useBuddy();
  const [layout, setLayout] = useState({ edges: EDGES, right: false, down: false });

  useEffect(() => on("shell-layout", setLayout), []);

  useEffect(() => {
    document.addEventListener("dragover", swallowDrop);
    document.addEventListener("drop", swallowDrop);
    return () => {
      document.removeEventListener("dragover", swallowDrop);
      document.removeEventListener("drop", swallowDrop);
    };
  }, []);

  return (
    <main className={Styles.stage} style={{ "--buddy": accent(color) }}>
      <PixelFrame className={Styles.panel} innerClassName={Styles.inner}>
        <header className={Styles.header}>
          <svg className={Styles.prompt} viewBox="0 0 5 5" width="10" height="10" shapeRendering="crispEdges">
            <path d="M0 0h1v1H0zM1 1h1v1H1zM2 2h1v1H2zM1 3h1v1H1zM0 4h1v1H0z" />
          </svg>
          <span className={Styles.name}>{name}</span>
          <span className={Styles.cwd}>{cwd}</span>
          {layout.right && <IconButton icon="splitRight" label="Split right" onClick={splitRight} />}
          {layout.down && <IconButton icon="splitDown" label="Split down" onClick={splitDown} />}
          <IconButton icon="close" label="Close terminal" onClick={closeShell} />
        </header>
        <Terminal color={accent(termColor)} channel="shell" onReady={openShell} />
      </PixelFrame>
      <ResizeEdges edges={layout.edges} />
    </main>
  );
};

const ShellPage = () => (
  <Suspense>
    <ShellView />
  </Suspense>
);

export default ShellPage;
