import React, { useState, useEffect } from "react";
import UploadZone from "./components/UploadZone";
import Waveform from "./components/Waveform";
import PipelineVisualizer from "./components/PipelineVisualizer";
import NotesView from "./components/NotesView";
import QuizView from "./components/QuizView";
import FlashcardsView from "./components/FlashcardsView";
import { checkHealth, processLecture } from "./api";

export default function App() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [status, setStatus] = useState("idle"); // 'idle' | 'processing' | 'resolved' | 'error'
  const [error, setError] = useState(null);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [pipelineActive, setPipelineActive] = useState(false);
  const [result, setResult] = useState(null);
  const [activeTab, setActiveTab] = useState("notes");
  const [backendReady, setBackendReady] = useState(null);

  // Check health on mount
  useEffect(() => {
    async function verifyBackend() {
      const healthy = await checkHealth();
      setBackendReady(healthy);
    }
    verifyBackend();
  }, []);

  // Simulates progress through the 7 steps while processing is happening
  useEffect(() => {
    let interval;
    if (status === "processing") {
      setPipelineActive(true);
      setCurrentStepIndex(0);
      
      interval = setInterval(() => {
        setCurrentStepIndex((prev) => {
          if (prev < 6) return prev + 1;
          return prev;
        });
      }, 3500); // Progress through steps every 3.5 seconds
    } else if (status === "resolved") {
      setCurrentStepIndex(7); // Complete all steps
    } else {
      setPipelineActive(false);
    }

    return () => clearInterval(interval);
  }, [status]);

  const handleFileSelect = (file) => {
    setSelectedFile(file);
    setError(null);
    setStatus("idle");
    setResult(null);
  };

  const handleProcessClick = async () => {
    if (!selectedFile) return;

    setStatus("processing");
    setError(null);
    setResult(null);

    try {
      const data = await processLecture(selectedFile);
      setResult(data);
      setStatus("resolved");
    } catch (err) {
      setError(err.message || "An unexpected error occurred during processing.");
      setStatus("error");
    }
  };

  return (
    <div className="container">
      <header className="app-header">
        <a href="/" className="brand">
          <span className="brand-yellow">Lecture</span>Mind AI
        </a>
        <div className="tagline">Audio → Notes → Quiz → Flashcards</div>
      </header>

      {/* Backend Status Warning */}
      {backendReady === false && (
        <div className="error-banner">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          <div className="error-banner-content">
            <h4>Backend Unreachable</h4>
            <p>
              It seems the LectureMind backend server at <code>http://localhost:8000</code> is offline. 
              Please make sure to run <code>uvicorn main:app --reload</code> in the <code>backend/</code> folder.
            </p>
          </div>
        </div>
      )}

      {/* Process Error State */}
      {status === "error" && error && (
        <div className="error-banner">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
          <div className="error-banner-content">
            <h4>Pipeline Slicing Failed</h4>
            <p>
              {error}. 
              Verify your <code>GROQ_API_KEY</code> is set in the backend <code>.env</code> and your internet connection is stable.
            </p>
          </div>
        </div>
      )}

      {/* Manual Review Chunks Flag Warning */}
      {result && result.manual_review_flags && result.manual_review_flags.length > 0 && (
        <div className="error-banner" style={{ borderColor: "var(--tertiary-accent)", backgroundColor: "var(--tertiary-accent-light)" }}>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          <div className="error-banner-content">
            <h4 style={{ color: "#c97b44" }}>Manual Review Required</h4>
            <p style={{ color: "var(--text-primary)" }}>
              Audio chunk(s) <strong>{result.manual_review_flags.map(i => `#${i + 1}`).join(", ")}</strong> failed Whisper transcription twice 
              due to excessive silence or audio distortion, and were skipped. The notes might omit those sections.
            </p>
          </div>
        </div>
      )}

      <main className="card-base">
        <h1 style={{ fontSize: "28px", marginBottom: "8px", fontWeight: "700" }}>
          Transform your lectures in minutes.
        </h1>
        <p style={{ color: "var(--text-muted)", fontSize: "16px", marginBottom: "32px", maxWidth: "680px" }}>
          Upload any lecture recording. A team of collaborative AI agents will transcribe, quality-check, 
          and organize the content into structured notes, an interactive quiz, and visual flashcards.
        </p>

        <UploadZone
          onFileSelect={handleFileSelect}
          selectedFile={selectedFile}
          disabled={status === "processing"}
        />

        <Waveform status={status} />

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "16px" }}>
          <button
            className="btn-primary"
            onClick={handleProcessClick}
            disabled={!selectedFile || status === "processing" || backendReady === false}
          >
            {status === "processing" ? (
              <>
                <svg
                  style={{ animation: "spin 1s linear infinite" }}
                  xmlns="http://www.w3.org/2000/svg"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <line x1="12" y1="2" x2="12" y2="6" />
                  <line x1="12" y1="18" x2="12" y2="22" />
                  <line x1="4.93" y1="4.93" x2="7.76" y2="7.76" />
                  <line x1="16.24" y1="16.24" x2="19.07" y2="19.07" />
                  <line x1="2" y1="12" x2="6" y2="12" />
                  <line x1="18" y1="12" x2="22" y2="12" />
                  <line x1="4.93" y1="19.07" x2="7.76" y2="16.24" />
                  <line x1="16.24" y1="7.76" x2="19.07" y2="4.93" />
                </svg>
                Processing...
              </>
            ) : (
              <>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polygon points="5 3 19 12 5 21 5 3" />
                </svg>
                Process Lecture
              </>
            )}
          </button>
          
          <span style={{ fontSize: "14px", fontWeight: "500", color: "var(--text-muted)" }}>
            {!selectedFile 
              ? "Select an audio file to begin" 
              : status === "processing" 
                ? "Agents are evaluating chunks..." 
                : status === "resolved" 
                  ? "Lecture compiled!" 
                  : "Ready to process"}
          </span>
        </div>
      </main>

      {/* Visualizer list */}
      <PipelineVisualizer
        currentStepIndex={currentStepIndex}
        active={pipelineActive}
      />

      {/* Results Workspace */}
      {status === "resolved" && result && (
        <div className="results-container">
          <nav className="tabs-nav" role="tablist">
            <button
              className={`tab-btn ${activeTab === "notes" ? "active" : ""}`}
              onClick={() => setActiveTab("notes")}
              role="tab"
              aria-selected={activeTab === "notes"}
            >
              Study Notes
            </button>
            <button
              className={`tab-btn ${activeTab === "quiz" ? "active" : ""}`}
              onClick={() => setActiveTab("quiz")}
              role="tab"
              aria-selected={activeTab === "quiz"}
            >
              Practice Quiz
            </button>
            <button
              className={`tab-btn ${activeTab === "flashcards" ? "active" : ""}`}
              onClick={() => setActiveTab("flashcards")}
              role="tab"
              aria-selected={activeTab === "flashcards"}
            >
              Flashcards
            </button>
          </nav>

          <div className="tabs-panels">
            <div className={`results-panel ${activeTab === "notes" ? "active" : ""}`}>
              <NotesView markdown={result.structured_notes} />
            </div>
            
            <div className={`results-panel ${activeTab === "quiz" ? "active" : ""}`}>
              <QuizView quiz={result.quiz} />
            </div>

            <div className={`results-panel ${activeTab === "flashcards" ? "active" : ""}`}>
              <FlashcardsView flashcards={result.flashcards} />
            </div>
          </div>

          {/* Detailed Processing Log */}
          {result.processing_log && result.processing_log.length > 0 && (
            <section className="logs-section">
              <h4 className="logs-title">Pipeline Trace Log</h4>
              <ul className="logs-list">
                {result.processing_log.map((logStr, idx) => (
                  <li key={idx} className="logs-item">{logStr}</li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      <footer className="app-footer">
        <p>Built with FastAPI & LangGraph · Audio Processing powered by Pydub · Models by Groq</p>
      </footer>

      {/* Spinner inline animation styling */}
      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
