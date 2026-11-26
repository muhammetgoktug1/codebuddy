"use client";

import { Suspense } from "react";

// Components
import PixelFrame from "@/components/PixelFrame";

// Partials
import ChatHeader from "./partials/ChatHeader";
import TerminalView from "./partials/TerminalView";

// Hooks
import useQuery from "@/hooks/useQuery";
import useChatSync from "@/hooks/useChatSync";

// Store
import useChatStore from "@/store/useChatStore";

// Styles
import Styles from "./styles.module.scss";

// the chat panel pops up above its buddy; the tail points down at the buddy's head
const ChatView = () => {
  const { name, cwd, color } = useQuery();
  const anchor = useChatStore((state) => state.anchor);
  useChatSync();

  return (
    <main className={Styles.stage} style={{ "--buddy": color, "--tail": `${anchor}px` }}>
      <PixelFrame className={Styles.panel} innerClassName={Styles.inner}>
        <ChatHeader name={name} cwd={cwd} />
        <TerminalView color={color} />
      </PixelFrame>
      <span className={Styles.tail} />
    </main>
  );
};

const ChatPage = () => (
  <Suspense>
    <ChatView />
  </Suspense>
);

export default ChatPage;
