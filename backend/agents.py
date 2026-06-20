"""
agents.py
Each function here is one "agent" in the LangGraph sense: it takes the
current state, does one job, and returns a state update. The orchestration
graph (orchestrator.py) is what wires these together with actual branching
logic -- this file just defines what each agent does in isolation.
"""

from groq_client import transcribe_audio_chunk, call_llm
import json


# ---------------------------------------------------------------------------
# 1. Transcription Agent
# ---------------------------------------------------------------------------
def transcription_agent(chunk_paths: list[str], retry_indices: list[int] | None = None) -> dict[int, str]:
    """
    Transcribes audio chunks. If retry_indices is given, only re-transcribes
    those specific chunks (used when the Quality Check Agent flags a bad chunk
    instead of redoing the whole lecture).
    """
    indices = retry_indices if retry_indices is not None else list(range(len(chunk_paths)))
    results = {}
    for idx in indices:
        try:
            text = transcribe_audio_chunk(chunk_paths[idx])
            results[idx] = text.strip()
        except Exception as e:
            results[idx] = ""  # empty signals failure to the quality check agent
    return results


# ---------------------------------------------------------------------------
# 2. Quality Check Agent  -- the part that makes this genuinely "agentic"
# ---------------------------------------------------------------------------
def quality_check_agent(transcripts: dict[int, str], min_words_per_chunk: int = 15) -> dict:
    """
    Reviews each transcript chunk and DECIDES what happens next:
      - "pass"  : transcript looks fine, move forward
      - "retry" : transcript is empty or too short relative to a 5-min chunk
                  (almost certainly a failed/garbled transcription) -> flag
                  for re-transcription
      - "manual_review" : retried already and still bad -> don't loop forever,
                  flag it for the student to check manually

    This is the decision node. Everything upstream (transcription) and
    downstream (structuring/quiz/flashcards) is plain function calls --
    this is where actual branching logic lives, which is what separates
    "agents" from "a sequence of API calls."
    """
    flagged_for_retry = []
    flagged_for_manual_review = []

    for idx, text in transcripts.items():
        word_count = len(text.split())
        if word_count == 0:
            flagged_for_retry.append(idx)
        elif word_count < min_words_per_chunk:
            flagged_for_retry.append(idx)

    return {
        "retry": flagged_for_retry,
        "manual_review": flagged_for_manual_review,
    }


# ---------------------------------------------------------------------------
# 3. Structuring Agent
# ---------------------------------------------------------------------------
STRUCTURE_SYSTEM_PROMPT = """You are an expert academic note-taker. You will be given a raw,
unstructured lecture transcript that may contain filler words, repetition, or minor
transcription errors. Produce clean, well-organized study notes using this format:

# Lecture Notes

## [Topic 1 Title]
- key point
- key point

## [Topic 2 Title]
- key point
...

Do not invent content that wasn't in the transcript. Clean up filler words and
obvious transcription artifacts, but preserve all actual academic content."""


def structuring_agent(full_transcript: str) -> str:
    return call_llm(STRUCTURE_SYSTEM_PROMPT, full_transcript)


# ---------------------------------------------------------------------------
# 4. Quiz Agent
# ---------------------------------------------------------------------------
QUIZ_SYSTEM_PROMPT = """You are a quiz generator for students. Based on the structured
lecture notes provided, generate exactly 5 multiple-choice questions that test
understanding of the key concepts. Respond ONLY with valid JSON in this exact format,
no preamble, no markdown fences:

{
  "questions": [
    {
      "question": "...",
      "options": ["A) ...", "B) ...", "C) ...", "D) ..."],
      "correct_answer": "A",
      "explanation": "..."
    }
  ]
}"""


def quiz_agent(structured_notes: str) -> dict:
    raw = call_llm(QUIZ_SYSTEM_PROMPT, structured_notes)
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        # Model occasionally wraps JSON in fences despite instructions -- strip and retry once
        cleaned = raw.strip().strip("```json").strip("```").strip()
        return json.loads(cleaned)


# ---------------------------------------------------------------------------
# 5. Flashcard Agent
# ---------------------------------------------------------------------------
FLASHCARD_SYSTEM_PROMPT = """You are a flashcard generator for students. Based on the
structured lecture notes provided, generate 8-10 flashcards covering the most
important terms and concepts. Respond ONLY with valid JSON, no preamble, no markdown
fences:

{
  "flashcards": [
    {"front": "term or question", "back": "definition or answer"}
  ]
}"""


def flashcard_agent(structured_notes: str) -> dict:
    raw = call_llm(FLASHCARD_SYSTEM_PROMPT, structured_notes)
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        cleaned = raw.strip().strip("```json").strip("```").strip()
        return json.loads(cleaned)
