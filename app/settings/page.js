"use client";

import { Suspense, useEffect, useState } from "react";

// Components
import PixelFrame from "@/components/PixelFrame";
import StatusDot from "@/components/StatusDot";
import IconButton from "@/components/IconButton";
import ColorPicker from "@/components/ColorPicker";
import Sprite from "@/components/Sprite";
import PixelIcon from "@/components/PixelIcon";

// Hooks
import useQuery from "@/hooks/useQuery";
import useFrame from "@/hooks/useFrame";

// Utils
import { send } from "@/utils/bridge";
import { accent } from "@/utils/palette";
import { cx } from "@/utils/shortcuts";

// Styles
import Form from "../new/styles.module.scss";
import Styles from "./styles.module.scss";

const REPO = "https://github.com/yasaricli/codebuddy";

const close = () => send("close-settings");

// the admin buddy's Settings show what CodeBuddy this is instead of name and color
const About = ({ version }) => (
  <div className={Styles.about}>
    <span className={Styles.version}>CodeBuddy v{version}</span>
    <a className={Styles.repo} href={REPO} target="_blank" rel="noreferrer">
      <PixelIcon kind="github" size={14} />
      yasaricli/codebuddy
    </a>
  </div>
);

const SettingsView = () => {
  const query = useQuery();
  const min = Number(query.min) || 3;
  const max = Number(query.max) || 8;
  const [name, setName] = useState(query.name || "");
  const [color, setColor] = useState(query.color || "#D97757");
  const [size, setSize] = useState(Number(query.size) || 5);
  const frame = useFrame();
  const changed = name.trim() !== query.name || color !== query.color || size !== Number(query.size);
  const ready = name.trim() && changed;

  useEffect(() => {
    const escape = (e) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, []);

  const submit = (e) => {
    e.preventDefault();
    if (!ready) return;
    send("update-buddy", { id: query.id, name: name.trim(), color, size });
  };

  return (
    <main className={Form.stage} style={{ "--buddy": accent(color) }}>
      <PixelFrame className={Form.panel} innerClassName={Form.inner}>
        <header className={Form.header}>
          <StatusDot size={8} />
          <h1 className={Form.title}>Settings</h1>
          <IconButton icon="close" label="Close" onClick={close} />
        </header>
        <form className={Form.form} onSubmit={submit}>
          <div className={Styles.preview}>
            <Sprite color={color} pose={{ moving: true }} frame={frame} px={size} />
          </div>

          {query.admin && <About version={query.version} />}
          {!query.admin && (
            <>
              <label className={Form.label} htmlFor="name">
                Name
              </label>
              <div className={Form.field}>
                <input id="name" type="text" maxLength={20} value={name} onChange={(e) => setName(e.target.value)} autoFocus />
              </div>

              <label className={Form.label}>Color</label>
              <ColorPicker color={color} onChange={setColor} />
            </>
          )}

          <label className={Form.label} htmlFor="size">
            Size
          </label>
          <input
            id="size"
            type="range"
            className={Styles.slider}
            min={min}
            max={max}
            step={1}
            value={size}
            onChange={(e) => setSize(Number(e.target.value))}
          />

          <button className={cx(Form.button, Form.create)} disabled={!ready}>
            Save
          </button>
        </form>
      </PixelFrame>
    </main>
  );
};

const SettingsPage = () => (
  <Suspense>
    <SettingsView />
  </Suspense>
);

export default SettingsPage;
