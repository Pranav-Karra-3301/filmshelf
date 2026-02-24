"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { motion } from "framer-motion";
import { User } from "lucide-react";
import { useAuth } from "@/lib/context/AuthContext";
import { useUIStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const navItems = [
  { label: "Discover", href: "/" },
  { label: "Search", href: "/search" },
  { label: "Watchlist", href: "/watchlist" },
  { label: "Watched", href: "/watched" },
  { label: "Profile", href: "/profile" },
];

export function TopNav() {
  const pathname = usePathname();
  const { user } = useAuth();
  const toggleSearch = useUIStore((s) => s.toggleSearch);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        toggleSearch();
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [toggleSearch]);

  return (
    <header className="fixed top-0 left-0 right-0 z-[100] pointer-events-none">
      {/* Content - no background bar, items float independently */}
      <div className="relative py-3 px-6 md:px-10 flex items-center justify-between">
        {/* LEFT: Logo */}
        <Link
          href="/"
          className="pointer-events-auto font-serif text-xl font-bold text-zinc-900 dark:text-white hover:text-amber-500 dark:hover:text-amber-400 transition-colors shrink-0 drop-shadow-md dark:drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]"
        >
          FilmShelf
        </Link>

        {/* CENTER: Navigation pills (desktop only) */}
        <nav className="pointer-events-auto hidden md:flex items-center bg-white/60 dark:bg-zinc-800/60 backdrop-blur-2xl rounded-full p-1 gap-1 shadow-lg shadow-black/5 dark:shadow-black/20 border border-white/30 dark:border-white/[0.08]">
          {navItems.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative flex items-center px-4 py-1.5 rounded-full text-sm font-medium transition-all duration-300",
                  isActive
                    ? "text-black dark:text-black"
                    : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
                )}
              >
                {isActive && (
                  <motion.div
                    layoutId="nav-pill"
                    className="absolute inset-0 rounded-full bg-amber-500 shadow-lg shadow-amber-500/20"
                    transition={{
                      type: "spring",
                      stiffness: 400,
                      damping: 30,
                    }}
                  />
                )}
                <span className="relative z-10">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* RIGHT: User - no background, just floating */}
        <div className="pointer-events-auto flex items-center gap-3 shrink-0">
          {/* User avatar / Sign in */}
          {user ? (
            <Link
              href="/profile"
              className="shrink-0 hover:opacity-80 transition-opacity"
            >
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || "User"}
                  className="h-8 w-8 rounded-full object-cover ring-2 ring-white/30 dark:ring-zinc-700/50 shadow-md"
                />
              ) : (
                <div className="h-8 w-8 rounded-full bg-amber-500/20 flex items-center justify-center shadow-md">
                  <User className="h-4 w-4 text-amber-400" />
                </div>
              )}
            </Link>
          ) : (
            <Link
              href="/login"
              className="text-sm text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors drop-shadow-md dark:drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]"
            >
              Sign In
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
