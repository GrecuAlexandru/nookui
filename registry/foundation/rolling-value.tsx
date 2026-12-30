"use client";

import { useState } from "react";
import s from "./rolling-value.module.css";

// Render the host's formatted string verbatim. Key numeric columns from
// the right so carrying 99 into 100 doesn't reanimate the unit suffix.
export function RollingValue({ value, text }: { value: number; text: string }) {
  const [frame, setFrame] = useState({ value, text, from: "", down: false });
  if (text !== frame.text)
    setFrame({ value, text, from: frame.text, down: value < frame.value });
  const old = Array.from(frame.from).filter((c) => /\p{Nd}/u.test(c));
  const chars = Array.from(text);
  let column = chars.filter((c) => /\p{Nd}/u.test(c)).length;
  return (
    <span className={s.value} data-down={frame.down}>
      {chars.map((char) => {
        if (!/\p{Nd}/u.test(char)) return char;
        const place = column--;
        const from = old.at(-place);
        return (
          <span key={place} className={s.column}>
            <span key={char} data-before={from !== char ? from : undefined}>
              {char}
            </span>
          </span>
        );
      })}
    </span>
  );
}
