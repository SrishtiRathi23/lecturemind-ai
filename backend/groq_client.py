"""
groq_client.py
Thin wrapper around the Groq SDK so the rest of the codebase never talks
to the raw API directly. Makes it trivial to swap models later.
"""

import os
from groq import Groq

_client = None


def get_client() -> Groq:
    """Lazy initialize the Groq SDK client. This ensures that the key is read
    from the environment at the time of use rather than at import time, preventing
    startup crashes if dotenv is loaded in main.py."""
    global _client
    if _client is None:
        api_key = os.environ.get("GROQ_API_KEY")
        if not api_key:
            raise ValueError("GROQ_API_KEY is not set in the environment.")
        _client = Groq(api_key=api_key)
    return _client


WHISPER_MODEL = "whisper-large-v3"
LLM_MODEL = "llama-3.3-70b-versatile"


def transcribe_audio_chunk(file_path: str) -> str:
    """Send one audio chunk to Groq's hosted Whisper. File must already be
    under the size limit -- that's audio_utils.py's job, not this function's."""
    client = get_client()
    with open(file_path, "rb") as f:
        result = client.audio.transcriptions.create(
            file=(os.path.basename(file_path), f.read()),
            model=WHISPER_MODEL,
            response_format="text",
        )
    # SDK returns a str when response_format="text"
    return result if isinstance(result, str) else getattr(result, "text", str(result))


def call_llm(system_prompt: str, user_prompt: str, temperature: float = 0.3) -> str:
    """Single chat completion call against Groq's Llama model. Kept generic
    so every agent (structuring, quiz, flashcards, quality-check) can reuse it
    with just a different system prompt."""
    client = get_client()
    response = client.chat.completions.create(
        model=LLM_MODEL,
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        temperature=temperature,
    )
    return response.choices[0].message.content

