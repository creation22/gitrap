"use client";

import { useState } from "react";
import { logoSources, monogram } from "@/lib/logos";

/**
 * A company's real logo, with a monogram tile behind it.
 *
 * The logo host 404s on a domain it has never seen, which fires onError and
 * leaves the monogram showing. That is the whole fallback: no logo is ever a
 * broken image icon, and a wrong guess at a domain costs nothing.
 */
export default function Logo({
  name,
  size = 44,
  eager = false,
}: {
  name: string;
  size?: number;
  /** The deck only mounts one card at a time, so a lazy logo on the card the
   *  reader just reached starts loading too late to be there. */
  eager?: boolean;
}) {
  const sources = logoSources(name);
  const [tried, setTried] = useState(0);
  const src = sources[tried];

  return (
    <span className="logo" style={{ width: size, height: size }} aria-hidden>
      {src ? (
        <img
          key={src}
          src={src}
          alt=""
          width={size}
          height={size}
          loading={eager ? "eager" : "lazy"}
          fetchPriority={eager ? "high" : "auto"}
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setTried((n) => n + 1)}
        />
      ) : (
        <i style={{ fontSize: Math.round(size * 0.36) }}>{monogram(name)}</i>
      )}
    </span>
  );
}
