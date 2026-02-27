"use client";

import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Film, Play } from "lucide-react";
import { Button } from "@/components/ui";

interface WatchlistEmptyProps {
  status: "want_to_watch" | "watching";
  onBrowse?: () => void;
}

const quotes = [
  { text: "After all, tomorrow is another day.", source: "Gone with the Wind" },
  { text: "Life is like a box of chocolates. You never know what you're gonna get.", source: "Forrest Gump" },
  { text: "To infinity and beyond!", source: "Toy Story" },
  { text: "Every passing minute is another chance to turn it all around.", source: "Vanilla Sky" },
  { text: "Oh yes, the past can hurt. But you can either run from it, or learn from it.", source: "The Lion King" },
  { text: "All we have to decide is what to do with the time that is given to us.", source: "The Lord of the Rings" },
  { text: "Just keep swimming.", source: "Finding Nemo" },
  { text: "Why do we fall? So we can learn to pick ourselves up.", source: "Batman Begins" },
];

function getQuote() {
  return quotes[Math.floor(Math.random() * quotes.length)];
}

const config: Record<
  WatchlistEmptyProps["status"],
  { icon: typeof Film; cta: string }
> = {
  want_to_watch: {
    icon: Film,
    cta: "Browse Movies",
  },
  watching: {
    icon: Play,
    cta: "Pick Something",
  },
};

export function WatchlistEmpty({ status, onBrowse }: WatchlistEmptyProps) {
  const router = useRouter();
  const { icon: Icon, cta } = config[status];
  const quote = getQuote();

  const handleBrowse = () => {
    if (onBrowse) {
      onBrowse();
    } else {
      router.push("/");
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="flex flex-col items-center justify-center py-20 text-center"
    >
      <div className="mb-6 rounded-full bg-zinc-100 dark:bg-zinc-800/50 p-6">
        <Icon className="h-10 w-10 text-zinc-400 dark:text-zinc-500" />
      </div>
      <p className="max-w-md font-serif text-xl italic text-zinc-600 dark:text-zinc-300 leading-relaxed">
        &ldquo;{quote.text}&rdquo;
      </p>
      <p className="mt-2 text-sm text-zinc-400 dark:text-zinc-500">
        &mdash; {quote.source}
      </p>
      <Button className="mt-8" onClick={handleBrowse}>
        {cta}
      </Button>
    </motion.div>
  );
}
