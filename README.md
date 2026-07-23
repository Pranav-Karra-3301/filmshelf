# FilmShelf

FilmShelf is a movie and TV tracker. Discover trending titles, build watchlists, mark what you have already seen, and search across films and shows. Movie and show data comes from TMDB, streaming availability from Watchmode, and accounts are handled with Firebase.

**Live site:** [filmshelf-six.vercel.app](https://filmshelf-six.vercel.app)

## Features

- Browse trending, top rated, and new releases
- Movie and TV detail pages with cast, ratings, and where to stream
- Personal watchlist and watched history
- Search across movies and shows (including an AI assisted smart search)
- Sign in with Firebase to keep your lists synced

## Tech Stack

- Next.js (App Router) and React
- Tailwind CSS and Framer Motion
- Firebase (auth and data)
- TanStack Query and Zustand for state
- TMDB API for titles, Watchmode API for streaming links

## Getting Started

Copy the example env file and fill in your keys:

```bash
cp .env.local.example .env.local
```

You will need a TMDB API key, a Firebase project, and (optionally) a Watchmode API key. Then run the dev server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the app.

## Build

```bash
npm run build
```

---

Built by [Pranav Karra](https://pranavkarra.me).
