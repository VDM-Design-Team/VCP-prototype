"use client";

import * as React from "react";
import { useRouter } from "next/navigation";

/**
 * An old link to the catalogue, from before user flows were renamed scenarios: it goes on to /scenarios, keeping
 * its query and its #card. The product's Flows page will replace this file; the old case links have their own
 * forwarder in [scenario]/[case].
 */
export default function OldCatalogueLink() {
  const router = useRouter();
  React.useEffect(() => {
    router.replace(`/scenarios${window.location.search}${window.location.hash}`);
  }, [router]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-surface-canvas p-8">
      <h1 className="sr-only">Scenarios</h1>
      <p role="status" className="text-body-md-regular text-text-secondary">
        Opening the scenarios…
      </p>
    </main>
  );
}
