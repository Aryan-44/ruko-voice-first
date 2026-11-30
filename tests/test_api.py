from fastapi.testclient import TestClient
from app.main import app

c = TestClient(app)


def test_health():
    assert c.get("/api/health").json() == {"status": "ok"}


def test_home_loads_without_env(monkeypatch):
    monkeypatch.delenv("SARVAM_API_KEY", raising=False)
    r = c.get("/")
    assert r.status_code == 200 and "Ruko" in r.text


def test_config_key_not_set(monkeypatch):
    monkeypatch.delenv("SARVAM_API_KEY", raising=False)
    j = c.get("/api/config").json()
    assert j["stt_available"] is False and j["stt_status"] == "key not set"


def test_config_never_leaks_key(monkeypatch):
    monkeypatch.setenv("SARVAM_API_KEY", "secret-123")
    r = c.get("/api/config")
    assert r.json()["stt_available"] is True and "secret-123" not in r.text


def test_stt_without_key_is_503(monkeypatch):
    monkeypatch.delenv("SARVAM_API_KEY", raising=False)
    r = c.post("/api/stt", files={"file": ("a.webm", b"123", "audio/webm")}, data={"language": "hi-IN"})
    assert r.status_code == 503 and r.json()["detail"] == "key not set"


def test_stt_rejects_bad_language(monkeypatch):
    monkeypatch.setenv("SARVAM_API_KEY", "k")
    r = c.post("/api/stt", files={"file": ("a.webm", b"123", "audio/webm")}, data={"language": "xx"})
    assert r.status_code == 400


def test_stt_rejects_invalid_audio(monkeypatch):
    monkeypatch.setenv("SARVAM_API_KEY", "k")
    assert c.post(
        "/api/stt", files={"file": ("empty.webm", b"", "audio/webm")}, data={"language": "hi-IN"}
    ).status_code == 400
    assert c.post(
        "/api/stt", files={"file": ("text.txt", b"not audio", "text/plain")}, data={"language": "hi-IN"}
    ).status_code == 400


def test_stt_rejects_oversized_audio(monkeypatch):
    import app.main as m
    monkeypatch.setenv("SARVAM_API_KEY", "k")
    r = c.post(
        "/api/stt",
        files={"file": ("large.webm", b"x" * (m.MAX_AUDIO_BYTES + 1), "audio/webm")},
        data={"language": "hi-IN"},
    )
    assert r.status_code == 413


class _FakeResp:
    def __init__(self, status=200, payload=None):
        self.status_code = status
        self._p = payload or {}

    def json(self):
        return self._p


def _fake_client(captured, resp):
    class FakeClient:
        def __init__(self, *a, **k):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *a):
            return False

        async def post(self, url, **kw):
            captured["url"] = url
            captured["kw"] = kw
            return resp
    return FakeClient


def test_tts_without_key_is_503(monkeypatch):
    monkeypatch.delenv("SARVAM_API_KEY", raising=False)
    r = c.post("/api/tts", json={"text": "hello", "language": "te-IN"})
    assert r.status_code == 503 and r.json()["detail"] == "key not set"


def test_tts_validates_input(monkeypatch):
    monkeypatch.setenv("SARVAM_API_KEY", "k")
    assert c.post("/api/tts", json={"text": "hi", "language": "xx"}).status_code == 400
    assert c.post("/api/tts", json={"text": "", "language": "te-IN"}).status_code == 400
    assert c.post("/api/tts", json={"text": "a" * 5000, "language": "te-IN"}).status_code == 400


def test_tts_calls_sarvam_with_documented_fields(monkeypatch):
    import app.main as m
    monkeypatch.setenv("SARVAM_API_KEY", "k")
    monkeypatch.delenv("SARVAM_TTS_MODEL", raising=False)
    monkeypatch.delenv("SARVAM_TTS_SPEAKER", raising=False)
    cap = {}
    monkeypatch.setattr(m.httpx, "AsyncClient", _fake_client(cap, _FakeResp(200, {"audios": ["QUJD"]})))
    r = c.post("/api/tts", json={"text": "నమస్తే", "language": "te-IN"})
    assert r.status_code == 200 and r.json()["audio"] == "QUJD"
    assert cap["url"] == "https://api.sarvam.ai/text-to-speech"
    assert cap["kw"]["headers"]["api-subscription-key"] == "k"
    body = cap["kw"]["json"]
    assert body["language_code"] == "te-IN" and body["text"] == "నమస్తే" and "model" not in body


def test_stt_omits_model_unless_set(monkeypatch):
    import app.main as m
    monkeypatch.setenv("SARVAM_API_KEY", "k")
    monkeypatch.delenv("SARVAM_STT_MODEL", raising=False)
    cap = {}
    monkeypatch.setattr(m.httpx, "AsyncClient", _fake_client(cap, _FakeResp(200, {"transcript": "ok"})))
    r = c.post("/api/stt", files={"file": ("a.webm", b"123", "audio/webm")}, data={"language": "ta-IN"})
    assert r.status_code == 200 and r.json()["transcript"] == "ok"
    assert cap["kw"]["data"] == {"language_code": "ta-IN"}


def test_stt_rejects_invalid_service_transcript(monkeypatch):
    import app.main as m
    monkeypatch.setenv("SARVAM_API_KEY", "k")
    monkeypatch.setattr(m.httpx, "AsyncClient", _fake_client({}, _FakeResp(200, {"transcript": 7})))
    r = c.post("/api/stt", files={"file": ("a.webm", b"123", "audio/webm")}, data={"language": "hi-IN"})
    assert r.status_code == 502 and r.json()["detail"] == "invalid speech service response"


def test_tts_rejects_invalid_service_response(monkeypatch):
    import app.main as m
    monkeypatch.setenv("SARVAM_API_KEY", "k")
    monkeypatch.setattr(m.httpx, "AsyncClient", _fake_client({}, _FakeResp(200, {"audios": []})))
    r = c.post("/api/tts", json={"text": "hello", "language": "en-IN"})
    assert r.status_code == 502 and r.json()["detail"] == "no audio returned"
