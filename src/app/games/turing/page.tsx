import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { TuringGame } from "@/games/turing/TuringGame";

export const metadata: Metadata = {
  title: "Mensch oder Maschine? · ADA Playground",
};

// On phones the on-screen keyboard shrinks the page, so the chat input stays visible above it.
export const viewport: Viewport = {
  interactiveWidget: "resizes-content",
};

export default function TuringPage() {
  return (
    // TuringGame reads ?lang= from the URL and talks to /api/turing, so it renders on the client.
    <Suspense fallback={null}>
      <TuringGame />
    </Suspense>
  );
}
