import React, { useState } from "react";

export default function FlashcardsView({ flashcards }) {
  const [flippedCards, setFlippedCards] = useState({});

  if (!flashcards || !flashcards.flashcards || flashcards.flashcards.length === 0) {
    return <p style={{ color: "var(--text-muted)" }}>No flashcards generated yet.</p>;
  }

  const toggleFlip = (index) => {
    setFlippedCards((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  };

  return (
    <div className="flashcards-grid">
      {flashcards.flashcards.map((card, index) => {
        const isFlipped = !!flippedCards[index];

        return (
          <div key={index} className="flashcard-wrapper">
            <div
              className={`flashcard ${isFlipped ? "flipped" : ""}`}
              onClick={() => toggleFlip(index)}
              role="button"
              tabIndex={0}
              aria-label={`Flashcard ${index + 1}. Front: ${card.front}. Press space or enter to flip.`}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  toggleFlip(index);
                }
              }}
            >
              {/* Front Face */}
              <div className="flashcard-face flashcard-front">
                <p>{card.front}</p>
                <span className="card-hint">Click to Reveal</span>
              </div>

              {/* Back Face */}
              <div className="flashcard-face flashcard-back">
                <p>{card.back}</p>
                <span className="card-hint">Click to Flip Back</span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
