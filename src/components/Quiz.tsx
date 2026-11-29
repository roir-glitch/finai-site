"use client";
import { useState, useTransition } from "react";
import { submitQuiz, type QuizResult } from "@/lib/lesson-actions";

export interface QuizQuestion {
  question: string;
  options: string[];
}

export function Quiz({ lessonId, questions, nextHref }: { lessonId: string; questions: QuizQuestion[]; nextHref: string | null }) {
  const [answers, setAnswers] = useState<number[]>(() => questions.map(() => -1));
  const [result, setResult] = useState<QuizResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const complete = answers.every((a) => a >= 0);

  function submit() {
    start(async () => {
      const r = await submitQuiz(lessonId, answers);
      if ("error" in r) setError(r.error);
      else setResult(r);
    });
  }

  return (
    <section aria-labelledby="quiz-title" className="mt-10 rounded-[24px] bg-surface p-6 shadow-[var(--shadow-card)] sm:p-8">
      <h2 id="quiz-title" className="text-[24px] font-semibold tracking-[-0.01em]">Check your understanding</h2>
      <p className="mt-1 text-[15px] text-muted">{questions.length} quick questions about this lesson.</p>
      <ol className="mt-6 flex flex-col gap-7">
        {questions.map((q, qi) => (
          <li key={qi}>
            <fieldset>
              <legend className="text-[17px] font-semibold">{qi + 1}. {q.question}</legend>
              <div className="mt-3 flex flex-col gap-2">
                {q.options.map((o, oi) => {
                  const chosen = answers[qi] === oi;
                  const isCorrect = result && result.correct[qi] === oi;
                  const isWrong = result && chosen && !isCorrect;
                  return (
                    <label
                      key={oi}
                      className={`flex min-h-11 items-center gap-3 rounded-[12px] border px-3.5 py-2.5 text-[15px] ${
                        isCorrect ? "border-[#1d7a3a] bg-[#eaf6ee]" : isWrong ? "border-[#b3261e] bg-[#fdecec]" : chosen ? "border-accent bg-[#f0f6fe]" : "border-line"
                      } ${result ? "" : "cursor-pointer"}`}
                    >
                      <input
                        type="radio"
                        name={`q${qi}`}
                        checked={chosen}
                        disabled={Boolean(result)}
                        onChange={() => setAnswers((a) => a.map((x, i) => (i === qi ? oi : x)))}
                        className="size-4 accent-[#0071e3]"
                      />
                      {o}
                    </label>
                  );
                })}
              </div>
              {result && <p className="mt-2 text-[14px] text-ink-2">{result.explanations[qi]}</p>}
            </fieldset>
          </li>
        ))}
      </ol>
      {error && <p role="alert" className="mt-4 text-[14px] text-[#8a1f1f]">{error}</p>}
      {result ? (
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4" aria-live="polite">
          <p className="text-[19px] font-semibold">You got {result.score} of {result.total}.</p>
          {nextHref && <a href={nextHref} className="btn btn-primary btn-lg">Next lesson</a>}
        </div>
      ) : (
        <button type="button" onClick={submit} disabled={!complete || pending} className="btn btn-primary btn-lg mt-8 disabled:opacity-50">
          {pending ? "Checking…" : "Check answers"}
        </button>
      )}
    </section>
  );
}
