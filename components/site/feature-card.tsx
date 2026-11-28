import type { ReactNode } from "react";

import { Card, CardContent, CardHeader } from "@/components/ui/card";

export function FeatureCard({
  eyebrow,
  title,
  description,
}: {
  eyebrow: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <Card className="h-full border-border/90 bg-card/80 shadow-xl shadow-black/10 transition-colors hover:border-primary/35">
      <CardHeader className="pb-3">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">{eyebrow}</p>
        <h2 className="text-xl font-semibold tracking-tight text-foreground">{title}</h2>
      </CardHeader>
      <CardContent>
        <p className="text-sm leading-7 text-muted">{description}</p>
      </CardContent>
    </Card>
  );
}
