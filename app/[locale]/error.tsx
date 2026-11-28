"use client";

import { useEffect } from "react";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { Container } from "@/components/ui/container";

export default function LocaleError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("NETLAB locale route error", error);
  }, [error]);

  return (
    <main className="py-20 sm:py-28">
      <Container>
        <div className="mx-auto max-w-xl rounded-3xl border border-border bg-card p-8 text-center sm:p-12">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-danger">
            Something went wrong
          </p>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight text-foreground">
            This lesson space needs another try.
          </h1>
          <p className="mt-4 text-muted leading-7">
            Your work has not been changed. Retry the route or return to the NETLAB foundation page.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <button className={buttonVariants()} onClick={reset} type="button">
              Try again
            </button>
            <Link className={buttonVariants({ variant: "secondary" })} href="/en/">
              Return home
            </Link>
          </div>
        </div>
      </Container>
    </main>
  );
}
