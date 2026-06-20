import React from "react";

export default function NotesView({ markdown }) {
  if (!markdown) {
    return <p style={{ color: "var(--text-muted)" }}>No notes generated yet.</p>;
  }

  // Parse markdown-style notes into clean JSX elements
  const parseContent = (text) => {
    const lines = text.split("\n");
    const elements = [];
    let listItems = [];
    let key = 0;

    const flushList = () => {
      if (listItems.length > 0) {
        elements.push(
          <ul key={`ul-${key++}`} style={{ marginLeft: "24px", marginBottom: "20px" }}>
            {listItems}
          </ul>
        );
        listItems = [];
      }
    };

    const parseInlineStyles = (lineText) => {
      // Handle bold **boldText**
      const parts = lineText.split(/\*\*([^*]+)\*\*/g);
      if (parts.length === 1) return lineText;
      
      return parts.map((part, idx) => {
        if (idx % 2 === 1) {
          return <strong key={idx}>{part}</strong>;
        }
        return part;
      });
    };

    lines.forEach((line) => {
      const trimmed = line.trim();

      if (trimmed.startsWith("## ")) {
        flushList();
        elements.push(
          <h2 key={`h2-${key++}`} style={{ fontSize: "20px", marginTop: "28px", marginBottom: "12px", color: "var(--text-primary)" }}>
            {parseInlineStyles(trimmed.substring(3))}
          </h2>
        );
      } else if (trimmed.startsWith("# ")) {
        flushList();
        elements.push(
          <h1 key={`h1-${key++}`} style={{ fontSize: "26px", color: "var(--text-primary)", marginBottom: "20px", borderBottom: "2px solid var(--border-light)", paddingBottom: "8px" }}>
            {parseInlineStyles(trimmed.substring(2))}
          </h1>
        );
      } else if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
        const content = trimmed.substring(2);
        listItems.push(
          <li key={`li-${key++}`} style={{ marginBottom: "8px", color: "var(--text-primary)" }}>
            {parseInlineStyles(content)}
          </li>
        );
      } else if (trimmed === "") {
        // Skip empty lines or let them flush lists
        flushList();
      } else {
        flushList();
        elements.push(
          <p key={`p-${key++}`} style={{ marginBottom: "16px", color: "var(--text-primary)" }}>
            {parseInlineStyles(trimmed)}
          </p>
        );
      }
    });

    flushList(); // Final flush in case list was at the end
    return elements;
  };

  return (
    <div className="notes-view">
      {parseContent(markdown)}
    </div>
  );
}
