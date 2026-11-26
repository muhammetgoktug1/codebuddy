"use client";

import { useEffect } from "react";

// Components
import PixelFrame from "@/components/PixelFrame";
import StatusDot from "@/components/StatusDot";
import IconButton from "@/components/IconButton";

// Partials
import BuddyForm from "./partials/BuddyForm";

// Store
import useNewBuddyStore from "@/store/useNewBuddyStore";

// Utils
import { send } from "@/utils/bridge";
import { COLORS } from "@/utils/palette";
import { randomItem } from "@/utils/shortcuts";

// Styles
import Styles from "./styles.module.scss";

const NewBuddyPage = () => {
  const color = useNewBuddyStore((state) => state.color);
  const setColor = useNewBuddyStore((state) => state.setColor);

  const close = () => send("close-new");

  useEffect(() => {
    // random starting color picked on the client (the page is prerendered with the first one)
    setColor(randomItem(COLORS));
    const escape = (e) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [setColor]);

  return (
    <main className={Styles.stage} style={{ "--buddy": color }}>
      <PixelFrame className={Styles.panel} innerClassName={Styles.inner}>
        <header className={Styles.header}>
          <StatusDot size={8} />
          <h1 className={Styles.title}>New buddy</h1>
          <IconButton icon="close" label="Close" onClick={close} />
        </header>
        <BuddyForm />
      </PixelFrame>
    </main>
  );
};

export default NewBuddyPage;
