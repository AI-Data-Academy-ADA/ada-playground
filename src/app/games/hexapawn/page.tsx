import type { Metadata } from "next";
import { Suspense } from "react";
import { HexapawnGame } from "@/games/hexapawn/HexapawnGame";

export const metadata: Metadata = {
  title: "Bauernschach · ADA Playground",
};

export default function HexapawnPage() {
  return (
    // HexapawnGame reads ?lang= from the URL, so it renders on the client.
    <Suspense fallback={null}>
      <HexapawnGame />
    </Suspense>
  );
}
