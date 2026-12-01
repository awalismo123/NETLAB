"use client";

import { useState } from "react";
import { Check, RotateCcw, X } from "lucide-react";

import type { KnowledgeCheckData } from "@/content/lessons/en/how-two-computers-communicate";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function KnowledgeCheck({ check }: { check: KnowledgeCheckData }) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const isCorrect = selectedIndex === check.correctIndex;
  const selectedFeedback =
    submitted && selectedIndex !== null ? check.feedback[selectedIndex] : undefined;

  function reset() {
    setSelectedIndex(null);
    setSubmitted(false);
  }

  return (
    <fieldset className="mt-8 rounded-2xl border border-border-strong bg-surface/65 p-5 sm:p-6">
      <legend className="px-2 text-sm font-bold uppercase tracking-[0.16em] text-accent">
        Knowledge check
      </legend>
      <div className="mt-2 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <p
          className="max-w-2xl text-base font-semibold leading-7 text-foreground"
          id={`${check.id}-question`}
        >
          {check.question}
        </p>
        {submitted ? (
          <span
            aria-label={isCorrect ? "Correct answer" : "Answer needs another try"}
            className={cn(
              "inline-flex shrink-0 items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold uppercase tracking-[0.12em]",
              isCorrect ? "bg-primary/15 text-primary" : "bg-danger/15 text-danger",
            )}
          >
            {isCorrect ? (
              <Check aria-hidden="true" className="size-3.5" />
            ) : (
              <X aria-hidden="true" className="size-3.5" />
            )}
            {isCorrect ? "Correct" : "Try again"}
          </span>
        ) : null}
      </div>

      <div aria-labelledby={`${check.id}-question`} className="mt-5 grid gap-3" role="radiogroup">
        {check.options.map((option, index) => {
          const optionId = `${check.id}-option-${index}`;
          const isSelected = selectedIndex === index;
          const isCorrectAnswer = submitted && index === check.correctIndex;
          const isWrongSelected = submitted && isSelected && !isCorrect;

          return (
            <label
              className={cn(
                "flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3 text-sm leading-6 transition-colors",
                "focus-within:outline-2 focus-within:outline-primary focus-within:outline-offset-2",
                isSelected
                  ? "border-primary/70 bg-primary/10 text-foreground"
                  : "border-border bg-card/60 text-muted hover:border-border-strong hover:text-foreground",
                isCorrectAnswer && "border-primary bg-primary/10",
                isWrongSelected && "border-danger bg-danger/10",
              )}
              htmlFor={optionId}
              key={option}
            >
              <input
                checked={isSelected}
                className="mt-1 size-4 accent-primary"
                id={optionId}
                name={check.id}
                onChange={() => {
                  setSelectedIndex(index);
                  setSubmitted(false);
                }}
                type="radio"
                value={option}
              />
              <span>{option}</span>
            </label>
          );
        })}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Button disabled={selectedIndex === null} onClick={() => setSubmitted(true)} type="button">
          Check answer
        </Button>
        {submitted ? (
          <Button onClick={reset} type="button" variant="ghost">
            <RotateCcw aria-hidden="true" className="size-4" />
            Try another answer
          </Button>
        ) : null}
      </div>

      {selectedFeedback ? (
        <p aria-live="polite" className="mt-4 max-w-3xl text-sm leading-7 text-muted" role="status">
          {selectedFeedback}
        </p>
      ) : (
        <p className="mt-4 text-xs text-muted-foreground">
          Choose one answer, then check your reasoning.
        </p>
      )}
    </fieldset>
  );
}
