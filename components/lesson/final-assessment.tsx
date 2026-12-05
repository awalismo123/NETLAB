"use client";

import { Check, RotateCcw, X } from "lucide-react";
import { useMemo, useState } from "react";

import type { FinalAssessmentQuestionData } from "@/content/lessons/en/how-two-computers-communicate";
import { Button } from "@/components/ui/button";

export function FinalAssessment({
  questions,
}: {
  readonly questions: readonly FinalAssessmentQuestionData[];
}) {
  const [answers, setAnswers] = useState<Readonly<Record<string, number>>>({});
  const [submitted, setSubmitted] = useState(false);
  const answeredCount = Object.keys(answers).length;
  const score = useMemo(
    () => questions.filter((question) => answers[question.id] === question.correctIndex).length,
    [answers, questions],
  );
  const complete = submitted && score === questions.length;

  function reset() {
    setAnswers({});
    setSubmitted(false);
  }

  return (
    <div className="mt-8 rounded-2xl border border-border-strong bg-surface/60 p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-accent">
            Final knowledge assessment
          </p>
          <h3 className="mt-2 text-2xl font-semibold text-foreground">
            Predict before you troubleshoot
          </h3>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
            Answer all three questions. This is a local learning checkpoint, not a trusted score or
            account record.
          </p>
        </div>
        <span
          aria-label={
            complete ? "Assessment complete" : `${answeredCount} of ${questions.length} answered`
          }
          className={`rounded-full border px-3 py-1.5 text-xs font-bold uppercase tracking-[0.12em] ${
            complete
              ? "border-primary/30 bg-primary/10 text-primary"
              : "border-border-strong bg-background/20 text-muted"
          }`}
        >
          {complete ? "Checkpoint complete" : `${answeredCount}/${questions.length} answered`}
        </span>
      </div>

      <div className="mt-6 grid gap-4">
        {questions.map((question, questionIndex) => {
          const selected = answers[question.id];
          const correct = submitted && selected === question.correctIndex;
          return (
            <fieldset
              className="rounded-xl border border-border bg-background/20 p-4"
              key={question.id}
            >
              <legend className="max-w-3xl px-1 text-sm font-semibold leading-6 text-foreground">
                {questionIndex + 1}. {question.prompt}
              </legend>
              <div className="mt-3 grid gap-2">
                {question.options.map((option, optionIndex) => (
                  <label
                    className="flex cursor-pointer items-start gap-3 rounded-lg border border-border/70 px-3 py-2.5 text-sm leading-6 text-muted transition-colors hover:border-border-strong hover:text-foreground focus-within:outline-2 focus-within:outline-primary focus-within:outline-offset-2"
                    key={option}
                  >
                    <input
                      checked={selected === optionIndex}
                      className="mt-1 size-4 accent-primary"
                      name={question.id}
                      onChange={() => {
                        setAnswers((current) => ({ ...current, [question.id]: optionIndex }));
                        setSubmitted(false);
                      }}
                      type="radio"
                    />
                    <span>{option}</span>
                  </label>
                ))}
              </div>
              {submitted && selected !== undefined ? (
                <p
                  aria-live="polite"
                  className={`mt-3 flex items-start gap-2 text-xs leading-5 ${correct ? "text-primary" : "text-danger"}`}
                  role="status"
                >
                  {correct ? (
                    <Check aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
                  ) : (
                    <X aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
                  )}
                  <span>
                    {correct ? question.explanation : `Review this one: ${question.explanation}`}
                  </span>
                </p>
              ) : null}
            </fieldset>
          );
        })}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Button
          disabled={answeredCount !== questions.length}
          onClick={() => setSubmitted(true)}
          type="button"
        >
          Check assessment
        </Button>
        {submitted ? (
          <Button onClick={reset} type="button" variant="ghost">
            <RotateCcw aria-hidden="true" className="size-4" />
            Try again
          </Button>
        ) : null}
      </div>

      {submitted ? (
        <p aria-live="polite" className="mt-4 text-sm leading-6 text-muted" role="status">
          {complete
            ? "You connected the layers: IPv4 local delivery, ARP resolution, switch forwarding, and ICMP. The troubleshooting lab is ready for you."
            : `${score} of ${questions.length} correct. Use the explanations, then try the checkpoint again.`}
        </p>
      ) : null}
    </div>
  );
}
