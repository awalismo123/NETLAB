import { Container } from "@/components/ui/container";

export default function Loading() {
  return (
    <main aria-busy="true" aria-label="Loading NETLAB" className="py-20 sm:py-28">
      <Container>
        <div className="mx-auto max-w-3xl space-y-6">
          <div className="h-4 w-32 animate-pulse rounded-full bg-surface" />
          <div className="h-12 w-full max-w-2xl animate-pulse rounded-2xl bg-surface" />
          <div className="h-6 w-full max-w-xl animate-pulse rounded-xl bg-surface" />
          <div className="grid gap-4 pt-8 sm:grid-cols-3">
            {["one", "two", "three"].map((item) => (
              <div
                className="h-32 animate-pulse rounded-2xl border border-border bg-card"
                key={item}
              />
            ))}
          </div>
        </div>
      </Container>
    </main>
  );
}
