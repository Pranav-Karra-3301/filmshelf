import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "@/components/layout/Providers";
import { TopNav } from "@/components/layout/TopNav";
import { BottomNav } from "@/components/layout/BottomNav";
import { SearchOverlay } from "@/components/layout/SearchOverlay";

export const metadata: Metadata = {
  metadataBase: new URL("https://filmshelf-six.vercel.app"),
  title: "FilmShelf",
  description:
    "Track the movies and shows you watch. Discover trending titles, build watchlists, mark what you have seen, and search across films and TV powered by TMDB.",
  keywords: [
    "movie tracker",
    "tv tracker",
    "watchlist",
    "films",
    "shows",
    "TMDB"
  ],
  openGraph: {
    title: "FilmShelf",
    description:
      "Track the movies and shows you watch. Discover trending titles, build watchlists, and search across films and TV.",
    type: "website",
    url: "https://filmshelf-six.vercel.app",
    siteName: "FilmShelf"
  },
  twitter: {
    card: "summary_large_image",
    title: "FilmShelf",
    description:
      "Track the movies and shows you watch. Discover trending titles, build watchlists, and search across films and TV."
  }
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="bg-[#0a0a0b] text-zinc-100 antialiased">
        <Providers>
          <TopNav />
          <main className="pb-20 md:pb-0">{children}</main>
          <BottomNav />
          <SearchOverlay />
        </Providers>
      </body>
    </html>
  );
}
