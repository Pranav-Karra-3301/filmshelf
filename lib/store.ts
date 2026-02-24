import { create } from "zustand";

interface SearchState {
  query: string;
  filter: "all" | "movie" | "tv";
  setQuery: (q: string) => void;
  setFilter: (f: "all" | "movie" | "tv") => void;
}

export const useSearchStore = create<SearchState>((set) => ({
  query: "",
  filter: "all",
  setQuery: (query) => set({ query }),
  setFilter: (filter) => set({ filter }),
}));

interface UIState {
  searchOpen: boolean;
  toggleSearch: () => void;
  closeSearch: () => void;
}

export const useUIStore = create<UIState>((set) => ({
  searchOpen: false,
  toggleSearch: () => set((s) => ({ searchOpen: !s.searchOpen })),
  closeSearch: () => set({ searchOpen: false }),
}));
