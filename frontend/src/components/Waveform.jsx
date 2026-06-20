import React, { useMemo } from "react";

export default function Waveform({ status }) {
  const BAR_COUNT = 28;

  // Pre-generate random heights so they remain stable and don't re-render differently on every tick
  const bars = useMemo(() => {
    return Array.from({ length: BAR_COUNT }, (_, idx) => {
      // Generate nice organic wave curves
      const factor = idx < BAR_COUNT / 2 ? idx : BAR_COUNT - 1 - idx;
      const baseHeight = 10 + (factor / (BAR_COUNT / 2)) * 30;
      const randomOffset = Math.random() * 8;
      const animDelay = (idx * 0.04).toFixed(2) + "s";
      
      return {
        height: `${baseHeight + randomOffset}px`,
        delay: animDelay,
      };
    });
  }, []);

  let containerClass = "waveform-container";
  if (status === "processing") {
    containerClass += " waveform-active";
  } else if (status === "resolved") {
    containerClass += " waveform-resolved";
  }

  return (
    <div 
      className={containerClass} 
      aria-hidden="true"
    >
      {bars.map((bar, idx) => (
        <div
          key={idx}
          className="waveform-bar"
          style={{
            height: status === "idle" ? "6px" : bar.height,
            animationDelay: status === "processing" ? bar.delay : "0s",
          }}
        />
      ))}
    </div>
  );
}
