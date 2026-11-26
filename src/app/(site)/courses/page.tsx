import type { Metadata } from "next";
import { CourseCatalog } from "@/components/CourseCatalog";

export const metadata: Metadata = { title: "Courses" };

export default function CoursesPage() {
  return (
    <section className="mx-auto max-w-[1120px] px-6 pt-20 pb-8">
      <p className="eyebrow">Catalog</p>
      <h1 className="h-section mt-2">Intelligence Library.</h1>
      <CourseCatalog />
    </section>
  );
}
