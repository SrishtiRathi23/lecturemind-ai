import React from "react";

export default function PipelineVisualizer({ currentStepIndex, active }) {
  const steps = [
    "Preprocessing audio (normalize, trim silence, chunk)",
    "Transcribing chunks (Groq Whisper-large-v3)",
    "Quality check (verifying transcription, retry edges)",
    "Assembling full transcript",
    "Structuring notes (Groq Llama-3.3-70b)",
    "Generating quiz (json creation)",
    "Generating flashcards (json creation)",
  ];

  if (!active) return null;

  return (
    <div className="card-base pipeline-card" aria-live="polite">
      <h2 className="pipeline-title">Agent Pipeline Status</h2>
      <div className="pipeline-steps">
        {steps.map((label, index) => {
          let statusClass = "pending";
          let indicatorContent = String(index + 1).padStart(2, "0");

          if (index < currentStepIndex) {
            statusClass = "completed";
            indicatorContent = "✓";
          } else if (index === currentStepIndex) {
            statusClass = "active";
          }

          return (
            <div 
              key={index} 
              className={`pipeline-step ${statusClass}`}
            >
              <div className="step-indicator" aria-hidden="true">
                {indicatorContent}
              </div>
              <span className="step-label">{label}</span>
              {index === currentStepIndex && (
                <span className="sr-only">(Current Step)</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
