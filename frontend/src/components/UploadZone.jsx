import React, { useState, useRef } from "react";

export default function UploadZone({ onFileSelect, selectedFile, disabled }) {
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef(null);

  const handleDragOver = (e) => {
    e.preventDefault();
    if (disabled) return;
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    if (disabled) return;

    const file = e.dataTransfer.files[0];
    validateAndSelectFile(file);
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    validateAndSelectFile(file);
  };

  const validateAndSelectFile = (file) => {
    if (!file) return;
    if (!file.type.startsWith("audio/")) {
      alert("Please select a valid audio file (e.g. MP3, WAV, M4A).");
      return;
    }
    onFileSelect(file);
  };

  const triggerFileInput = () => {
    if (disabled) return;
    fileInputRef.current.click();
  };

  // Convert bytes to human readable string
  const formatSize = (bytes) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  return (
    <div
      className={`dropzone ${isDragOver ? "dropzone-dragover" : ""}`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={triggerFileInput}
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-label="Upload lecture recording audio file"
      aria-disabled={disabled}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          triggerFileInput();
        }
      }}
    >
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept="audio/*"
        style={{ display: "none" }}
        disabled={disabled}
      />
      
      <div className="dropzone-icon">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="17 8 12 3 7 8" />
          <line x1="12" y1="3" x2="12" y2="15" />
        </svg>
      </div>

      {!selectedFile ? (
        <>
          <p className="dropzone-title">Drop your lecture recording here</p>
          <p className="dropzone-subtitle">
            Supports MP3, WAV, M4A, AAC · Click to browse
          </p>
        </>
      ) : (
        <>
          <p className="dropzone-title" style={{ color: "var(--text-primary)" }}>
            File ready to convert!
          </p>
          <div className="file-pill" onClick={(e) => e.stopPropagation()}>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M9 18V5l12-2v13" />
              <circle cx="6" cy="18" r="3" />
              <circle cx="18" cy="16" r="3" />
            </svg>
            <span>{selectedFile.name}</span>
            <span style={{ fontSize: "11px", color: "var(--text-muted)", marginLeft: "4px" }}>
              ({formatSize(selectedFile.size)})
            </span>
          </div>
          <p className="dropzone-subtitle">Click again to choose a different file</p>
        </>
      )}
    </div>
  );
}
