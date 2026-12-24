import Image from "next/image";

export type IllustrationName = "energy" | "daily" | "short" | "year" | "life" | "empty";

// Ginger mascot per purpose; the older /art/shared/*-v1.webp set is kept on disk.
const art: Record<IllustrationName, string> = {
  energy: "mascot-cheer",
  daily: "mascot-cheer",
  short: "mascot-reach",
  year: "mascot-goal",
  life: "mascot-goal",
  empty: "mascot-rest",
};

/** Shared section artwork; use by purpose, never by the subject of a user's goal. Loads at once: it is what an empty screen shows first. */
export function Illustration({ name, size = 96, className }: {
  name: IllustrationName;
  size?: number;
  className?: string;
}) {
  return <Image src={`/brand/${art[name]}.webp`} width={512} height={512} unoptimized
    style={{ width: size, height: "auto", maxWidth: "100%", flexShrink: 0 }}
    className={className} loading="eager" alt="" />;
}
