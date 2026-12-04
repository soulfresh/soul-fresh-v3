import React from "react";

export interface Timeline {
  /**
   * 0–1 through the phase, as React state. With `frameState` it follows
   * every frame; otherwise it changes only as a run starts, ends or is
   * scrubbed, so a render can tell the ends apart without rendering on
   * every frame. `subscribe` for the frames.
   */
  progress: number;
  /** The progress now, outside React, on any frame. */
  current: () => number;
  /**
   * Calls `listener` with the progress on every change, as the frames
   * play, outside React, so what draws the phase can write to the DOM
   * itself. Returns the unsubscribe.
   */
  subscribe: (listener: (progress: number) => void) => () => void;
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
 * plays from the start on mount. With `frameState`, `progress` is updated
 * on every frame, for a settings panel that shows it; without, what moves
 * with the phase should `subscribe` instead, and React renders only as a
 * run starts and ends.
 */
export function useTimeline(
  totalSeconds: number,
  autoplay = false,
  frameState = false,
): Timeline {
  const [progress, setProgress] = React.useState(0);
  // Read by `play` and `current`, so a run starts from wherever the last
  // frame left off.
  const progressRef = React.useRef(0);
  const listeners = React.useRef(new Set<(progress: number) => void>());
  // The run in progress, if any. A new object on every start, so starting
  // again mid-play restarts the animation.
  const [run, setRun] = React.useState<{ from: number; to: number } | null>(
    () => (autoplay ? { from: 0, to: 1 } : null),
  );

  // `settle` puts the value in React state too; frames between don't,
  // unless `frameState`.
  const update = React.useCallback(
    (value: number, settle: boolean) => {
      progressRef.current = value;
      for (const listener of listeners.current) listener(value);
      if (settle || frameState) setProgress(value);
    },
    [frameState],
  );

  React.useEffect(() => {
    if (!run) return;
    const { from, to } = run;
    const duration = Math.abs(to - from) * totalSeconds * 1000;
    let frame = 0;
    // The state settles once the run has left its start, so a render can
    // see it's under way, and once it arrives.
    let left = false;
    const startTime = performance.now();
    const tick = (now: number) => {
      const t = duration > 0 ? Math.min(1, (now - startTime) / duration) : 1;
      const value = from + (to - from) * t;
      const leaving = !left && value !== from;
      left ||= leaving;
      update(value, leaving || t >= 1);
      if (t < 1) {
        frame = requestAnimationFrame(tick);
      } else {
        setRun(null);
      }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [run, totalSeconds, update]);

  const current = React.useCallback(() => progressRef.current, []);
  const subscribe = React.useCallback(
    (listener: (progress: number) => void) => {
      listeners.current.add(listener);
      return () => {
        listeners.current.delete(listener);
      };
    },
    [],
  );
  const play = React.useCallback(
    (to: number) => setRun({ from: progressRef.current, to }),
    [],
  );
  const replay = React.useCallback(() => {
    update(0, true);
    setRun({ from: 0, to: 1 });
  }, [update]);
  const scrub = React.useCallback(
    (value: number) => {
      setRun(null);
      update(value, true);
    },
    [update],
  );

  return { progress, current, subscribe, play, replay, scrub };
}
