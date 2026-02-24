"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { Home, Search, Bookmark, CheckCircle, User } from "lucide-react";
import { cn } from "@/lib/utils";

const tabs = [
  { href: "/", label: "Home", icon: Home },
  { href: "/search", label: "Search", icon: Search },
  { href: "/watchlist", label: "Watchlist", icon: Bookmark },
  { href: "/watched", label: "Watched", icon: CheckCircle },
  { href: "/profile", label: "Profile", icon: User },
];

export function BottomNav() {
  const pathname = usePathname();

  // Hide on login page
  if (pathname === "/login") return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-[100] md:hidden pointer-events-none">
      <div className="flex justify-center px-4 pb-[max(10px,env(safe-area-inset-bottom))]">
        <nav className="pointer-events-auto flex w-full max-w-sm items-stretch bg-white/60 dark:bg-zinc-800/60 backdrop-blur-2xl rounded-full p-1.5 shadow-lg shadow-black/5 dark:shadow-black/20 border border-white/30 dark:border-white/[0.08]">
          {tabs.map((tab) => {
            const isActive =
              tab.href === "/"
                ? pathname === "/"
                : pathname.startsWith(tab.href);

            return (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "relative flex flex-1 flex-col items-center justify-center rounded-full py-2 transition-all duration-300",
                  isActive
                    ? "text-black dark:text-black"
                    : "text-zinc-500 dark:text-zinc-400 active:scale-[0.92] active:text-zinc-700 dark:active:text-zinc-300"
                )}
              >
                {isActive && (
                  <motion.div
                    layoutId="bottom-nav-pill"
                    className="absolute inset-0 rounded-full bg-amber-500 shadow-lg shadow-amber-500/20"
                    transition={{
                      type: "spring",
                      stiffness: 400,
                      damping: 30,
                    }}
                  />
                )}
                <tab.icon className="h-[18px] w-[18px] relative z-10" />
                <span className="text-[11px] font-medium relative z-10 mt-0.5 leading-none">
                  {tab.label}
                </span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
