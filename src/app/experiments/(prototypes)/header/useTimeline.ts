import React from "react";

export interface Timeline {
  /** 0–1 through the phase. */
  progress: number;
  /** Animate from the current progress to `to`. */
  play: (to: number) => void;
  /** Play from the start. */
  replay: () => void;
  /** Stop and jump to `value`. */
  scrub: (value: number) => void;
}

/**
 * One phase of the logo's or tagline's progress, animated over `totalSeconds` for a full
 * 0–1 run; a partial run takes proportionally less. With `autoplay`, it
 * plays from the start on mount.
 */
export function useTimeline(totalSeconds: number, autoplay = false): Timeline {
  const [progress, setProgress] = React.useState(0);
  // Read by `play`, so a run starts from wherever the last frame left off.
  const progressRef = React.useRef(0);
  // The run in progress, if any. A new object on every start, so starting
  // again mid-play restarts the animation.
  const [run, setRun] = React.useState<{ from: number; to: number } | null>(
    () => (autoplay ? { from: 0, to: 1 } : null),
  );

  const update = React.useCallback((value: number) => {
    progressRef.current = value;
    setProgress(value);
  }, []);

  React.useEffect(() => {
    if (!run) return;
    const { from, to } = run;
    const duration = Math.abs(to - from) * totalSeconds * 1000;
    let frame = 0;
    const startTime = performance.now();
    const tick = (now: number) => {
      const t = duration > 0 ? Math.min(1, (now - startTime) / duration) : 1;
      update(from + (to - from) * t);
      if (t < 1) {
        frame = requestAnimationFrame(tick);
      } else {
        setRun(null);
      }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [run, totalSeconds, update]);

  const play = React.useCallback(
    (to: number) => setRun({ from: progressRef.current, to }),
    [],
  );
  const replay = React.useCallback(() => {
    update(0);
    setRun({ from: 0, to: 1 });
  }, [update]);
  const scrub = React.useCallback(
    (value: number) => {
      setRun(null);
      update(value);
    },
    [update],
  );

  return { progress, play, replay, scrub };
}
