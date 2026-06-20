"""
main.py
FastAPI app exposing the LectureMind agent pipeline over HTTP.

Run with:
    uvicorn main:app --reload --port 8000

Requires GROQ_API_KEY set in the environment (see .env.example).
"""

import os
import shutil
import tempfile
import uuid

from dotenv import load_dotenv
# Load .env relative to main.py's directory, with fallback to current working directory
dotenv_path = os.path.join(os.path.dirname(__file__), ".env")
if os.path.exists(dotenv_path):
    load_dotenv(dotenv_path)
else:
    load_dotenv()

from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from audio_utils import preprocess_lecture_audio
from orchestrator import run_pipeline

app = FastAPI(title="LectureMind AI")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # tighten this before any real deployment
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/process-lecture")
async def process_lecture(audio: UploadFile = File(...)):
    if not os.environ.get("GROQ_API_KEY"):
        raise HTTPException(status_code=500, detail="GROQ_API_KEY not configured on server")

    job_id = str(uuid.uuid4())
    workdir = tempfile.mkdtemp(prefix=f"lecturemind_{job_id}_")

    try:
        input_path = os.path.join(workdir, audio.filename)
        with open(input_path, "wb") as f:
            shutil.copyfileobj(audio.file, f)

        chunk_dir = os.path.join(workdir, "chunks")
        chunk_paths = preprocess_lecture_audio(input_path, chunk_dir)

        if not chunk_paths:
            raise HTTPException(status_code=400, detail="Could not extract audio from uploaded file")

        final_state = run_pipeline(chunk_paths)

        return {
            "job_id": job_id,
            "structured_notes": final_state["structured_notes"],
            "quiz": final_state["quiz"],
            "flashcards": final_state["flashcards"],
            "manual_review_flags": final_state["manual_review_flags"],
            "processing_log": final_state["status_log"],
        }
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Processing failed: {str(e)}")
    finally:
        shutil.rmtree(workdir, ignore_errors=True)

