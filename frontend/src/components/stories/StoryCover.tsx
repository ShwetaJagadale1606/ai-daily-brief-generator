import { useState } from "react";
import type { NewsItem } from "../../api/types";

export const topicLabel = (t: string) => t.replace(/^Feed · /, "").replace(/^Local · .*/, "Local");

export function StoryCover({ item }: { item: NewsItem }) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const photo = item.image && !failed;
  return (
    <div className="absolute inset-x-0 top-0 -z-10 h-60 overflow-hidden" aria-hidden>
      {photo ? (
        <img
          src={item.image!}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={`size-full object-cover transition-[opacity,transform] duration-700 ease-out group-hover:scale-[1.04] ${loaded ? "opacity-100" : "opacity-0"}`}
        />
      ) : (
        <div className="size-full bg-[radial-gradient(90%_70%_at_70%_15%,oklch(0.55_0.17_330/0.6),oklch(0.45_0.15_285/0.35)_45%,transparent),oklch(0.2_0.02_285)]" />
      )}
      <div className="absolute inset-x-0 -bottom-px top-0 bg-linear-to-b from-black/0 from-35% to-[oklch(0.17_0.02_285)]" />
    </div>
  );
}
