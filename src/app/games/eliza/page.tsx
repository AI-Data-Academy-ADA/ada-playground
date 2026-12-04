import type { Metadata } from "next";
import { Suspense } from "react";
import { ElizaGame } from "@/games/eliza/ElizaGame";

export const metadata: Metadata = {
  title: "ELIZA · ADA Playground",
};

export default function ElizaPage() {
  return (
    // ElizaGame reads ?lang= from the URL, so it renders on the client.
    <Suspense fallback={null}>
      <ElizaGame />
    </Suspense>
  );
}
