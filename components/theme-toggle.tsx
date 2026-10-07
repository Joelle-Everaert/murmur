"use client";

import { useLayoutEffect } from "react";
import { MoonIcon, SunIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { applyTheme, saveTheme, storedTheme } from "@/lib/theme";

export function ThemeToggle() {
  // React clears the head script's class on the dev Strict Mode remount; no-op in production.
  useLayoutEffect(() => applyTheme(storedTheme()), []);

  function toggle() {
    saveTheme(document.documentElement.classList.contains("dark") ? "light" : "dark");
  }

  return (
    <Button variant="outline" size="icon" onClick={toggle} aria-label="Toggle theme">
      <SunIcon className="hidden dark:block" />
      <MoonIcon className="dark:hidden" />
    </Button>
  );
}
