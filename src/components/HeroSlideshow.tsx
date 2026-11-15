"use client";

import { useEffect, useState } from "react";

const IMAGES = [
  "/images/volunteers/volunteer-1.jpg",
  "/images/volunteers/volunteer-2.jpg",
  "/images/volunteers/volunteer-3.jpg",
  "/images/volunteers/volunteer-4.jpg",
];

/**
 * Blurred, rotating volunteer photos used as a hero background.
 * Purely decorative: the blur + overlay keep the foreground content readable.
 */
export function HeroSlideshow() {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setActive((i) => (i + 1) % IMAGES.length);
    }, 6000);
    return () => clearInterval(id);
  }, []);

  return (
    <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
      {IMAGES.map((src, i) => (
        <div
          key={src}
          className={`absolute inset-0 scale-110 bg-cover bg-center blur-md transition-opacity duration-1000 ${
            i === active ? "opacity-100" : "opacity-0"
          }`}
          style={{ backgroundImage: `url(${src})` }}
        />
      ))}
    </div>
  );
}
