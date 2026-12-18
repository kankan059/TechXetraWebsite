"use client";

import Image from "next/image";
import { useState } from "react";
import styles from "./SponsorPage.module.css";

export default function SponsorPhoto({ name, src, featured = false }: { featured?: boolean; name: string; src: string }) {
  const [failed, setFailed] = useState("");
  return (
    <div className={featured ? "relative grid size-full place-items-center text-3xl font-bold" : styles.photo}>
      {src && failed !== src ? (
        <Image src={src} alt="" fill unoptimized className={featured ? "object-contain p-3 motion-safe:transition-transform motion-safe:duration-700 group-hover:scale-105" : undefined} onError={() => setFailed(src)} />
      ) : (
        <span aria-hidden="true">{name.split(/\s+/).slice(0, 2).map(word => word[0]).join("")}</span>
      )}
    </div>
  );
}
