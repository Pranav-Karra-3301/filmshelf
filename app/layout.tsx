import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "@/components/layout/Providers";
import { TopNav } from "@/components/layout/TopNav";
import { BottomNav } from "@/components/layout/BottomNav";
import { SearchOverlay } from "@/components/layout/SearchOverlay";

export const metadata: Metadata = {
  title: "FilmShelf",
  description: "Track your movies and shows",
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
