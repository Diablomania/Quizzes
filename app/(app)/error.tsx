"use client";

import { useEffect } from "react";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);

  return (
    <div className="py-12">
      <h1 className="text-4xl">This page didn&apos;t load</h1>
      <p className="mt-3 mb-6 max-w-prose text-muted">
        The database did not answer. Check your connection and try again.
      </p>
      <button type="button" className="btn btn-primary" onClick={retry}>
        Try again
      </button>
    </div>
  );
}
