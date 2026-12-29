'use client';

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-zinc-950 text-zinc-100 flex items-center justify-center p-6 font-sans">
        <div className="max-w-md w-full rounded-2xl border border-zinc-800 bg-zinc-900 p-8 text-center">
          <h1 className="text-2xl font-bold text-white mb-3">Application Error</h1>
          <p className="text-sm text-zinc-400 mb-6">
            CareerOps hit a critical rendering error. Click below to recover cleanly.
          </p>
          <button
            type="button"
            onClick={reset}
            className="px-5 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-sm"
          >
            Reload App
          </button>
        </div>
      </body>
    </html>
  );
}
