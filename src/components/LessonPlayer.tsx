"use client";
import { useCallback, useEffect, useRef, useState } from "react";

interface Slide {
  title: string;
  bullets: string[];
}

export interface LessonTheme {
  tint: string;
  ink: string;
  category: string;
}

const SPEEDS = [1, 1.25, 1.5, 2] as const;

function fmt(t: number) {
  if (!Number.isFinite(t) || t < 0) return "0:00";
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

/**
 * Narrated slide lesson that behaves like a video: the narration plays and the slides
 * advance with it (title card first, equal time per slide). Bullets build in one by one,
 * the stage is tinted in the course's category colours, and the viewer gets video-style
 * controls: play/pause, slide segments, speed, fullscreen, keyboard shortcuts, resume.
 */
export function LessonPlayer({
  audioUrl,
  title,
  slides,
  storageKey,
  theme,
  quizAnchor,
}: {
  audioUrl: string;
  title: string;
  slides: Slide[];
  storageKey: string;
  theme: LessonTheme;
  quizAnchor?: string;
}) {
  const audio = useRef<HTMLAudioElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  const [started, setStarted] = useState(false);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const [resumeAt, setResumeAt] = useState<number | null>(null);
  const deck: (Slide & { cover?: boolean })[] = [{ title, bullets: [], cover: true }, ...slides];
  const per = duration > 0 ? duration / deck.length : 0;
  const index = per > 0 ? Math.min(deck.length - 1, Math.floor(time / per)) : 0;
  const within = per > 0 ? (time - index * per) / per : 0;
  const s = deck[index];
  // Bullets build in through the slide; when paused before playback starts, show them all.
  const shown = !started ? s.bullets.length : Math.min(s.bullets.length, Math.floor(within * (s.bullets.length + 1)) + (index === 0 ? 0 : 1));

  // Remember where the viewer stopped (per lesson, this browser only).
  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem(`lesson-pos:${storageKey}`));
      if (saved > 5) setResumeAt(saved);
    } catch {}
  }, [storageKey]);
  const lastSave = useRef(0);
  const save = useCallback(
    (t: number) => {
      if (Math.abs(t - lastSave.current) < 3) return;
      lastSave.current = t;
      try {
        localStorage.setItem(`lesson-pos:${storageKey}`, String(Math.floor(t)));
      } catch {}
    },
    [storageKey],
  );

  const toggle = useCallback(() => {
    const a = audio.current;
    if (!a) return;
    if (a.paused) {
      if (ended) a.currentTime = 0;
      void a.play();
    } else a.pause();
  }, [ended]);

  const jump = useCallback(
    (i: number) => {
      const a = audio.current;
      const target = Math.max(0, Math.min(deck.length - 1, i));
      if (!a || !a.duration) return;
      a.currentTime = target * (a.duration / deck.length) + 0.05;
      setTime(a.currentTime);
      setEnded(false);
    },
    [deck.length],
  );

  const fullscreen = useCallback(() => {
    const el = frame.current;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void el.requestFullscreen?.();
  }, []);

  function onKey(e: React.KeyboardEvent) {
    const onButton = (e.target as HTMLElement).tagName === "BUTTON" || (e.target as HTMLElement).tagName === "A";
    if ((e.key === " " && !onButton) || e.key === "k") {
      e.preventDefault();
      toggle();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      jump(index + 1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      jump(index - 1);
    } else if (e.key === "f") fullscreen();
  }

  useEffect(() => {
    if (audio.current) audio.current.playbackRate = speed;
  }, [speed]);
  // Metadata can load before React attaches its handlers: read the duration directly too.
  useEffect(() => {
    const a = audio.current;
    if (a && a.readyState >= 1 && Number.isFinite(a.duration)) setDuration(a.duration);
  }, []);

  const progress = duration > 0 ? time / duration : 0;

  return (
    <div
      ref={frame}
      className="lesson-player group overflow-hidden rounded-[24px] bg-[#111113] text-white shadow-[var(--shadow-card)] outline-none focus-visible:ring-4 focus-visible:ring-accent/40"
      tabIndex={0}
      onKeyDown={onKey}
      aria-label={`Lesson player: ${title}. Space to play or pause, arrow keys to change slide, F for fullscreen.`}
    >
      {/* Stage */}
      <div
        className="relative flex aspect-[4/3] cursor-pointer sm:aspect-video flex-col overflow-hidden px-[7%] pt-[5%] pb-[7%] select-none"
        style={{ background: `linear-gradient(135deg, ${theme.tint} 0%, #ffffff 70%)`, color: theme.ink }}
        onClick={toggle}
        aria-live="polite"
      >
        {/* Decorative shapes, tinted, slow drift */}
        <span aria-hidden="true" className="lesson-orb absolute -top-[30%] -right-[8%] aspect-square w-[40%] rounded-full opacity-[0.10]" style={{ background: theme.ink }} />
        <span aria-hidden="true" className="lesson-orb-2 absolute -bottom-[35%] -left-[6%] aspect-square w-[30%] rounded-full opacity-[0.07]" style={{ background: theme.ink }} />

        <div className="relative flex items-center justify-between text-[clamp(11px,1.4vw,14px)] font-semibold">
          <span className="rounded-full bg-white/80 px-3 py-1 backdrop-blur">{theme.category}</span>
          {!s.cover && <span className="opacity-70">{index} / {deck.length - 1}</span>}
        </div>

        <div key={index} className="lesson-slide relative mt-auto mb-auto">
          {s.cover ? (
            <>
              <p className="text-[clamp(12px,1.6vw,16px)] font-semibold tracking-[0.08em] uppercase opacity-70">Lesson</p>
              <h2 className="mt-2 text-[clamp(26px,5vw,56px)] leading-[1.05] font-bold tracking-[-0.035em] text-[#1d1d1f]">{s.title}</h2>
            </>
          ) : (
            <>
              <h2 className="text-[clamp(20px,3.6vw,40px)] leading-[1.1] font-bold tracking-[-0.025em] text-[#1d1d1f]">{s.title}</h2>
              <ul className="mt-[3.5%] flex flex-col gap-[0.9em] text-[clamp(14px,2.2vw,24px)] leading-snug text-[#1d1d1f]">
                {s.bullets.map((b, i) => (
                  <li
                    key={b}
                    className="flex gap-[0.6em] transition-all duration-500 ease-[cubic-bezier(0.2,0.8,0.2,1)]"
                    style={{ opacity: i < shown ? 1 : 0, transform: i < shown ? "none" : "translateY(10px)" }}
                  >
                    <span aria-hidden="true" className="mt-[0.45em] size-[0.5em] shrink-0 rounded-full" style={{ background: theme.ink }} />
                    {b}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        {/* Play / continue / replay pill (bottom-left, never covers the slide text) */}
        {(!playing || ended) && !(ended && quizAnchor) && (
          <span className="absolute bottom-[7%] left-[7%] inline-flex items-center gap-2 rounded-full bg-[#1d1d1f] py-2 pr-4 pl-3 text-[clamp(13px,1.6vw,16px)] font-semibold text-white shadow-lg transition-transform duration-200 group-hover:scale-[1.03]">
            {ended ? (
              <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden="true"><path d="M12 5V2L7 6l5 4V7a5 5 0 1 1-5 5H5a7 7 0 1 0 7-7z" /></svg>
            ) : (
              <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
            )}
            {ended ? "Watch again" : started ? "Continue" : "Play lesson"}
          </span>
        )}

        {resumeAt !== null && !started && (
          <button
            type="button"
            className="absolute right-[7%] bottom-[7%] rounded-full bg-white/90 px-4 py-2 text-[clamp(13px,1.6vw,16px)] font-semibold text-[#1d1d1f] shadow"
            onClick={(e) => {
              e.stopPropagation();
              const a = audio.current;
              if (!a) return;
              a.currentTime = resumeAt;
              setResumeAt(null);
              void a.play();
            }}
          >
            Resume from {fmt(resumeAt)}
          </button>
        )}

        {ended && quizAnchor && (
          <a
            href={`#${quizAnchor}`}
            onClick={(e) => e.stopPropagation()}
            className="absolute bottom-[6%] left-1/2 -translate-x-1/2 rounded-full px-5 py-2.5 text-[15px] font-semibold text-white shadow"
            style={{ background: theme.ink }}
          >
            Lesson complete · Take the quiz ↓
          </a>
        )}
      </div>

      {/* Slide segments = progress bar; click a segment to jump to that slide */}
      <div className="flex gap-[3px] px-4 pt-3" role="group" aria-label="Slides">
        {deck.map((d, i) => {
          const fill = per > 0 ? Math.max(0, Math.min(1, (time - i * per) / per)) : 0;
          return (
            <button
              key={i}
              type="button"
              onClick={() => jump(i)}
              className="h-[5px] flex-1 overflow-hidden rounded-full bg-white/20 transition-[height] hover:h-[8px]"
              aria-label={`Slide ${i + 1}: ${d.title}`}
              aria-current={i === index ? "step" : undefined}
            >
              <span className="block h-full rounded-full bg-white" style={{ width: `${fill * 100}%` }} />
            </button>
          );
        })}
      </div>

      {/* Controls */}
      <div className="flex items-center gap-2 px-3 py-2.5 text-[13px]">
        <button type="button" onClick={() => jump(index - 1)} className="grid size-9 place-items-center rounded-full hover:bg-white/10" aria-label="Previous slide">
          <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden="true"><path d="M6 6h2v12H6zm3.5 6 8.5 6V6z" /></svg>
        </button>
        <button type="button" onClick={toggle} className="grid size-10 place-items-center rounded-full bg-white text-[#111113] hover:bg-white/90" aria-label={playing ? "Pause" : "Play"}>
          {playing ? (
            <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden="true"><path d="M6 5h4v14H6zm8 0h4v14h-4z" /></svg>
          ) : (
            <svg viewBox="0 0 24 24" className="ml-0.5 size-5" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
          )}
        </button>
        <button type="button" onClick={() => jump(index + 1)} className="grid size-9 place-items-center rounded-full hover:bg-white/10" aria-label="Next slide">
          <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden="true"><path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z" /></svg>
        </button>
        <span className="ml-1 whitespace-nowrap tabular-nums text-white/80">{fmt(time)} / {fmt(duration)}</span>
        <span className="sr-only" aria-live="polite">{Math.round(progress * 100)}% played</span>
        <span className="flex-1" />
        <button
          type="button"
          onClick={() => setSpeed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length])}
          className="h-8 min-w-[52px] rounded-full px-2 font-semibold tabular-nums hover:bg-white/10"
          aria-label={`Playback speed ${speed}x`}
        >
          {speed}×
        </button>
        <button type="button" onClick={fullscreen} className="grid size-9 place-items-center rounded-full hover:bg-white/10" aria-label="Fullscreen">
          <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden="true"><path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z" /></svg>
        </button>
      </div>

      <audio
        ref={audio}
        src={audioUrl}
        preload="metadata"
        className="hidden"
        controlsList="nodownload"
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onDurationChange={(e) => Number.isFinite(e.currentTarget.duration) && setDuration(e.currentTarget.duration)}
        onTimeUpdate={(e) => {
          setTime(e.currentTarget.currentTime);
          save(e.currentTarget.currentTime);
        }}
        onSeeked={(e) => setTime(e.currentTarget.currentTime)}
        onPlay={() => {
          setPlaying(true);
          setStarted(true);
          setEnded(false);
          setResumeAt(null);
          if (audio.current) audio.current.playbackRate = speed;
        }}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          setEnded(true);
          try {
            localStorage.removeItem(`lesson-pos:${storageKey}`);
          } catch {}
        }}
      />
    </div>
  );
}
