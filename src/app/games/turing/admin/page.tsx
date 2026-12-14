import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminPanel } from "@/games/turing/AdminPanel";

export const metadata: Metadata = {
  title: "Workshop-Codes · ADA Playground",
  robots: { index: false },
};

export default function TuringAdminPage() {
  return (
    <Suspense fallback={null}>
      <AdminPanel />
    </Suspense>
  );
}
