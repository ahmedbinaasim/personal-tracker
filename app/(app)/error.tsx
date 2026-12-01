"use client";

import { useEffect } from "react";

/** Any crash inside a screen lands here instead of a blank page. */
export default function ScreenError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div role="alert" className="panel mt-10 px-5 py-10 text-center">
      <p className="display text-[24px]">This screen hit a problem</p>
      <p className="mx-auto mt-2 max-w-[34ch] text-[14px] text-dim">Nothing you saved is lost. Try again, and if it keeps happening, reload the app.</p>
      <div className="mt-5 flex justify-center gap-2">
        <button type="button" className="btn btn-primary" onClick={reset}>
          Try again
        </button>
        <button type="button" className="btn" onClick={() => window.location.reload()}>
          Reload
        </button>
      </div>
    </div>
  );
}
