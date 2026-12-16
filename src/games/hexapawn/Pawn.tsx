import Image from "next/image";

/** A pawn of either side; decorative. Size it by height, the width follows. */
export function Pawn({ side, className = "" }: { side: "W" | "B"; className?: string }) {
  return (
    <Image
      src={side === "W" ? "/hexapawn/white-pawn.png" : "/hexapawn/black-pawn.png"}
      alt=""
      width={511}
      height={810}
      sizes="120px"
      draggable={false}
      className={`w-auto max-w-none ${className}`}
    />
  );
}
