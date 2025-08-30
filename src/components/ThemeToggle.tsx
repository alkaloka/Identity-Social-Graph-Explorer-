"use client";

import { useEffect, useState } from "react";

export default function ThemeToggle() {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [mounted, setMounted] = useState(false);

  // Initialize theme after mount to avoid SSR/CSR mismatch
  useEffect(() => {
    setMounted(true);
    try {
      const stored = window.localStorage.getItem("theme");
      let initial: "light" | "dark" = "light";
      if (stored === "light" || stored === "dark") initial = stored;
      else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) initial = "dark";
      setTheme(initial);
      const root = document.documentElement;
      if (initial === "dark") root.classList.add("dark");
      else root.classList.remove("dark");
    } catch {}
  }, []);

  useEffect(() => {
    if (!mounted) return;
    const root = document.documentElement;
    if (theme === "dark") root.classList.add("dark");
    else root.classList.remove("dark");
    try { window.localStorage.setItem("theme", theme); } catch {}
  }, [theme, mounted]);

  const next = theme === "dark" ? "light" : "dark";

  return (
    <button
      type="button"
      className="btn btn-ghost"
      aria-label="Toggle theme"
      onClick={() => setTheme(next)}
      title={`Switch to ${next} mode`}
    >
      {mounted ? (
        theme === "dark" ? (
          <span aria-hidden>☀️ Light</span>
        ) : (
          <span aria-hidden>🌙 Dark</span>
        )
      ) : (
        // Stable placeholder for SSR to prevent hydration text mismatch
        <span aria-hidden>🌗 Theme</span>
      )}
    </button>
  );
}

