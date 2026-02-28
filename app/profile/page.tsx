"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { motion } from "framer-motion";
import { LogOut, Pencil, Check, X, Loader2, User } from "lucide-react";
import { useAuth } from "@/lib/context/AuthContext";
import { useWatchlist } from "@/lib/hooks/useWatchlist";
import { getUserProfile, updateUserProfile } from "@/lib/firebase";
import { Button } from "@/components/ui";
import { ProfileStats } from "@/components/features/ProfileStats";
import type { UserProfile } from "@/lib/types";

export default function ProfilePage() {
  const { user, loading: authLoading, signOut } = useAuth();
  const { items } = useWatchlist();
  const router = useRouter();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState("");

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/login");
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    async function loadProfile() {
      if (!user) return;
      const p = await getUserProfile(user.uid);
      setProfile(p);
    }
    loadProfile();
  }, [user]);

  const stats = useMemo(() => {
    const watchlistCount = items.filter(
      (i) => i.status === "want_to_watch"
    ).length;
    const watchingCount = items.filter((i) => i.status === "watching").length;
    const watchedCount = items.filter((i) => i.status === "watched").length;
    const rated = items.filter((i) => i.rating && i.rating > 0);
    const avgRating =
      rated.length > 0
        ? rated.reduce((sum, i) => sum + (i.rating ?? 0), 0) / rated.length
        : 0;

    return { watchlistCount, watchingCount, watchedCount, avgRating };
  }, [items]);

  const handleSaveName = async () => {
    if (!user || !nameInput.trim()) return;
    await updateUserProfile(user.uid, { displayName: nameInput.trim() });
    setProfile((prev) =>
      prev ? { ...prev, displayName: nameInput.trim() } : prev
    );
    setEditingName(false);
  };

  const handleSignOut = async () => {
    await signOut();
    router.push("/login");
  };

  if (authLoading || (!user && !authLoading)) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-zinc-500" />
      </div>
    );
  }

  if (!user) return null;

  const displayName =
    profile?.displayName || user.displayName || "Film Enthusiast";
  const email = profile?.email || user.email || "";
  const photoURL = profile?.photoURL || user.photoURL;
  const memberSince = profile?.createdAt
    ? new Date(profile.createdAt).toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
      })
    : "Recently";

  return (
    <div className="mx-auto max-w-3xl px-4 pt-24 pb-8 sm:px-6">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        {/* Profile card */}
        <div className="rounded-2xl border border-zinc-200/50 dark:border-zinc-800 bg-white dark:bg-[#141416] p-6 sm:p-8">
          <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start">
            {/* Avatar */}
            <div className="relative h-24 w-24 flex-shrink-0 overflow-hidden rounded-full border-2 border-amber-500">
              {photoURL ? (
                <Image
                  src={photoURL}
                  alt={displayName}
                  fill
                  className="object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-zinc-100 dark:bg-zinc-800">
                  <User className="h-10 w-10 text-zinc-500" />
                </div>
              )}
            </div>

            {/* Info */}
            <div className="flex-1 text-center sm:text-left">
              {editingName ? (
                <div className="flex items-center gap-2 justify-center sm:justify-start">
                  <input
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleSaveName()}
                    className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-3 py-1.5 text-lg text-zinc-900 dark:text-zinc-100 outline-none focus:border-amber-500 transition-colors"
                    autoFocus
                  />
                  <button
                    onClick={handleSaveName}
                    className="rounded-lg p-1.5 text-emerald-400 hover:bg-emerald-500/10 transition-colors"
                  >
                    <Check className="h-5 w-5" />
                  </button>
                  <button
                    onClick={() => setEditingName(false)}
                    className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-800 transition-colors"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2 justify-center sm:justify-start">
                  <h1 className="font-serif text-2xl text-zinc-900 dark:text-zinc-100">
                    {displayName}
                  </h1>
                  <button
                    onClick={() => {
                      setNameInput(displayName);
                      setEditingName(true);
                    }}
                    className="rounded-lg p-1.5 text-zinc-400 dark:text-zinc-600 hover:text-zinc-600 dark:hover:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                </div>
              )}

              {email && (
                <p className="mt-1 text-sm text-zinc-500">{email}</p>
              )}
              <p className="mt-0.5 text-xs text-zinc-600">
                Member since {memberSince}
              </p>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="mt-6">
          <h2 className="mb-4 font-serif text-xl text-zinc-900 dark:text-zinc-100">Statistics</h2>
          <ProfileStats
            watchlistCount={stats.watchlistCount}
            watchingCount={stats.watchingCount}
            watchedCount={stats.watchedCount}
            avgRating={stats.avgRating}
          />
        </div>

        {/* Favorite genres */}
        {profile?.favoriteGenres && profile.favoriteGenres.length > 0 && (
          <div className="mt-6">
            <h2 className="mb-4 font-serif text-xl text-zinc-900 dark:text-zinc-100">
              Favorite Genres
            </h2>
            <div className="flex flex-wrap gap-2">
              {profile.favoriteGenres.map((genre) => (
                <span
                  key={genre}
                  className="rounded-full border border-amber-500/20 bg-amber-500/10 px-3 py-1.5 text-sm text-amber-400"
                >
                  {genre}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Settings */}
        <div className="mt-8 rounded-2xl border border-zinc-200/50 dark:border-zinc-800 bg-white dark:bg-[#141416] p-6">
          <h2 className="mb-4 font-serif text-xl text-zinc-900 dark:text-zinc-100">Settings</h2>
          <Button variant="danger" onClick={handleSignOut} icon={<LogOut className="h-4 w-4" />}>
            Sign Out
          </Button>
        </div>
      </motion.div>
    </div>
  );
}
