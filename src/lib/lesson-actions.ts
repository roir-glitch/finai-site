"use server";
import { requireCustomer } from "./auth";
import { createClient } from "./supabase/server";

export interface QuizResult {
  score: number;
  total: number;
  correct: number[]; // correct option index per question (revealed only after submitting)
  explanations: string[];
}

/** Grades the quiz on the server (answers never ship to the browser before submit) and saves progress. */
export async function submitQuiz(lessonId: string, answers: number[]): Promise<QuizResult | { error: string }> {
  const user = await requireCustomer();
  const supabase = await createClient();
  const { data: lesson } = await supabase.from("lessons").select("id, quiz").eq("id", lessonId).maybeSingle();
  if (!lesson) return { error: "Lesson not found." };
  const quiz = (lesson.quiz ?? []) as { answer_index: number; explanation: string }[];
  const correct = quiz.map((q) => q.answer_index);
  const score = quiz.reduce((n, q, i) => n + (answers[i] === q.answer_index ? 1 : 0), 0);
  await supabase
    .from("lesson_progress")
    .upsert({ customer_id: user.id, lesson_id: lessonId, quiz_score: score, completed_at: new Date().toISOString() }, { onConflict: "customer_id,lesson_id" });
  return { score, total: quiz.length, correct, explanations: quiz.map((q) => q.explanation) };
}
