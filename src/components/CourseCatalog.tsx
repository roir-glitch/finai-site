"use client";

import { useMemo, useState } from "react";
import { categories } from "@/content/categories";
import { courses } from "@/content/courses";
import { LEVELS, type CategorySlug, type Level } from "@/content/types";
import { CourseCard } from "./CourseCard";

type CatFilter = CategorySlug | "all";
type LevelFilter = Level | "all";

function Chip({ pressed, onClick, children }: { pressed: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={`btn btn-sm border ${
        pressed ? "border-ink bg-ink text-white" : "border-line bg-surface text-ink-2 hover:border-ink-2 hover:text-ink"
      }`}
    >
      {children}
    </button>
  );
}

export function CourseCatalog() {
  const [cat, setCat] = useState<CatFilter>("all");
  const [level, setLevel] = useState<LevelFilter>("all");

  const visible = useMemo(
    () => courses.filter((c) => (cat === "all" || c.category === cat) && (level === "all" || c.level === level)),
    [cat, level],
  );

  return (
    <>
      <div className="mt-10 flex flex-col gap-5">
        <fieldset>
          <legend className="mb-2 text-[13px] font-semibold text-muted">Category</legend>
          <div className="flex flex-wrap gap-2">
            <Chip pressed={cat === "all"} onClick={() => setCat("all")}>
              All
            </Chip>
            {categories.map((c) => (
              <Chip key={c.slug} pressed={cat === c.slug} onClick={() => setCat(c.slug)}>
                {c.name}
              </Chip>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-2 text-[13px] font-semibold text-muted">Level</legend>
          <div className="flex flex-wrap gap-2">
            <Chip pressed={level === "all"} onClick={() => setLevel("all")}>
              All
            </Chip>
            {LEVELS.map((l) => (
              <Chip key={l} pressed={level === l} onClick={() => setLevel(l)}>
                {l}
              </Chip>
            ))}
          </div>
        </fieldset>
      </div>

      <p className="mt-8 text-[14px] text-muted" role="status" aria-live="polite">
        Showing {visible.length} of {courses.length} courses
      </p>

      {visible.length > 0 ? (
        <div className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(min(320px,100%),1fr))] gap-5">
          {visible.map((c) => (
            <CourseCard key={c.slug} course={c} headingLevel={2} />
          ))}
        </div>
      ) : (
        <div className="mt-4 rounded-[22px] bg-surface p-10 text-center shadow-[var(--shadow-card)]">
          <p className="text-[17px]">No courses match these filters.</p>
          <button
            type="button"
            className="btn btn-secondary btn-md mt-5"
            onClick={() => {
              setCat("all");
              setLevel("all");
            }}
          >
            Clear filters
          </button>
        </div>
      )}
    </>
  );
}
