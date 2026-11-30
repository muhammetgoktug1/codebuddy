"use client";

import { Suspense } from "react";

// Partials
import SpeechBubble from "./partials/SpeechBubble";
import ContextMenu from "./partials/ContextMenu";
import BuddyBody from "./partials/BuddyBody";

// Hooks
import useBuddy from "@/hooks/useBuddy";
import useCharacterSync from "@/hooks/useCharacterSync";

// Utils
import { accent } from "@/utils/palette";

// Styles
import Styles from "./styles.module.scss";

const CharacterView = () => {
  const { name, color, size } = useBuddy();
  const px = Number(size) || 5;
  useCharacterSync();

  return (
    <main className={Styles.stage} style={{ "--buddy": accent(color), "--grow": `${(px - 5) * 9}px` }}>
      <SpeechBubble />
      <ContextMenu />
      <BuddyBody name={name} color={color} px={px} />
    </main>
  );
};

const CharacterPage = () => (
  <Suspense>
    <CharacterView />
  </Suspense>
);

export default CharacterPage;
