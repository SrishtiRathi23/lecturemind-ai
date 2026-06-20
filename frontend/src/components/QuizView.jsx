import React, { useState } from "react";

export default function QuizView({ quiz }) {
  const [selectedAnswers, setSelectedAnswers] = useState({});

  if (!quiz || !quiz.questions || quiz.questions.length === 0) {
    return <p style={{ color: "var(--text-muted)" }}>No quiz generated yet.</p>;
  }

  const handleOptionClick = (questionIndex, optionText) => {
    // If already answered, don't allow changing
    if (selectedAnswers[questionIndex] !== undefined) return;

    // Extract the letter (A, B, C, D) from option text (e.g. "A) Python")
    const letter = optionText.trim().charAt(0);
    setSelectedAnswers((prev) => ({
      ...prev,
      [questionIndex]: letter,
    }));
  };

  return (
    <div className="quiz-container">
      {quiz.questions.map((q, qIndex) => {
        const selectedLetter = selectedAnswers[qIndex];
        const isAnswered = selectedLetter !== undefined;
        const correctLetter = q.correct_answer;

        return (
          <div key={qIndex} className="quiz-card">
            <h3 className="quiz-question">
              Question {qIndex + 1}: {q.question}
            </h3>
            
            <div className="quiz-options">
              {q.options.map((opt, optIndex) => {
                const letter = opt.trim().charAt(0);
                const isSelected = selectedLetter === letter;
                const isCorrectOption = letter === correctLetter;
                
                let optionClass = "quiz-option";
                if (isAnswered) {
                  if (isCorrectOption) {
                    optionClass += " correct";
                  } else if (isSelected) {
                    optionClass += " incorrect";
                  }
                }

                return (
                  <button
                    key={optIndex}
                    className={optionClass}
                    onClick={() => handleOptionClick(qIndex, opt)}
                    disabled={isAnswered}
                    aria-label={`Option ${opt}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>

            {isAnswered && (
              <div className="quiz-feedback" aria-live="polite">
                <div className="feedback-title">
                  {selectedLetter === correctLetter ? (
                    <>
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="#4d8c4e"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                        <polyline points="22 4 12 14.01 9 11.01" />
                      </svg>
                      <span style={{ color: "#4d8c4e" }}>Correct Answer!</span>
                    </>
                  ) : (
                    <>
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="#c94434"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <circle cx="12" cy="12" r="10" />
                        <line x1="15" y1="9" x2="9" y2="15" />
                        <line x1="9" y1="9" x2="15" y2="15" />
                      </svg>
                      <span style={{ color: "#c94434" }}>Incorrect (You selected {selectedLetter})</span>
                    </>
                  )}
                </div>
                <p style={{ marginTop: "4px", color: "var(--text-primary)", fontWeight: "500" }}>
                  <strong>Explanation:</strong> {q.explanation}
                </p>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
