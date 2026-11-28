import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { Container } from "@/components/ui/container";

export default function LocaleNotFound() {
  return (
    <main className="py-20 sm:py-28">
      <Container>
        <div className="mx-auto max-w-xl rounded-3xl border border-border bg-card p-8 text-center sm:p-12">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary">
            Not published
          </p>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight text-foreground">
            This learning route is not ready.
          </h1>
          <p className="mt-4 text-muted leading-7">
            NETLAB is being built in verified stages. You can return to the public foundation while
            more content is prepared.
          </p>
          <Link className={buttonVariants({ className: "mt-8" })} href="/en/">
            Return to NETLAB
          </Link>
        </div>
      </Container>
    </main>
  );
}
