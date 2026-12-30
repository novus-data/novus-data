'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

import { ChartBase } from '@/components/chart/chart-base';

const PANEL_W = 700;
const PANEL_H = 560;
/** Where the place sits in the panel, so the lines to the names start from one spot at every zoom. */
const AT_X = 0.3;
const AT_Y = 0.5;

/**
 * A real register entry followed from the water to the source, with a chart that
 * keeps up as the reader scrolls: the place, the companies it reaches, one of
 * them, then the document that says so.
 *
 * The steps are ordinary text and are complete without this script. All the
 * script does is say which step is on screen; the chart's movement is CSS. With
 * no JavaScript the chart rests on its last state.
 */
export function TraceStory({
  point,
  place,
  names,
  chosen,
  proof,
  steps,
}: {
  /** The place, in chart units. */
  point: [number, number];
  place: string;
  names: string[];
  /** Index into `names` of the company the last two steps follow. */
  chosen: number;
  proof: { publisher: string; date: string | null };
  steps: ReactNode[];
}) {
  const [step, setStep] = useState(steps.length - 1);
  const items = useRef<Array<HTMLLIElement | null>>([]);

  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      // The step whose top has most recently passed the reading line.
      const line = window.innerHeight * (window.innerWidth < 1024 ? 0.78 : 0.62);
      let current = 0;
      items.current.forEach((item, index) => {
        if (item && item.getBoundingClientRect().top < line) current = index;
      });
      setStep(current);
    };
    const schedule = () => {
      frame ||= requestAnimationFrame(read);
    };
    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, []);

  const scale = step === 0 ? 1 : step === 1 ? 2.2 : 3.4;
  const [x, y] = point;
  const move = `translate(${(PANEL_W * AT_X - x * scale).toFixed(1)}px, ${(PANEL_H * AT_Y - y * scale).toFixed(1)}px) scale(${scale})`;
  // Down to 72%, so the source slip has the bottom of the panel to itself.
  const rowY = (index: number) => 10 + (index * 62) / Math.max(1, names.length - 1);

  return (
    <div className="trace">
      <div className="trace-panel" data-step={step} aria-hidden="true">
        <svg viewBox={`0 0 ${PANEL_W} ${PANEL_H}`} preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full">
          <g className="trace-chart" style={{ transform: move }}>
            <ChartBase />
          </g>
        </svg>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="trace-lines">
          {names.map((name, index) => (
            <path
              key={name}
              d={`M${AT_X * 100} ${AT_Y * 100}C${AT_X * 100 + 14} ${AT_Y * 100} ${AT_X * 100 + 12} ${rowY(index)} 57 ${rowY(index)}`}
              pathLength={1}
              data-chosen={index === chosen || undefined}
            />
          ))}
        </svg>
        <span className="trace-place" style={{ left: `${AT_X * 100}%`, top: `${AT_Y * 100}%` }}>
          <span className="trace-place-dot" />
          <span className="trace-place-name">{place}</span>
        </span>
        {names.map((name, index) => (
          <span
            key={name}
            className="trace-name"
            data-chosen={index === chosen || undefined}
            style={{ top: `${rowY(index)}%`, '--i': index } as React.CSSProperties}
          >
            {name}
          </span>
        ))}
        <span className="trace-proof">
          <span className="block font-semibold">{proof.publisher}</span>
          {proof.date ? <span className="block text-muted">Assessed {proof.date}</span> : null}
        </span>
      </div>

      <ol className="trace-steps">
        {steps.map((content, index) => (
          <li
            key={index}
            ref={(element) => {
              items.current[index] = element;
            }}
            data-current={index === step || undefined}
          >
            {content}
          </li>
        ))}
      </ol>
    </div>
  );
}
