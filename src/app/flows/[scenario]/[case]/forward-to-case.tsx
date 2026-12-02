"use client";

import * as React from "react";
import { useRouter } from "next/navigation";

/**
 * Sends an old case link on to the case's link now, with its query (`?view=participant`) and hash. A static site
 * has no server redirects, so the page does it once it loads.
 */
export function ForwardToCase({ to }: { to: string }) {
  const router = useRouter();
  React.useEffect(() => {
    router.replace(`${to}${window.location.search}${window.location.hash}`);
  }, [to, router]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-surface-canvas p-8">
      <h1 className="sr-only">Scenarios</h1>
      <p role="status" className="text-body-md-regular text-text-secondary">
        Opening the case…
      </p>
    </main>
  );
}
