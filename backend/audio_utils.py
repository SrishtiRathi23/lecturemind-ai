"""
audio_utils.py
Local preprocessing for lecture audio before it goes anywhere near the Groq API.

Why this exists (and isn't just "use the API for everything"):
- Groq's Whisper endpoint caps file size around 25MB. A 1-hour lecture recorded
  at normal quality will blow past that, so we MUST chunk before sending.
- Silence trimming reduces wasted tokens/time on dead air (lecturer pausing,
  fumbling with slides, etc.)
- Format conversion ensures whatever the student uploads (m4a, mp3, wav, even
  a video file's audio track) becomes something the API reliably accepts.
"""

import os
import math

# Auto-locate FFmpeg on Windows if installed via winget (since shell path might not be reloaded yet)
local_appdata = os.environ.get("LOCALAPPDATA")
if local_appdata:
    winget_packages = os.path.join(local_appdata, "Microsoft", "WinGet", "Packages")
    if os.path.exists(winget_packages):
        for root, dirs, files in os.walk(winget_packages):
            if "ffmpeg.exe" in files:
                bin_dir = root
                os.environ["PATH"] = bin_dir + os.pathsep + os.environ.get("PATH", "")
                break

from pydub import AudioSegment
from pydub.silence import split_on_silence

# Configure pydub to use the auto-located binaries explicitly
if local_appdata and "bin_dir" in locals():
    AudioSegment.converter = os.path.join(bin_dir, "ffmpeg.exe")
    if os.path.exists(os.path.join(bin_dir, "ffprobe.exe")):
        AudioSegment.ffprobe = os.path.join(bin_dir, "ffprobe.exe")



CHUNK_TARGET_MS = 5 * 60 * 1000  # 5-minute chunks, safely under size limits
MIN_SILENCE_LEN_MS = 700
SILENCE_THRESH_DB = -40


def load_and_normalize(input_path: str) -> AudioSegment:
    """Load any audio format pydub/ffmpeg supports and normalize to mono 16kHz,
    which is what Whisper-family models expect anyway -- smaller files, faster
    uploads, no accuracy loss."""
    audio = AudioSegment.from_file(input_path)
    audio = audio.set_channels(1).set_frame_rate(16000)
    return audio


def trim_silence(audio: AudioSegment) -> AudioSegment:
    """Remove long silent stretches (common in lecture recordings) before chunking.
    Stitches the non-silent segments back together with small gaps preserved
    so we don't accidentally merge two distinct sentences."""
    chunks = split_on_silence(
        audio,
        min_silence_len=MIN_SILENCE_LEN_MS,
        silence_thresh=SILENCE_THRESH_DB,
        keep_silence=200,
    )
    if not chunks:
        return audio
    trimmed = chunks[0]
    for c in chunks[1:]:
        trimmed += c
    return trimmed


def chunk_audio(audio: AudioSegment, chunk_ms: int = CHUNK_TARGET_MS) -> list[AudioSegment]:
    """Split into fixed-length chunks. Done AFTER silence trimming so each chunk
    is dense with actual speech, not dead air."""
    total_ms = len(audio)
    num_chunks = math.ceil(total_ms / chunk_ms)
    return [audio[i * chunk_ms: (i + 1) * chunk_ms] for i in range(num_chunks)]


def preprocess_lecture_audio(input_path: str, output_dir: str) -> list[str]:
    """
    Full local preprocessing pipeline. Returns a list of file paths,
    each safe to send to the Groq Whisper API individually.
    """
    os.makedirs(output_dir, exist_ok=True)

    audio = load_and_normalize(input_path)
    audio = trim_silence(audio)
    chunks = chunk_audio(audio)

    chunk_paths = []
    for idx, chunk in enumerate(chunks):
        path = os.path.join(output_dir, f"chunk_{idx:03d}.wav")
        chunk.export(path, format="wav")
        chunk_paths.append(path)

    return chunk_paths
