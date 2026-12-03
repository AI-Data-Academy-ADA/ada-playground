import type { Metadata } from "next";
import { Suspense } from "react";
import { RpsGame } from "@/games/rps/RpsGame";

export const metadata: Metadata = {
  title: "Schnick, Schnack, Schnuck · ADA Playground",
};

export default function RpsPage() {
  return (
    // RpsGame reads ?lang= from the URL, so it renders on the client.
    <Suspense fallback={null}>
      <RpsGame />
    </Suspense>
  );
}
