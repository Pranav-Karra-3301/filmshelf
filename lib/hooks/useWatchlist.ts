"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useAuth } from "../context/AuthContext";
import {
  addToWatchlist,
  removeFromWatchlist,
  getWatchlist,
  updateWatchlistItem,
  isInWatchlist,
} from "../firebase";
import type { WatchlistItem } from "../types";

export function useWatchlist(status?: WatchlistItem["status"]) {
  const { user, loading: authLoading } = useAuth();
  const [items, setItems] = useState<WatchlistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const hasLoaded = useRef(false);

  const refresh = useCallback(async () => {
    // Wait for auth to resolve before making any decisions
    if (authLoading) return;

    if (!user) {
      setItems([]);
      setLoading(false);
      return;
    }
    if (!hasLoaded.current) setLoading(true);
    const data = await getWatchlist(user.uid, status);
    setItems(data);
    setLoading(false);
    hasLoaded.current = true;
  }, [user, status, authLoading]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const add = async (
    item: Omit<WatchlistItem, "id" | "addedAt">
  ) => {
    if (!user) return;
    await addToWatchlist(user.uid, item);
    await refresh();
  };

  const remove = async (itemId: string) => {
    if (!user) return;
    await removeFromWatchlist(user.uid, itemId);
    await refresh();
  };

  const update = async (
    itemId: string,
    updates: Partial<WatchlistItem>
  ) => {
    if (!user) return;
    await updateWatchlistItem(user.uid, itemId, updates);
    await refresh();
  };

  const check = async (
    mediaId: number,
    mediaType: "movie" | "tv"
  ): Promise<WatchlistItem | null> => {
    if (!user) return null;
    return isInWatchlist(user.uid, mediaId, mediaType);
  };

  return { items, loading, add, remove, update, check, refresh };
}
