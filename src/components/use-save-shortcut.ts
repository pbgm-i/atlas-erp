"use client";
import * as React from "react";

/** Raccourci clavier Ctrl+S / Cmd+S pour enregistrer un formulaire. */
export function useSaveShortcut(onSave: () => void, enabled = true) {
  const ref = React.useRef(onSave);
  React.useEffect(() => {
    ref.current = onSave;
  });
  React.useEffect(() => {
    if (!enabled) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        ref.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [enabled]);
}
