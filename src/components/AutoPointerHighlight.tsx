import { useEffect, useState } from 'react';

/**
 * AutoPointerHighlight — auto-looping "click-drag" highlight effect.
 * A pointer appears at top-left, drags to bottom-right drawing a selection
 * rectangle, holds briefly, then fades out and loops.
 *
 * Phases: appear → drag/draw → hold → fade → idle → repeat
 */
export default function AutoPointerHighlight({
  children,
  highlightColor = 'rgba(255, 193, 208, 0.55)',
  borderColor = 'rgba(184, 55, 87, 0.3)',
  pointerColor = '#B83757',
  interval = 4500,
  startDelay = 800,
}: {
  children: React.ReactNode;
  highlightColor?: string;
  borderColor?: string;
  pointerColor?: string;
  interval?: number;
  startDelay?: number;
}) {
  // 0=idle, 1=pointer appears at top-left, 2=dragging to bottom-right, 3=hold, 4=fade out
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    let timers: ReturnType<typeof setTimeout>[] = [];

    const runCycle = () => {
      setPhase(1); // pointer appears
      timers.push(setTimeout(() => setPhase(2), 200));   // start drag
      timers.push(setTimeout(() => setPhase(3), 1400));   // hold (after drag completes)
      timers.push(setTimeout(() => setPhase(4), 2700));   // fade out
      timers.push(setTimeout(() => setPhase(0), 3100));   // idle
    };

    // First cycle (delayed)
    const firstCycle = setTimeout(() => {
      runCycle();
      // Loop after first cycle
      const loop = setInterval(runCycle, interval);
      timers.push(loop as unknown as ReturnType<typeof setTimeout>);
    }, startDelay);
    timers.push(firstCycle);

    return () => {
      timers.forEach(t => {
        clearTimeout(t);
        clearInterval(t as unknown as number);
      });
    };
  }, [interval, startDelay]);

  const isDragging = phase === 2;
  const isDrawn = phase === 3;
  const isFading = phase === 4;
  const pointerVisible = phase >= 1 && phase <= 3;
  const boxVisible = phase >= 2 && phase <= 3;

  // Pointer position: top-left when phase 1, bottom-right when phase 2+
  const pointerAtEnd = phase >= 2;

  return (
    <span
      style={{
        position: 'relative',
        display: 'inline-block',
      }}
    >
      {/* Highlight rectangle — revealed via clip-path as pointer drags */}
      <span
        style={{
          position: 'absolute',
          inset: '-3px -5px',
          borderRadius: '4px',
          background: highlightColor,
          border: `1px solid ${borderColor}`,
          // clip-path reveals from top-left to bottom-right
          clipPath: boxVisible || isFading
            ? 'inset(0 0 0 0)'
            : 'inset(0 100% 100% 0)',
          opacity: isFading ? 0 : 1,
          transition: isDragging
            ? 'clip-path 1.2s cubic-bezier(0.22, 1, 0.36, 1)'
            : isFading
              ? 'opacity 0.4s ease'
              : isDrawn
                ? 'none'
                : 'clip-path 0s',
          pointerEvents: 'none',
          zIndex: 0,
        }}
      />

      {/* Fake pointer cursor — moves from top-left to bottom-right */}
      <span
        style={{
          position: 'absolute',
          // Start: top-left corner. End: bottom-right corner.
          top: pointerAtEnd ? 'calc(100% - 2px)' : '-6px',
          left: pointerAtEnd ? 'calc(100% + 2px)' : '-8px',
          width: '24px',
          height: '24px',
          opacity: pointerVisible ? 1 : 0,
          transition: isDragging
            ? 'top 1.2s cubic-bezier(0.22, 1, 0.36, 1), left 1.2s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s ease'
            : isFading
              ? 'opacity 0.3s ease'
              : phase === 1
                ? 'opacity 0.15s ease'
                : 'top 0s, left 0s, opacity 0s',
          pointerEvents: 'none',
          zIndex: 2,
        }}
      >
        <svg width="24" height="24" viewBox="0 0 16 16" fill="none">
          <path
            d="M2 2L7 14L9 8L15 6L2 2Z"
            fill={pointerColor}
            stroke={pointerColor}
            strokeWidth="0.5"
            strokeLinejoin="round"
          />
        </svg>
      </span>

      {/* Text content — above highlight */}
      <span style={{ position: 'relative', zIndex: 1 }}>{children}</span>
    </span>
  );
}
