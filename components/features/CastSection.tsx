"use client";

import Image from "next/image";
import { User } from "lucide-react";
import type { CastMember } from "@/lib/types";

interface CastSectionProps {
  cast: CastMember[];
}

function CastSection({ cast }: CastSectionProps) {
  const visible = cast.slice(0, 20);

  if (visible.length === 0) return null;

  return (
    <div>
      <h3 className="font-serif text-2xl text-zinc-900 dark:text-zinc-100 mb-4">Cast</h3>
      <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-none [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {visible.map((member) => (
          <div
            key={member.id}
            className="flex-shrink-0 flex flex-col items-center gap-2 w-24"
          >
            <div className="relative w-20 h-20 rounded-full overflow-hidden bg-white dark:bg-zinc-800 border border-zinc-200/50 dark:border-zinc-700/50">
              {member.profile_path ? (
                <Image
                  src={`https://image.tmdb.org/t/p/w185${member.profile_path}`}
                  alt={member.name}
                  fill
                  sizes="80px"
                  className="object-cover"
                />
              ) : (
                <div className="flex items-center justify-center w-full h-full text-zinc-600">
                  <User className="h-8 w-8" />
                </div>
              )}
            </div>
            <div className="text-center">
              <p className="text-xs font-medium text-zinc-900 dark:text-zinc-200 leading-tight line-clamp-2">
                {member.name}
              </p>
              <p className="text-xs text-zinc-500 leading-tight line-clamp-2 mt-0.5">
                {member.character}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export { CastSection };
