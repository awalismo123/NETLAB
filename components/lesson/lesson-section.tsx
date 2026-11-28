import type { LessonSectionData } from "@/content/lessons/en/how-two-computers-communicate";

import { LessonDiagram } from "@/components/lesson/lesson-diagram";
import { KnowledgeCheck } from "@/components/lesson/knowledge-check";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export function LessonSection({ section }: { section: LessonSectionData }) {
  return (
    <section
      aria-labelledby={`${section.id}-heading`}
      className="scroll-mt-28 border-b border-border/80 py-14 first:pt-0 last:border-b-0"
      id={section.id}
    >
      <div className="flex items-start gap-4">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-primary/30 bg-primary/10 text-sm font-bold text-primary">
          {section.number}
        </span>
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">
            {section.eyebrow}
          </p>
          <h2
            className="mt-2 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl"
            id={`${section.id}-heading`}
          >
            {section.title}
          </h2>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(360px,0.9fr)] lg:items-start">
        <div className="space-y-5">
          <Card className="border-primary/20 bg-primary/[0.05]">
            <CardHeader className="pb-3">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">
                Simple explanation
              </p>
            </CardHeader>
            <CardContent>
              <p className="text-base leading-8 text-foreground">{section.simple}</p>
            </CardContent>
          </Card>

          <Card className="bg-card/80">
            <CardHeader className="pb-3">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-sky-300">
                Technical explanation
              </p>
            </CardHeader>
            <CardContent>
              <p className="text-base leading-8 text-muted">{section.technical}</p>
              {section.technicalPoints ? (
                <ul className="mt-5 grid gap-3 border-t border-border pt-5 text-sm leading-6 text-muted">
                  {section.technicalPoints.map((point) => (
                    <li className="flex gap-3" key={point}>
                      <span
                        aria-hidden="true"
                        className="mt-2 size-1.5 shrink-0 rounded-full bg-primary"
                      />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </CardContent>
          </Card>
        </div>

        {section.diagram ? <LessonDiagram {...section.diagram} /> : null}
      </div>

      <div className="mt-8 grid gap-5 md:grid-cols-2">
        <Card className="bg-surface/70">
          <CardHeader className="pb-3">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-accent">
              Real-world analogy
            </p>
          </CardHeader>
          <CardContent>
            <p className="text-sm leading-7 text-muted">{section.analogy}</p>
          </CardContent>
        </Card>
        <Card className="bg-surface/70">
          <CardHeader className="pb-3">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">
              Practical example
            </p>
          </CardHeader>
          <CardContent>
            <p className="text-sm leading-7 text-muted">{section.practical}</p>
          </CardContent>
        </Card>
      </div>

      <KnowledgeCheck check={section.check} />
    </section>
  );
}
