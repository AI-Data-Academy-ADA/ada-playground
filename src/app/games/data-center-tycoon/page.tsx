import type { Metadata } from "next";
import { Suspense } from "react";
import { DataCenterGame } from "@/games/data-center-tycoon/DataCenterGame";

export const metadata: Metadata = {
  title: "AI Data Center Tycoon · ADA Playground",
};

export default function DataCenterTycoonPage() {
  return (
    // DataCenterGame reads ?lang= from the URL, so it renders on the client.
    <Suspense fallback={null}>
      <DataCenterGame />
    </Suspense>
  );
}
