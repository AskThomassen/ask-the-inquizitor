"use client";

import { useEffect, useState } from "react";

export const THEMES = [
  { key: "pub", name: "Pub", swatch: ["#15251e", "#f5edda", "#c48c2c"] },
  { key: "chalk", name: "Chalkboard", swatch: ["#785230", "#263430", "#f4d46e"] },
  { key: "garden", name: "Beer garden", swatch: ["#2f5238", "#fffdf7", "#e8e2d2"] },
] as const;

import { THEME_KEY } from "@/lib/theme";

export default function ThemeSwitcher() {
  const [theme, setTheme] = useState<string>("pub");

  useEffect(() => {
    setTheme(document.documentElement.dataset.theme ?? "pub");
  }, []);

  const choose = (key: string) => {
    setTheme(key);
    document.documentElement.dataset.theme = key;
    try {
      localStorage.setItem(THEME_KEY, key);
    } catch {}
  };

  return (
    <div className="flex items-center gap-1" role="group" aria-label="Theme">
      {THEMES.map((t) => (
        <button
          key={t.key}
          type="button"
          aria-pressed={theme === t.key}
          title={t.name}
          onClick={() => choose(t.key)}
          className={`flex items-center gap-2 rounded border px-2 py-1.5 text-xs font-semibold uppercase tracking-wider ${
            theme === t.key ? "border-current" : "border-transparent hover:border-current/40"
          }`}
        >
          <span className="flex overflow-hidden rounded-full ring-1 ring-black/20" aria-hidden>
            {t.swatch.map((c) => (
              <span key={c} className="h-4 w-2" style={{ background: c }} />
            ))}
          </span>
          <span className="sr-only sm:not-sr-only">{t.name}</span>
        </button>
      ))}
    </div>
  );
}
