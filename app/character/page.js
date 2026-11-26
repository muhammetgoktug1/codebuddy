"use client";

import { Suspense } from "react";

// Partials
import SpeechBubble from "./partials/SpeechBubble";
import ContextMenu from "./partials/ContextMenu";
import BuddyBody from "./partials/BuddyBody";

// Hooks
import useQuery from "@/hooks/useQuery";
import useCharacterSync from "@/hooks/useCharacterSync";

// Styles
import Styles from "./styles.module.scss";

const CharacterView = () => {
  const { name, color } = useQuery();
  useCharacterSync();

  return (
    <main className={Styles.stage} style={{ "--buddy": color }}>
      <SpeechBubble />
      <ContextMenu />
      <BuddyBody name={name} color={color} />
    </main>
  );
};

const CharacterPage = () => (
  <Suspense>
    <CharacterView />
  </Suspense>
);

export default CharacterPage;
