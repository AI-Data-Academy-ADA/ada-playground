import { Suspense } from "react";
import { CardTable } from "@/components/table/CardTable";

export default function Home() {
  return (
    // CardTable reads ?group= and ?lang= from the URL, so it renders on the client.
    // The fallback is the empty table; the cards are dealt once it hydrates.
    <Suspense fallback={<div className="flex-1" />}>
      <CardTable />
    </Suspense>
  );
}
