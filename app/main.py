"""Ruko backend: serves the web app and (optionally) proxies speech to/from Sarvam.

The whole core flow (questions, scoring, verdict) runs in the browser, so the app
works with NO keys at all. The only key-dependent features are optional server-side
fallbacks: speech-to-text for browsers without speech recognition, and text-to-speech
for devices that have no Telugu/Tamil/Hindi voice installed.
No audio is written to disk or logged.
"""
import os
from pathlib import Path

import httpx
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

STATIC_DIR = Path(__file__).parent / "static"
SARVAM_STT_URL = "https://api.sarvam.ai/speech-to-text"
SARVAM_TTS_URL = "https://api.sarvam.ai/text-to-speech"
MAX_TTS_CHARS = 1200
MAX_AUDIO_BYTES = 5 * 1024 * 1024
MAX_TRANSCRIPT_CHARS = 5000
ALLOWED_LANGS = {"hi-IN", "te-IN", "ta-IN", "en-IN"}

app = FastAPI(title="Ruko", docs_url=None, redoc_url=None)


def _key() -> str:
    return os.getenv("SARVAM_API_KEY", "").strip()


def _stt_form(language: str) -> dict:
    data = {"language_code": language}
    model = os.getenv("SARVAM_STT_MODEL", "").strip()
    if model:  # empty = let Sarvam use its current default model
        data["model"] = model
    return data


class TTSRequest(BaseModel):
    text: str
    language: str = "hi-IN"


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.get("/api/config")
def config():
    """Tells the UI which optional features are available. Never returns the key."""
    has_key = bool(_key())
    return {
        "stt_provider": "sarvam",
        "stt_available": has_key,
        "tts_available": has_key,
        "stt_status": "ready" if has_key else "key not set",
    }


@app.post("/api/stt")
async def stt(file: UploadFile = File(...), language: str = Form("hi-IN")):
    key = _key()
    if not key:
        raise HTTPException(status_code=503, detail="key not set")
    if language not in ALLOWED_LANGS:
        raise HTTPException(status_code=400, detail="unsupported language")
    if file.content_type and not file.content_type.startswith("audio/"):
        raise HTTPException(status_code=400, detail="unsupported audio type")
    audio = await file.read(MAX_AUDIO_BYTES + 1)
    if not audio:
        raise HTTPException(status_code=400, detail="empty audio")
    if len(audio) > MAX_AUDIO_BYTES:
        raise HTTPException(status_code=413, detail="audio too large")
    try:
        async with httpx.AsyncClient(timeout=30) as client:
            r = await client.post(
                SARVAM_STT_URL,
                headers={"api-subscription-key": key},
                files={"file": ("clip.webm", audio, file.content_type or "audio/webm")},
                data=_stt_form(language),
            )
    except httpx.HTTPError:
        raise HTTPException(status_code=502, detail="speech service unreachable")
    if r.status_code != 200:
        raise HTTPException(status_code=502, detail="speech service error")
    try:
        transcript = r.json().get("transcript")
    except (ValueError, AttributeError):
        raise HTTPException(status_code=502, detail="invalid speech service response")
    if not isinstance(transcript, str) or len(transcript) > MAX_TRANSCRIPT_CHARS:
        raise HTTPException(status_code=502, detail="invalid speech service response")
    return {"transcript": transcript}


@app.post("/api/tts")
async def tts(req: TTSRequest):
    """Optional: speak text with Sarvam when the device has no voice for the language."""
    key = _key()
    if not key:
        raise HTTPException(status_code=503, detail="key not set")
    if req.language not in ALLOWED_LANGS:
        raise HTTPException(status_code=400, detail="unsupported language")
    text = req.text.strip()
    if not text or len(text) > MAX_TTS_CHARS:
        raise HTTPException(status_code=400, detail="bad text length")
    body = {"text": text, "language_code": req.language, "pace": 0.9}
    model = os.getenv("SARVAM_TTS_MODEL", "").strip()
    speaker = os.getenv("SARVAM_TTS_SPEAKER", "").strip()
    if model:
        body["model"] = model
    if speaker:
        body["speaker"] = speaker
    try:
        async with httpx.AsyncClient(timeout=30) as client:
            r = await client.post(
                SARVAM_TTS_URL,
                headers={"api-subscription-key": key, "Content-Type": "application/json"},
                json=body,
            )
    except httpx.HTTPError:
        raise HTTPException(status_code=502, detail="speech service unreachable")
    if r.status_code != 200:
        raise HTTPException(status_code=502, detail="speech service error")
    try:
        audios = r.json().get("audios")
    except (ValueError, AttributeError):
        raise HTTPException(status_code=502, detail="invalid speech service response")
    if not isinstance(audios, list) or not audios or not isinstance(audios[0], str) or not audios[0]:
        raise HTTPException(status_code=502, detail="no audio returned")
    return {"audio": audios[0], "mime": "audio/wav"}


@app.get("/")
def index():
    return FileResponse(STATIC_DIR / "index.html")


app.mount("/", StaticFiles(directory=STATIC_DIR), name="static")
