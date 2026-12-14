"use client";

import {
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

interface StepSliderProps {
  step: number;
  panels: { id: string; content: ReactNode }[];
}

export function StepSlider({ step, panels }: StepSliderProps) {
  const [height, setHeight] = useState<number>();
  const refs = useRef<(HTMLDivElement | null)[]>([]);
  const previous = useRef(step);

  useLayoutEffect(() => {
    const panel = refs.current[step];
    if (!panel) return;

    const update = () => setHeight(panel.offsetHeight);
    update();

    const observer = new ResizeObserver(update);
    observer.observe(panel);
    return () => observer.disconnect();
  }, [step]);

  // Move focus to the new step, without scrolling the sliding track.
  useEffect(() => {
    if (previous.current === step) return;
    previous.current = step;
    refs.current[step]
      ?.querySelector<HTMLInputElement>("input:not([hidden])")
      ?.focus({ preventScroll: true });
  }, [step]);

  return (
    <div
      className="overflow-clip transition-[height] duration-300 ease-in-out motion-reduce:transition-none"
      style={{ height }}
    >
      <div
        className="flex items-start transition-transform duration-500 ease-in-out motion-reduce:transition-none"
        style={{
          width: `${panels.length * 100}%`,
          transform: `translateX(-${(step * 100) / panels.length}%)`,
        }}
      >
        {panels.map((panel, index) => (
          <div
            key={panel.id}
            ref={(element) => {
              refs.current[index] = element;
            }}
            inert={index !== step}
            className="min-w-0 flex-1 p-6 md:p-8"
          >
            {panel.content}
          </div>
        ))}
      </div>
    </div>
  );
}
