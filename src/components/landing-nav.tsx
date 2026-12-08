"use client";

import Link from "next/link";
import { Moon, Sun, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/components/theme-provider";

export function LandingNav() {
  const { theme, toggle } = useTheme();
  return (
    <header className="fixed inset-x-0 top-0 z-40 no-print">
      <div className="glass mx-auto mt-3 flex h-14 max-w-6xl items-center justify-between rounded-2xl px-5 mx-4 sm:mx-auto">
        <Link href="/" className="flex items-center gap-2.5 group">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg btn-gradient text-white">
            <Zap className="h-3.5 w-3.5" fill="currentColor" />
          </span>
          <span className="text-[15px] font-semibold tracking-tight">
            Postmortem<span className="text-gradient"> AI</span>
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-6 text-[13px] text-text-secondary">
          <a href="#features" className="hover:text-text transition-colors">Features</a>
          <a href="#how" className="hover:text-text transition-colors">How it works</a>
          <a href="#time-saved" className="hover:text-text transition-colors">Time saved</a>
        </nav>

        <div className="flex items-center gap-2">
          <button
            onClick={toggle}
            aria-label="Toggle theme"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-surface-2 text-text-secondary hover:text-text transition-colors"
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <Button asChild size="sm" className="h-9">
            <Link href="/demo">Try the demo</Link>
          </Button>
        </div>
      </div>
    </header>
  );
}
