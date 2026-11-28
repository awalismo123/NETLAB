"use client";

import { useEffect } from "react";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { Container } from "@/components/ui/container";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("NETLAB application error", error);
  }, [error]);

  return (
    <main className="flex min-h-screen items-center py-20">
      <Container>
        <div className="mx-auto max-w-xl rounded-3xl border border-border bg-card p-8 text-center shadow-2xl shadow-black/20 sm:p-12">
          <p className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-danger">
            NETLAB error
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">
            The page could not load.
          </h1>
          <p className="mt-4 text-muted leading-7">
            Nothing was changed. Try the page again, or return to the public home page.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <button
              className={buttonVariants({ variant: "primary" })}
              onClick={reset}
              type="button"
            >
              Try again
            </button>
            <Link className={buttonVariants({ variant: "secondary" })} href="/en/">
              Go home
            </Link>
          </div>
        </div>
      </Container>
    </main>
  );
}
