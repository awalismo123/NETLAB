import Link from "next/link";
import { ArrowLeft, ArrowRight, BookOpenCheck, Clock3, ListTree } from "lucide-react";

import type { LessonData } from "@/content/lessons/en/how-two-computers-communicate";
import { LessonJourney } from "@/components/lesson/lesson-journey";
import { LessonSection } from "@/components/lesson/lesson-section";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Container } from "@/components/ui/container";
import type { Locale } from "@/lib/i18n";

export function LessonArticle({ lesson, locale }: { lesson: LessonData; locale: Locale }) {
  return (
    <main>
      <section className="border-b border-border/80 bg-black/10">
        <Container className="py-14 sm:py-20">
          <div className="max-w-4xl">
            <Badge>{lesson.eyebrow}</Badge>
            <h1 className="mt-6 text-4xl font-semibold leading-[1.06] tracking-[-0.04em] text-foreground sm:text-6xl">
              {lesson.title}
            </h1>
            <p className="mt-6 max-w-3xl text-lg leading-8 text-muted sm:text-xl">
              {lesson.description}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-4 text-sm text-muted">
              <span className="inline-flex items-center gap-2">
                <Clock3 aria-hidden="true" className="size-4 text-primary" />{" "}
                {lesson.estimatedMinutes} minute lesson
              </span>
              <span className="inline-flex items-center gap-2">
                <BookOpenCheck aria-hidden="true" className="size-4 text-primary" />
                Explanation, diagrams, and checks
              </span>
            </div>
          </div>
        </Container>
      </section>

      <Container className="grid gap-10 py-12 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-16 lg:py-16">
        <aside className="lg:sticky lg:top-6 lg:self-start">
          <details className="group rounded-2xl border border-border bg-card/70 p-4 lg:hidden">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-foreground [&::-webkit-details-marker]:hidden">
              <span className="inline-flex items-center gap-2">
                <ListTree aria-hidden="true" className="size-4 text-primary" />
                In this lesson
              </span>
              <span
                aria-hidden="true"
                className="text-lg text-muted transition-transform group-open:rotate-180"
              >
                ↓
              </span>
            </summary>
            <nav aria-label="Lesson sections" className="mt-4 border-t border-border pt-4">
              <ol className="grid gap-1">
                {lesson.sections.map((section) => (
                  <li key={section.id}>
                    <a
                      className="flex gap-3 rounded-xl px-3 py-2 text-sm leading-5 text-muted transition-colors hover:bg-surface hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2"
                      href={`#${section.id}`}
                    >
                      <span className="font-bold text-primary">{section.number}</span>
                      <span>{section.title}</span>
                    </a>
                  </li>
                ))}
              </ol>
              <p className="mt-4 border-t border-border pt-4 text-xs font-bold uppercase tracking-[0.16em] text-muted-foreground">
                Practice and reflect
              </p>
              <div className="mt-2 grid gap-1">
                <a
                  className="rounded-xl px-3 py-2 text-sm text-muted transition-colors hover:bg-surface hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2"
                  href="#experiment"
                >
                  Interactive experiment
                </a>
                <a
                  className="rounded-xl px-3 py-2 text-sm text-muted transition-colors hover:bg-surface hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2"
                  href="#lab"
                >
                  Troubleshooting lab
                </a>
                <a
                  className="rounded-xl px-3 py-2 text-sm text-muted transition-colors hover:bg-surface hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2"
                  href="#assessment"
                >
                  Final assessment
                </a>
              </div>
            </nav>
          </details>

          <nav
            aria-label="Lesson sections"
            className="hidden rounded-2xl border border-border bg-card/70 p-4 lg:block"
          >
            <p className="px-3 pb-3 text-xs font-bold uppercase tracking-[0.16em] text-muted-foreground">
              In this lesson
            </p>
            <ol className="grid gap-1">
              {lesson.sections.map((section) => (
                <li key={section.id}>
                  <a
                    className="flex gap-3 rounded-xl px-3 py-2 text-sm leading-5 text-muted transition-colors hover:bg-surface hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2"
                    href={`#${section.id}`}
                  >
                    <span className="font-bold text-primary">{section.number}</span>
                    <span>{section.title}</span>
                  </a>
                </li>
              ))}
            </ol>
            <p className="mt-4 border-t border-border pt-4 text-xs font-bold uppercase tracking-[0.16em] text-muted-foreground">
              Practice and reflect
            </p>
            <div className="mt-2 grid gap-1">
              <a
                className="rounded-xl px-3 py-2 text-sm text-muted transition-colors hover:bg-surface hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2"
                href="#experiment"
              >
                Interactive experiment
              </a>
              <a
                className="rounded-xl px-3 py-2 text-sm text-muted transition-colors hover:bg-surface hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2"
                href="#lab"
              >
                Troubleshooting lab
              </a>
              <a
                className="rounded-xl px-3 py-2 text-sm text-muted transition-colors hover:bg-surface hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2"
                href="#assessment"
              >
                Final assessment
              </a>
            </div>
          </nav>
        </aside>

        <article className="min-w-0">
          <Card className="mb-12 border-primary/20 bg-primary/[0.05]">
            <CardHeader className="pb-3">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">
                Before you begin
              </p>
              <h2 className="text-2xl font-semibold tracking-tight text-foreground">
                By the end, you should be able to explain the whole first ping.
              </h2>
            </CardHeader>
            <CardContent>
              <div className="grid gap-5 border-b border-border/70 pb-5 md:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)]">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-accent">
                    Prerequisites
                  </p>
                  <ul className="mt-3 grid gap-2 text-sm leading-6 text-muted">
                    {lesson.prerequisites.map((prerequisite) => (
                      <li className="flex gap-3" key={prerequisite}>
                        <span
                          aria-hidden="true"
                          className="mt-2 size-1.5 shrink-0 rounded-full bg-accent"
                        />
                        <span>{prerequisite}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">
                    Learning objectives
                  </p>
                  <ul className="mt-3 grid gap-2 text-sm leading-6 text-muted">
                    {lesson.objectives.map((objective) => (
                      <li className="flex gap-3" key={objective}>
                        <span
                          aria-hidden="true"
                          className="mt-2 size-1.5 shrink-0 rounded-full bg-primary"
                        />
                        <span>{objective}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="mb-12 rounded-2xl border border-primary/20 bg-primary/[0.05] px-5 py-4 text-sm leading-7 text-muted">
            <strong className="text-foreground">How to read the diagrams:</strong> they are static
            visual explanations. You can zoom and pan them, but they do not send packets or run a
            network simulation. When you are ready to experiment, open the{" "}
            <Link
              className="font-semibold text-primary underline underline-offset-4"
              href={`/${locale}/labs/network-simulator/`}
            >
              live two-PC/switch simulator
            </Link>{" "}
            to run the same behavior through the deterministic engine.
          </div>

          {lesson.sections.map((section) => (
            <LessonSection key={section.id} section={section} />
          ))}

          <LessonJourney finalAssessment={lesson.finalAssessment} locale={locale} />

          <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-8">
            <Link className={buttonVariants({ variant: "secondary" })} href={`/${locale}/courses/`}>
              <ArrowLeft aria-hidden="true" className="size-4" />
              Back to courses
            </Link>
            <Link
              className={buttonVariants({ variant: "accent" })}
              href={`/${locale}${lesson.nextStep.href}`}
            >
              {lesson.nextStep.title} <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </div>
        </article>
      </Container>
    </main>
  );
}
