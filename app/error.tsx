"use client";

import { ErrorState } from "@/components/ErrorState";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <ErrorState
        title="Unable to render today's briefing"
        description="A temporary rendering error occurred. Try reloading the view."
        onRetry={reset}
      />
    </main>
  );
}
