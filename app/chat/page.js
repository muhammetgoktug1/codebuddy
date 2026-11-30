"use client";

import { Suspense, useEffect } from "react";

// Components
import PixelFrame from "@/components/PixelFrame";
import Terminal from "@/components/Terminal";

// Partials
import ChatHeader from "./partials/ChatHeader";
import TerminalTab from "./partials/TerminalTab";

// Hooks
import useQuery from "@/hooks/useQuery";
import useBuddy from "@/hooks/useBuddy";
import useChatSync from "@/hooks/useChatSync";

// Store
import useChatStore from "@/store/useChatStore";

// Utils
import { send } from "@/utils/bridge";
import { accent } from "@/utils/palette";
import { cx } from "@/utils/shortcuts";

// Styles
import Styles from "./styles.module.scss";

// the main process flushes Claude's buffered output once this terminal exists
const chatReady = () => send("chat-ready");

// a file dropped outside the terminal must not navigate the window away
const swallowDrop = (e) => e.preventDefault();

// the chat panel pops up above its buddy; the tail points down at the buddy's head
const ChatView = () => {
  // the terminal keeps its first color: a new one would rebuild xterm and lose the scrollback
  const { color: termColor } = useQuery();
  const { name, cwd, color } = useBuddy();
  const anchor = useChatStore((state) => state.anchor);
  const shellOpen = useChatStore((state) => state.shellOpen);
  useChatSync();

  useEffect(() => {
    document.addEventListener("dragover", swallowDrop);
    document.addEventListener("drop", swallowDrop);
    return () => {
      document.removeEventListener("dragover", swallowDrop);
      document.removeEventListener("drop", swallowDrop);
    };
  }, []);

  return (
    <main className={cx(Styles.stage, !shellOpen && Styles.withTab)} style={{ "--buddy": accent(color), "--tail": `${anchor}px` }}>
      <PixelFrame className={Styles.panel} innerClassName={Styles.inner}>
        <ChatHeader name={name} cwd={cwd} />
        <Terminal color={accent(termColor)} channel="pty" onReady={chatReady} claude />
      </PixelFrame>
      <span className={Styles.tail} />
      <TerminalTab />
    </main>
  );
};

const ChatPage = () => (
  <Suspense>
    <ChatView />
  </Suspense>
);

export default ChatPage;
