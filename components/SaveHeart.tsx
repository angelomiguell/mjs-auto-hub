"use client";
import { useState } from "react";
import { Heart } from "@phosphor-icons/react/ssr";
import { toggleSaved, useSaved } from "@/lib/saved";

export default function SaveHeart({ id, name }: { id: string; name: string }) {
  const saved = useSaved().includes(id);
  const [pop, setPop] = useState(false);
  return (
    <button
      type="button"
      className="heart"
      aria-pressed={saved}
      aria-label={`Save ${name}`}
      data-pop={pop}
      onClick={() => setPop(toggleSaved(id))}
      onAnimationEnd={() => setPop(false)}
    >
      <Heart weight={saved ? "fill" : "bold"} aria-hidden />
    </button>
  );
}
