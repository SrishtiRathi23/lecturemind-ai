"""
orchestrator.py
This is the actual "multi-agent system" -- a LangGraph StateGraph that wires
the agents from agents.py together with real conditional branching.

Graph shape:

    transcribe ---> quality_check ---(retry)---> transcribe   [loop, capped]
                          |
                       (pass)
                          v
                     structure ---> quiz ---> flashcards ---> END

The loop back from quality_check to transcribe is the part that makes this
a graph instead of a script. It only re-runs the SPECIFIC chunks that failed,
not the whole pipeline, and it's capped at MAX_RETRIES so a permanently bad
chunk doesn't loop forever -- it gets flagged for manual review instead.
"""

from typing import TypedDict
from langgraph.graph import StateGraph, END

from agents import (
    transcription_agent,
    quality_check_agent,
    structuring_agent,
    quiz_agent,
    flashcard_agent,
)

MAX_RETRIES = 2


class LectureState(TypedDict):
    chunk_paths: list[str]
    transcripts: dict[int, str]
    retry_counts: dict[int, int]
    manual_review_flags: list[int]
    full_transcript: str
    structured_notes: str
    quiz: dict
    flashcards: dict
    status_log: list[str]


def transcribe_node(state: LectureState) -> LectureState:
    retry_indices = state.get("_pending_retry_indices")
    new_transcripts = transcription_agent(state["chunk_paths"], retry_indices)

    transcripts = {**state.get("transcripts", {}), **new_transcripts}
    log = state.get("status_log", [])
    if retry_indices:
        log.append(f"Re-transcribed chunks: {retry_indices}")
    else:
        log.append(f"Transcribed {len(new_transcripts)} chunk(s)")

    return {**state, "transcripts": transcripts, "status_log": log}


def quality_check_node(state: LectureState) -> LectureState:
    result = quality_check_agent(state["transcripts"])
    retry_counts = dict(state.get("retry_counts", {}))
    manual_review = list(state.get("manual_review_flags", []))
    still_to_retry = []

    for idx in result["retry"]:
        count = retry_counts.get(idx, 0)
        if count < MAX_RETRIES:
            retry_counts[idx] = count + 1
            still_to_retry.append(idx)
        else:
            manual_review.append(idx)

    log = state.get("status_log", [])
    if still_to_retry:
        log.append(f"Quality check flagged for retry: {still_to_retry}")
    if manual_review:
        log.append(f"Flagged for manual review (max retries hit): {manual_review}")
    if not still_to_retry and not manual_review:
        log.append("Quality check passed for all chunks")

    return {
        **state,
        "retry_counts": retry_counts,
        "manual_review_flags": manual_review,
        "_pending_retry_indices": still_to_retry if still_to_retry else None,
        "status_log": log,
    }


def route_after_quality_check(state: LectureState) -> str:
    """This is the conditional edge -- the actual decision point."""
    if state.get("_pending_retry_indices"):
        return "retry"
    return "proceed"


def assemble_transcript_node(state: LectureState) -> LectureState:
    ordered = [state["transcripts"][i] for i in sorted(state["transcripts"].keys())]
    full_text = "\n".join(ordered)
    log = state.get("status_log", [])
    log.append("Assembled full transcript")
    return {**state, "full_transcript": full_text, "status_log": log}


def structure_node(state: LectureState) -> LectureState:
    notes = structuring_agent(state["full_transcript"])
    log = state.get("status_log", [])
    log.append("Generated structured notes")
    return {**state, "structured_notes": notes, "status_log": log}


def quiz_node(state: LectureState) -> LectureState:
    quiz = quiz_agent(state["structured_notes"])
    log = state.get("status_log", [])
    log.append("Generated quiz")
    return {**state, "quiz": quiz, "status_log": log}


def flashcard_node(state: LectureState) -> LectureState:
    cards = flashcard_agent(state["structured_notes"])
    log = state.get("status_log", [])
    log.append("Generated flashcards")
    return {**state, "flashcards": cards, "status_log": log}


def build_graph():
    graph = StateGraph(LectureState)

    graph.add_node("transcribe", transcribe_node)
    graph.add_node("quality_check", quality_check_node)
    graph.add_node("assemble_transcript", assemble_transcript_node)
    graph.add_node("structure", structure_node)
    graph.add_node("quiz", quiz_node)
    graph.add_node("flashcards", flashcard_node)

    graph.set_entry_point("transcribe")
    graph.add_edge("transcribe", "quality_check")
    graph.add_conditional_edges(
        "quality_check",
        route_after_quality_check,
        {"retry": "transcribe", "proceed": "assemble_transcript"},
    )
    graph.add_edge("assemble_transcript", "structure")
    graph.add_edge("structure", "quiz")
    graph.add_edge("quiz", "flashcards")
    graph.add_edge("flashcards", END)

    return graph.compile()


def run_pipeline(chunk_paths: list[str]) -> LectureState:
    app = build_graph()
    initial_state: LectureState = {
        "chunk_paths": chunk_paths,
        "transcripts": {},
        "retry_counts": {},
        "manual_review_flags": [],
        "full_transcript": "",
        "structured_notes": "",
        "quiz": {},
        "flashcards": {},
        "status_log": [],
    }
    final_state = app.invoke(initial_state)
    return final_state
