/**
 * API client for interacting with the LectureMind FastAPI backend.
 */

const API_BASE = "http://localhost:8000";

/**
 * Checks if the backend is running and healthy.
 * @returns {Promise<boolean>} True if status is 'ok', false otherwise.
 */
export async function checkHealth() {
  try {
    const response = await fetch(`${API_BASE}/health`, {
      method: "GET",
      headers: { "Accept": "application/json" }
    });
    if (!response.ok) return false;
    const data = await response.json();
    return data.status === "ok";
  } catch (error) {
    console.error("Health check failed:", error);
    return false;
  }
}

/**
 * Uploads lecture audio for agent pipeline processing.
 * @param {File} audioFile - The audio File object selected by the user.
 * @returns {Promise<Object>} The structured processing response from the agent pipeline.
 */
export async function processLecture(audioFile) {
  const formData = new FormData();
  formData.append("audio", audioFile);

  const response = await fetch(`${API_BASE}/process-lecture`, {
    method: "POST",
    body: formData
  });

  if (!response.ok) {
    let errorMessage = "Server error occurred during processing.";
    try {
      const errorData = await response.json();
      errorMessage = errorData.detail || errorMessage;
    } catch (_) {
      // JSON parsing failed, keep default message
    }
    throw new Error(errorMessage);
  }

  return await response.json();
}
