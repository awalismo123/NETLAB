import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { Container } from "@/components/ui/container";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center py-20">
      <Container>
        <div className="mx-auto max-w-xl rounded-3xl border border-border bg-card p-8 text-center shadow-2xl shadow-black/20 sm:p-12">
          <p className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-primary">
            NETLAB 404
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground">
            That route is not available.
          </h1>
          <p className="mt-4 text-muted leading-7">
            The foundation is ready, but this learning experience has not been published yet.
          </p>
          <Link className={buttonVariants({ className: "mt-8" })} href="/en/">
            Return to NETLAB
          </Link>
        </div>
      </Container>
    </main>
  );
}
