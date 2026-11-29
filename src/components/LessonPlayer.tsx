"use client";
import { useRef, useState } from "react";

interface Slide {
  title: string;
  bullets: string[];
}

/**
 * Narrated slide lesson: the audio plays and the slides advance with it (equal time per
 * slide, title card first), so a lesson feels like a video without heavy video files.
 */
export function LessonPlayer({ audioUrl, title, slides }: { audioUrl: string; title: string; slides: Slide[] }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [index, setIndex] = useState(0);
  const deck: (Slide & { cover?: boolean })[] = [{ title, bullets: [], cover: true }, ...slides];

  function sync() {
    const a = audio.current;
    if (!a || !a.duration) return;
    setIndex(Math.min(deck.length - 1, Math.floor((a.currentTime / a.duration) * deck.length)));
  }
  function jump(i: number) {
    const a = audio.current;
    if (!a || !a.duration) return setIndex(i);
    a.currentTime = (i / deck.length) * a.duration + 0.05;
    setIndex(i);
  }
  const s = deck[index];

  return (
    <div className="overflow-hidden rounded-[24px] bg-surface shadow-[var(--shadow-card)]">
      <div className="relative flex aspect-video flex-col justify-center bg-[#fbfbfd] px-[7%] py-[5%]" aria-live="polite">
        {s.cover ? (
          <h2 className="text-[clamp(24px,4.5vw,48px)] leading-[1.1] font-bold tracking-[-0.03em]">{s.title}</h2>
        ) : (
          <>
            <h2 className="text-[clamp(20px,3.4vw,36px)] leading-[1.15] font-bold tracking-[-0.02em]">{s.title}</h2>
            <ul className="mt-[3%] flex flex-col gap-[2%] text-[clamp(14px,2.1vw,22px)] leading-snug text-ink-2">
              {s.bullets.map((b) => (
                <li key={b} className="flex gap-3"><span aria-hidden="true" className="mt-[0.55em] size-2 shrink-0 rounded-full bg-accent" />{b}</li>
              ))}
            </ul>
          </>
        )}
        <span className="absolute right-[3%] bottom-[4%] text-[12px] text-muted">{index + 1} / {deck.length}</span>
      </div>
      <div className="flex flex-wrap items-center gap-3 border-t border-line-2 px-4 py-3">
        <button type="button" onClick={() => jump(Math.max(0, index - 1))} className="btn btn-secondary btn-sm" aria-label="Previous slide">‹</button>
        <audio ref={audio} src={audioUrl} controls preload="metadata" onTimeUpdate={sync} onSeeked={sync} className="h-10 min-w-0 flex-1" controlsList="nodownload" />
        <button type="button" onClick={() => jump(Math.min(deck.length - 1, index + 1))} className="btn btn-secondary btn-sm" aria-label="Next slide">›</button>
      </div>
    </div>
  );
}
